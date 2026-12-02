/** RFC 9421 HTTP Message Signatures and RFC 9530 Content-Digest on top of
 * WebCrypto: parse an HTTP/1.1-style message, build signature bases from
 * covered components (derived components, fields with sf/key/bs/req),
 * sign with the six registered algorithms and verify Signature-Input /
 * Signature pairs with application requirements. Nothing leaves the tab. */
import {
  SfError,
  canonicalizeSfField,
  findSfDictionaryDuplicateKeys,
  decodeBase64,
  encodeBase64,
  isInnerList,
  parseSfDictionary,
  parseSfItem,
  serializeSfDictionary,
  serializeSfItem,
  serializeSfList,
  serializeSfMember,
  type SfBareItem,
  type SfFieldType,
  type SfItem,
  type SfParameters,
} from "./structured-fields";
import { getByteSize } from "./text-encoding";

export const MAX_SIGNATURE_MESSAGE_BYTES = 1024 * 1024;
const MAX_HEADERS = 200;
const CLOCK_SKEW_SECONDS = 60;

export const SIGNATURE_ALGORITHMS = [
  "ed25519",
  "ecdsa-p256-sha256",
  "ecdsa-p384-sha384",
  "rsa-pss-sha512",
  "rsa-v1_5-sha256",
  "hmac-sha256",
] as const;
export type SignatureAlgorithm = (typeof SIGNATURE_ALGORITHMS)[number];
export const isSignatureAlgorithm = (
  value: string,
): value is SignatureAlgorithm =>
  (SIGNATURE_ALGORITHMS as readonly string[]).includes(value);

export type SignatureErrorCode =
  | "crypto"
  | "message"
  | "limit"
  | "component"
  | "fieldTypes"
  | "duplicate"
  | "parameter"
  | "incompatible"
  | "reqOnRequest"
  | "missingRequest"
  | "requestOnly"
  | "responseOnly"
  | "unknownDerived"
  | "signatureParams"
  | "missingField"
  | "trailers"
  | "uppercase"
  | "missingAuthority"
  | "missingKey"
  | "notStructured"
  | "unknownType"
  | "missingName"
  | "missingQueryParam"
  | "duplicateQueryParam"
  | "nonAscii"
  | "label"
  | "labelExists"
  | "metadata"
  | "key"
  | "privateKeyRequired"
  | "noSignatures"
  | "signatureFields"
  | "labelMismatch"
  | "duplicateLabel"
  | "unknownLabel"
  | "notInnerList"
  | "notByteSequence"
  | "algorithmMismatch"
  | "expired"
  | "future"
  | "tooOld"
  | "missingCreated"
  | "missingRequired"
  | "invalid"
  | "noDigest"
  | "digestField";

export class SignatureError extends Error {
  constructor(
    public code: SignatureErrorCode,
    public detail = "",
  ) {
    super(code);
    this.name = "SignatureError";
  }
}

function subtle(): SubtleCrypto {
  if (!globalThis.crypto?.subtle) throw new SignatureError("crypto");
  return globalThis.crypto.subtle;
}

/* ------------------------------------------------------------------ */
/* Messages                                                            */

export type HttpHeader = { name: string; value: string };
export type HttpMessage =
  | {
      kind: "request";
      method: string;
      target: string;
      headers: HttpHeader[];
      body: string;
    }
  | { kind: "response"; status: number; headers: HttpHeader[]; body: string };

const FIELD_NAME = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;

export function parseHttpMessage(text: string): HttpMessage {
  if (getByteSize(text) > MAX_SIGNATURE_MESSAGE_BYTES)
    throw new SignatureError("limit");
  const normalized = text.replace(/\r\n/g, "\n").replace(/^\n+/, "");
  const split = normalized.indexOf("\n\n");
  const head =
    split < 0 ? normalized.replace(/\n+$/, "") : normalized.slice(0, split);
  const body = split < 0 ? "" : normalized.slice(split + 2);
  const [startLine = "", ...lines] = head.split("\n");
  const headers: HttpHeader[] = [];
  for (const [index, line] of lines.entries()) {
    if (/^[ \t]/.test(line)) {
      // Obsolete line folding becomes a single space (RFC 9112 §5.2).
      const previous = headers.at(-1);
      if (!previous) throw new SignatureError("message", String(index + 2));
      previous.value = `${previous.value} ${line.trim()}`.trim();
      continue;
    }
    const colon = line.indexOf(":");
    const name = line.slice(0, colon);
    if (colon < 1 || !FIELD_NAME.test(name))
      throw new SignatureError("message", String(index + 2));
    headers.push({ name, value: line.slice(colon + 1).trim() });
  }
  if (headers.length > MAX_HEADERS) throw new SignatureError("limit");
  const status = /^HTTP\/\d(?:\.\d)? (\d{3})(?: .*)?$/.exec(startLine);
  if (status)
    return { kind: "response", status: Number(status[1]), headers, body };
  const request =
    /^([!#$%&'*+\-.^_`|~0-9A-Za-z]+) (\S+)(?: HTTP\/\d(?:\.\d)?)?$/.exec(
      startLine,
    );
  if (!request) throw new SignatureError("message", "1");
  return {
    kind: "request",
    method: request[1],
    target: request[2],
    headers,
    body,
  };
}

/** Sets a header (replacing any instances) in the message text. */
export function withHeader(text: string, name: string, value: string) {
  const normalized = text.replace(/\r\n/g, "\n");
  const split = normalized.indexOf("\n\n");
  const head =
    split < 0 ? normalized.replace(/\n+$/, "") : normalized.slice(0, split);
  const rest = split < 0 ? "" : normalized.slice(split);
  const lower = name.toLowerCase();
  const lines = head.split("\n");
  const kept: string[] = [lines[0]];
  for (let i = 1; i < lines.length; i++) {
    const isFold = /^[ \t]/.test(lines[i]);
    const owner = isFold ? null : lines[i].split(":")[0].trim().toLowerCase();
    if (owner === lower) {
      while (i + 1 < lines.length && /^[ \t]/.test(lines[i + 1])) i++;
      continue;
    }
    kept.push(lines[i]);
  }
  return `${[...kept, `${name}: ${value}`].join("\n")}${rest || "\n\n"}`;
}

/** Appends header lines without replacing existing instances. */
export function appendHeaders(text: string, lines: string[]) {
  const normalized = text.replace(/\r\n/g, "\n");
  const split = normalized.indexOf("\n\n");
  const head =
    split < 0 ? normalized.replace(/\n+$/, "") : normalized.slice(0, split);
  const rest = split < 0 ? "\n\n" : normalized.slice(split);
  return `${[head, ...lines].join("\n")}${rest}`;
}

/* ------------------------------------------------------------------ */
/* Signature context and components                                    */

export const KNOWN_STRUCTURED_FIELDS: Record<string, SfFieldType> = {
  "accept-ch": "list",
  "accept-signature": "dictionary",
  "cache-status": "list",
  "cdn-cache-control": "dictionary",
  "content-digest": "dictionary",
  priority: "dictionary",
  "proxy-status": "list",
  "repr-digest": "dictionary",
  signature: "dictionary",
  "signature-input": "dictionary",
  "want-content-digest": "dictionary",
  "want-repr-digest": "dictionary",
};

export type SignatureContext = {
  message: HttpMessage;
  /** The request that triggered a response, for components with req. */
  request: HttpMessage | null;
  scheme: "https" | "http";
  fieldTypes: Record<string, SfFieldType>;
};

/** Parses "name: item|list|dictionary" lines declaring Structured Fields. */
export function parseFieldTypes(text: string): Record<string, SfFieldType> {
  const types: Record<string, SfFieldType> = { ...KNOWN_STRUCTURED_FIELDS };
  for (const [index, raw] of text.split("\n").entries()) {
    const line = raw.trim();
    if (!line) continue;
    const match =
      /^([!#$%&'*+\-.^_`|~0-9A-Za-z]+)\s*:\s*(item|list|dictionary)$/i.exec(
        line,
      );
    if (!match) throw new SignatureError("fieldTypes", String(index + 1));
    types[match[1].toLowerCase()] = match[2].toLowerCase() as SfFieldType;
  }
  return types;
}

/** One covered component per line, e.g. "@query-param";name="Pet". Bare
 * names are accepted and quoted: @method, example-dict;key="a". */
export function parseComponentLines(text: string): SfItem[] {
  const items: SfItem[] = [];
  for (const [index, raw] of text.split("\n").entries()) {
    const line = raw.trim();
    if (!line) continue;
    const quoted = line.startsWith('"')
      ? line
      : `"${line.split(";")[0]}"${line.slice(line.split(";")[0].length)}`;
    try {
      const item = parseSfItem(quoted);
      // Names are HTTP field names (tokens) or @-prefixed derived names.
      if (
        item.value.type !== "string" ||
        !/^@?[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(item.value.value)
      )
        throw new SfError(0);
      items.push(item);
    } catch {
      throw new SignatureError("component", String(index + 1));
    }
  }
  return items;
}

const paramFlag = (params: SfParameters, key: string) => {
  const found = params.find(([name]) => name === key);
  return found ? found[1] : undefined;
};

/** Identity ignores parameter order: "foo";a;b equals "foo";b;a. */
function identityKey(item: SfItem) {
  return serializeSfItem({
    value: item.value,
    params: [...item.params].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  });
}

function headerValues(message: HttpMessage, name: string) {
  return message.headers
    .filter((header) => header.name.toLowerCase() === name)
    .map((header) => header.value.trim());
}

function requestParts(message: HttpMessage, scheme: "https" | "http") {
  if (message.kind !== "request") throw new SignatureError("requestOnly");
  const target = message.target;
  const absolute = /^([A-Za-z][A-Za-z0-9+.-]*):\/\/([^/?#]*)([^#]*)/.exec(
    target,
  );
  let authority: string;
  let pathAndQuery: string;
  let effectiveScheme: string = scheme;
  if (absolute) {
    effectiveScheme = absolute[1].toLowerCase();
    authority = absolute[2];
    pathAndQuery = absolute[3];
  } else {
    const hosts = headerValues(message, "host");
    if (hosts.length !== 1 || !hosts[0])
      throw new SignatureError("missingAuthority");
    authority = hosts[0];
    pathAndQuery = target.startsWith("/") ? target : "";
  }
  const question = pathAndQuery.indexOf("?");
  const path =
    (question < 0 ? pathAndQuery : pathAndQuery.slice(0, question)) || "/";
  const query = question < 0 ? null : pathAndQuery.slice(question + 1);
  let host = authority.toLowerCase();
  const defaultPort = effectiveScheme === "https" ? ":443" : ":80";
  if (host.endsWith(defaultPort)) host = host.slice(0, -defaultPort.length);
  const targetUri = absolute
    ? target
    : `${effectiveScheme}://${authority}${target.startsWith("/") ? target : ""}`;
  return {
    authority: host,
    path,
    query,
    scheme: effectiveScheme,
    targetUri,
    target,
  };
}

/** application/x-www-form-urlencoded percent-encoding, with %20 for space
 * as in the RFC 9421 examples. */
function formEncode(value: string) {
  let out = "";
  for (const byte of new TextEncoder().encode(value)) {
    const c = String.fromCharCode(byte);
    out += /[A-Za-z0-9*\-._]/.test(c)
      ? c
      : `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
  }
  return out;
}

function derivedValue(
  name: string,
  item: SfItem,
  message: HttpMessage,
  scheme: "https" | "http",
): string {
  const params = item.params.map(([key]) => key).filter((key) => key !== "req");
  const allowed = name === "@query-param" ? ["name"] : [];
  const unknown = params.find((key) => !allowed.includes(key));
  if (unknown) throw new SignatureError("parameter", `${name};${unknown}`);
  if (name === "@status") {
    if (message.kind !== "response")
      throw new SignatureError("responseOnly", name);
    return String(message.status).padStart(3, "0");
  }
  if (name === "@signature-params") throw new SignatureError("signatureParams");
  const known = [
    "@method",
    "@target-uri",
    "@authority",
    "@scheme",
    "@request-target",
    "@path",
    "@query",
    "@query-param",
  ];
  if (!known.includes(name)) throw new SignatureError("unknownDerived", name);
  if (message.kind !== "request") throw new SignatureError("requestOnly", name);
  if (name === "@method") return message.method;
  if (name === "@request-target") return message.target;
  const parts = requestParts(message, scheme);
  switch (name) {
    case "@target-uri":
      return parts.targetUri;
    case "@authority":
      return parts.authority;
    case "@scheme":
      return parts.scheme;
    case "@path":
      return parts.path;
    case "@query":
      return `?${parts.query ?? ""}`;
  }
  const wanted = paramFlag(item.params, "name");
  if (!wanted || wanted.type !== "string")
    throw new SignatureError("missingName");
  const matches = [...new URLSearchParams(parts.query ?? "")].filter(
    ([key]) => formEncode(key) === wanted.value,
  );
  if (!matches.length)
    throw new SignatureError("missingQueryParam", wanted.value);
  if (matches.length > 1)
    throw new SignatureError("duplicateQueryParam", wanted.value);
  return formEncode(matches[0][1]);
}

function fieldValue(
  name: string,
  item: SfItem,
  message: HttpMessage,
  types: Record<string, SfFieldType>,
): string {
  if (name !== name.toLowerCase()) throw new SignatureError("uppercase", name);
  const keys = item.params.map(([key]) => key).filter((key) => key !== "req");
  const unknown = keys.find((key) => !["sf", "key", "bs", "tr"].includes(key));
  if (unknown) throw new SignatureError("parameter", `${name};${unknown}`);
  if (keys.includes("bs") && (keys.includes("sf") || keys.includes("key")))
    throw new SignatureError("incompatible", name);
  if (keys.includes("tr")) throw new SignatureError("trailers", name);
  const values = headerValues(message, name);
  if (!values.length) throw new SignatureError("missingField", name);
  if (keys.includes("bs"))
    return serializeSfList(
      values.map((value) => ({
        value: { type: "binary", value: new TextEncoder().encode(value) },
        params: [],
      })),
    );
  const combined = values.join(", ");
  const key = paramFlag(item.params, "key");
  if (key) {
    if (key.type !== "string")
      throw new SignatureError("parameter", `${name};key`);
    let dictionary;
    try {
      dictionary = parseSfDictionary(combined);
    } catch {
      throw new SignatureError("notStructured", name);
    }
    const member = dictionary.find(([entry]) => entry === key.value);
    if (!member)
      throw new SignatureError("missingKey", `${name};key="${key.value}"`);
    return serializeSfMember(member[1]);
  }
  if (keys.includes("sf")) {
    const type = types[name];
    if (!type) throw new SignatureError("unknownType", name);
    try {
      return canonicalizeSfField(combined, type);
    } catch {
      throw new SignatureError("notStructured", name);
    }
  }
  return combined;
}

export type SignatureBaseLine = { identifier: string; value: string };
export type SignatureBase = {
  base: string;
  lines: SignatureBaseLine[];
  signatureParams: string;
};

export function createSignatureBase(
  context: SignatureContext,
  components: SfItem[],
  params: SfParameters,
): SignatureBase {
  const seen = new Set<string>();
  const lines: SignatureBaseLine[] = [];
  for (const item of components) {
    if (item.value.type !== "string") throw new SignatureError("component");
    const name = item.value.value;
    const identifier = serializeSfItem(item);
    const key = identityKey(item);
    if (seen.has(key)) throw new SignatureError("duplicate", identifier);
    seen.add(key);
    const req = paramFlag(item.params, "req");
    if (req && !(req.type === "boolean" && req.value))
      throw new SignatureError("parameter", identifier);
    let message = context.message;
    if (req) {
      if (context.message.kind === "request")
        throw new SignatureError("reqOnRequest", identifier);
      if (!context.request)
        throw new SignatureError("missingRequest", identifier);
      message = context.request;
    }
    const value = name.startsWith("@")
      ? derivedValue(name, item, message, context.scheme)
      : fieldValue(name, item, message, context.fieldTypes);
    if (/[\n\r]/.test(value)) throw new SignatureError("nonAscii", identifier);
    lines.push({ identifier, value });
  }
  const signatureParams = serializeSfMember({ items: components, params });
  const base = [
    ...lines.map((line) => `${line.identifier}: ${line.value}`),
    `"@signature-params": ${signatureParams}`,
  ].join("\n");
  if (!/^[\x00-\x7f]*$/.test(base)) throw new SignatureError("nonAscii");
  return { base, lines, signatureParams };
}

/* ------------------------------------------------------------------ */
/* Keys and algorithms                                                 */

type AlgorithmSpec = {
  importParams:
    RsaHashedImportParams | EcKeyImportParams | HmacImportParams | Algorithm;
  signParams: Algorithm | RsaPssParams | EcdsaParams;
  generate: RsaHashedKeyGenParams | EcKeyGenParams | Algorithm | null;
  curveOid?: number[];
};
const SPECS: Record<SignatureAlgorithm, AlgorithmSpec> = {
  "rsa-pss-sha512": {
    importParams: { name: "RSA-PSS", hash: "SHA-512" },
    signParams: { name: "RSA-PSS", saltLength: 64 } as RsaPssParams,
    generate: {
      name: "RSA-PSS",
      hash: "SHA-512",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
    },
  },
  "rsa-v1_5-sha256": {
    importParams: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    signParams: { name: "RSASSA-PKCS1-v1_5" },
    generate: {
      name: "RSASSA-PKCS1-v1_5",
      hash: "SHA-256",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
    },
  },
  "hmac-sha256": {
    importParams: { name: "HMAC", hash: "SHA-256" },
    signParams: { name: "HMAC" },
    generate: null,
  },
  "ecdsa-p256-sha256": {
    importParams: { name: "ECDSA", namedCurve: "P-256" },
    signParams: { name: "ECDSA", hash: "SHA-256" } as EcdsaParams,
    generate: { name: "ECDSA", namedCurve: "P-256" },
    curveOid: [0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07],
  },
  "ecdsa-p384-sha384": {
    importParams: { name: "ECDSA", namedCurve: "P-384" },
    signParams: { name: "ECDSA", hash: "SHA-384" } as EcdsaParams,
    generate: { name: "ECDSA", namedCurve: "P-384" },
    curveOid: [0x06, 0x05, 0x2b, 0x81, 0x04, 0x00, 0x22],
  },
  ed25519: {
    importParams: { name: "Ed25519" },
    signParams: { name: "Ed25519" },
    generate: { name: "Ed25519" },
  },
};

const RSA_ALGORITHM_ID = [
  0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01,
  0x05, 0x00,
];
const EC_PUBLIC_KEY_OID = [
  0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01,
];
const RSASSA_PSS_OID = [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x0a];

function der(tag: number, ...parts: (Uint8Array | number[])[]): Uint8Array {
  const body = parts.flatMap((part) => [...part]);
  const length =
    body.length < 0x80
      ? [body.length]
      : (() => {
          const bytes: number[] = [];
          for (let n = body.length; n; n >>= 8) bytes.unshift(n & 0xff);
          return [0x80 | bytes.length, ...bytes];
        })();
  return new Uint8Array([tag, ...length, ...body]);
}

function readDer(bytes: Uint8Array, offset: number) {
  const tag = bytes[offset];
  let length = bytes[offset + 1];
  let start = offset + 2;
  if (length & 0x80) {
    const count = length & 0x7f;
    length = 0;
    for (let i = 0; i < count; i++) length = (length << 8) | bytes[start + i];
    start += count;
  }
  if (tag === undefined || start + length > bytes.length)
    throw new SignatureError("key");
  return { tag, start, end: start + length };
}

/** WebCrypto accepts RSA keys only under rsaEncryption, so a PKCS#8 or SPKI
 * key labelled id-RSASSA-PSS (like the RFC's test-key-rsa-pss) is rewrapped. */
function normalizeRsaPss(bytes: Uint8Array, kind: "spki" | "pkcs8") {
  const outer = readDer(bytes, 0);
  let cursor = outer.start;
  const version = kind === "pkcs8" ? readDer(bytes, cursor) : null;
  if (version) cursor = version.end;
  const algorithm = readDer(bytes, cursor);
  const oid = readDer(bytes, algorithm.start);
  const oidBytes = [...bytes.slice(oid.start, oid.end)];
  if (oidBytes.join() !== RSASSA_PSS_OID.join()) return bytes;
  // The key element's content is the RSAPrivateKey (in an OCTET STRING) or
  // the BIT STRING payload (unused-bits byte included); rewrap it as is.
  const key = readDer(bytes, algorithm.end);
  const content = bytes.slice(key.start, key.end);
  return kind === "pkcs8"
    ? der(0x30, [0x02, 0x01, 0x00], RSA_ALGORITHM_ID, der(0x04, content))
    : der(0x30, RSA_ALGORITHM_ID, der(0x03, content));
}

type KeyMaterial =
  | { format: "raw"; data: Uint8Array }
  | { format: "jwk"; data: JsonWebKey }
  | { format: "spki" | "pkcs8"; data: Uint8Array };

function readKeyMaterial(
  algorithm: SignatureAlgorithm,
  text: string,
): KeyMaterial {
  const source = text.trim();
  if (!source) throw new SignatureError("key");
  if (source.startsWith("{")) {
    let jwk: Record<string, unknown>;
    try {
      jwk = JSON.parse(source);
    } catch {
      throw new SignatureError("key");
    }
    const pick = (...names: string[]) =>
      Object.fromEntries(
        names
          .filter((name) => typeof jwk[name] === "string")
          .map((name) => [name, jwk[name]]),
      );
    const clean = pick(
      "kty",
      "crv",
      "n",
      "e",
      "x",
      "y",
      "k",
      "d",
      "p",
      "q",
      "dp",
      "dq",
      "qi",
    );
    return { format: "jwk", data: clean as JsonWebKey };
  }
  const pem = /-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/.exec(
    source,
  );
  if (!pem) {
    if (algorithm !== "hmac-sha256") throw new SignatureError("key");
    const bytes = decodeBase64(
      source.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/"),
    );
    if (!bytes?.length) throw new SignatureError("key");
    return { format: "raw", data: bytes };
  }
  const bytes = decodeBase64(pem[2].replace(/\s+/g, ""));
  if (!bytes?.length) throw new SignatureError("key");
  switch (pem[1]) {
    case "PUBLIC KEY":
      return { format: "spki", data: normalizeRsaPss(bytes, "spki") };
    case "PRIVATE KEY":
      return { format: "pkcs8", data: normalizeRsaPss(bytes, "pkcs8") };
    case "RSA PUBLIC KEY":
      return {
        format: "spki",
        data: der(0x30, RSA_ALGORITHM_ID, der(0x03, [0x00], bytes)),
      };
    case "RSA PRIVATE KEY":
      return {
        format: "pkcs8",
        data: der(0x30, [0x02, 0x01, 0x00], RSA_ALGORITHM_ID, der(0x04, bytes)),
      };
    case "EC PRIVATE KEY": {
      const curve = SPECS[algorithm].curveOid;
      if (!curve) throw new SignatureError("key");
      return {
        format: "pkcs8",
        data: der(
          0x30,
          [0x02, 0x01, 0x00],
          der(0x30, EC_PUBLIC_KEY_OID, curve),
          der(0x04, bytes),
        ),
      };
    }
    default:
      throw new SignatureError("key");
  }
}

const PRIVATE_JWK_MEMBERS = ["d", "p", "q", "dp", "dq", "qi"];

async function importKey(
  algorithm: SignatureAlgorithm,
  text: string,
  usage: "sign" | "verify",
): Promise<CryptoKey> {
  const spec = SPECS[algorithm];
  const material = readKeyMaterial(algorithm, text);
  try {
    if (algorithm === "hmac-sha256")
      return await (material.format === "jwk"
        ? subtle().importKey("jwk", material.data, spec.importParams, false, [
            usage,
          ])
        : subtle().importKey(
            "raw",
            material.data as Uint8Array<ArrayBuffer>,
            spec.importParams,
            false,
            [usage],
          ));
    const isPrivate =
      material.format === "pkcs8" ||
      (material.format === "jwk" && typeof material.data.d === "string");
    if (usage === "sign" && !isPrivate)
      throw new SignatureError("privateKeyRequired");
    if (usage === "verify" && isPrivate) {
      // Verification only needs the public half of a private key.
      const jwk =
        material.format === "jwk"
          ? material.data
          : await subtle().exportKey(
              "jwk",
              await subtle().importKey(
                "pkcs8",
                material.data as Uint8Array<ArrayBuffer>,
                spec.importParams,
                true,
                ["sign"],
              ),
            );
      const publicJwk = Object.fromEntries(
        Object.entries(jwk).filter(
          ([name]) => !PRIVATE_JWK_MEMBERS.includes(name) && name !== "key_ops",
        ),
      );
      return await subtle().importKey(
        "jwk",
        publicJwk,
        spec.importParams,
        false,
        ["verify"],
      );
    }
    if (material.format === "jwk")
      return await subtle().importKey(
        "jwk",
        material.data,
        spec.importParams,
        false,
        [usage],
      );
    return await subtle().importKey(
      material.format as "spki" | "pkcs8",
      material.data as Uint8Array<ArrayBuffer>,
      spec.importParams,
      false,
      [usage],
    );
  } catch (error) {
    if (error instanceof SignatureError) throw error;
    throw new SignatureError("key");
  }
}

/** New key material: a JWK pair, or a random 64-byte base64 HMAC secret. */
export async function generateSignatureKey(algorithm: SignatureAlgorithm) {
  const spec = SPECS[algorithm];
  if (!spec.generate) {
    const secret = encodeBase64(
      globalThis.crypto.getRandomValues(new Uint8Array(64)),
    );
    return { privateKey: secret, publicKey: secret };
  }
  const pair = (await subtle().generateKey(spec.generate, true, [
    "sign",
    "verify",
  ])) as CryptoKeyPair;
  const strip = ({ key_ops, ext, ...rest }: JsonWebKey) => {
    void key_ops;
    void ext;
    return rest;
  };
  return {
    privateKey: JSON.stringify(
      strip(await subtle().exportKey("jwk", pair.privateKey)),
      null,
      2,
    ),
    publicKey: JSON.stringify(
      strip(await subtle().exportKey("jwk", pair.publicKey)),
      null,
      2,
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Signing and verification                                            */

const LABEL = /^[a-z*][a-z0-9_\-.*]*$/;
const stringParam = (value: string): SfBareItem => {
  if (!/^[\x20-\x7e]*$/.test(value)) throw new SignatureError("metadata");
  return { type: "string", value };
};

export type SignOptions = {
  label: string;
  components: SfItem[];
  created: number | null;
  expires: number | null;
  keyid: string;
  nonce: string;
  tag: string;
  includeAlgorithm: boolean;
  algorithm: SignatureAlgorithm;
  key: string;
};

function existingLabels(message: HttpMessage) {
  const labels = new Set<string>();
  for (const field of ["signature-input", "signature"]) {
    const values = headerValues(message, field);
    if (!values.length) continue;
    try {
      for (const [label] of parseSfDictionary(values.join(", ")))
        labels.add(label);
    } catch {
      throw new SignatureError("signatureFields", field);
    }
  }
  return labels;
}

export async function signHttpMessage(
  context: SignatureContext,
  options: SignOptions,
) {
  if (!LABEL.test(options.label)) throw new SignatureError("label");
  if (existingLabels(context.message).has(options.label))
    throw new SignatureError("labelExists", options.label);
  const params: SfParameters = [];
  if (options.created !== null)
    params.push(["created", { type: "integer", value: options.created }]);
  if (options.expires !== null)
    params.push(["expires", { type: "integer", value: options.expires }]);
  if (options.keyid) params.push(["keyid", stringParam(options.keyid)]);
  if (options.includeAlgorithm)
    params.push(["alg", { type: "string", value: options.algorithm }]);
  if (options.nonce) params.push(["nonce", stringParam(options.nonce)]);
  if (options.tag) params.push(["tag", stringParam(options.tag)]);
  const base = createSignatureBase(context, options.components, params);
  const key = await importKey(options.algorithm, options.key, "sign");
  const signature = new Uint8Array(
    await subtle().sign(
      SPECS[options.algorithm].signParams,
      key,
      new TextEncoder().encode(base.base),
    ),
  );
  const signatureInput = `${options.label}=${base.signatureParams}`;
  const signatureValue = serializeSfDictionary([
    [
      options.label,
      { value: { type: "binary", value: signature }, params: [] },
    ],
  ]);
  return { ...base, signatureInput, signature: signatureValue };
}

export type VerifyOptions = {
  algorithm: SignatureAlgorithm;
  key: string;
  label: string | null;
  required: SfItem[];
  maxAge: number | null;
  now: number;
};
export type SignatureVerification = {
  label: string;
  valid: boolean;
  error: SignatureErrorCode | null;
  detail: string;
  base: string;
  components: string[];
  created: number | null;
  expires: number | null;
  keyid: string;
  alg: string;
  nonce: string;
  tag: string;
};

function readSignatureFields(message: HttpMessage) {
  const read = (field: string) => {
    const values = headerValues(message, field);
    if (!values.length) return null;
    const combined = values.join(", ");
    let dictionary;
    let duplicates: string[];
    try {
      dictionary = parseSfDictionary(combined);
      duplicates = findSfDictionaryDuplicateKeys(combined);
    } catch {
      throw new SignatureError("signatureFields", field);
    }
    // RFC 9421 §4.1/§4.2: labels MUST be unique across all field values;
    // silently keeping the last one would let parties verify different
    // signatures under the same label.
    if (duplicates.length)
      throw new SignatureError("duplicateLabel", duplicates.join(", "));
    return dictionary;
  };
  const inputs = read("signature-input");
  const signatures = read("signature");
  if (!inputs && !signatures) throw new SignatureError("noSignatures");
  return { inputs: inputs ?? [], signatures: signatures ?? [] };
}

/** Labels found in the message's Signature-Input field. */
export function listSignatureLabels(message: HttpMessage) {
  return readSignatureFields(message).inputs.map(([label]) => label);
}

export async function verifyHttpMessage(
  context: SignatureContext,
  options: VerifyOptions,
): Promise<SignatureVerification[]> {
  const { inputs, signatures } = readSignatureFields(context.message);
  const labels = [
    ...new Set([
      ...inputs.map(([label]) => label),
      ...signatures.map(([label]) => label),
    ]),
  ];
  const selected = options.label === null ? labels : [options.label];
  if (options.label !== null && !labels.includes(options.label))
    throw new SignatureError("unknownLabel", options.label);
  const requiredKeys = options.required.map(identityKey);
  const results: SignatureVerification[] = [];
  for (const label of selected) {
    const result: SignatureVerification = {
      label,
      valid: false,
      error: null,
      detail: "",
      base: "",
      components: [],
      created: null,
      expires: null,
      keyid: "",
      alg: "",
      nonce: "",
      tag: "",
    };
    results.push(result);
    try {
      const input = inputs.find(([name]) => name === label)?.[1];
      const signature = signatures.find(([name]) => name === label)?.[1];
      if (!input || !signature) throw new SignatureError("labelMismatch");
      if (
        !isInnerList(input) ||
        input.items.some((item) => item.value.type !== "string")
      )
        throw new SignatureError("notInnerList");
      if (isInnerList(signature) || signature.value.type !== "binary")
        throw new SignatureError("notByteSequence");
      result.components = input.items.map(serializeSfItem);
      for (const [name, value] of input.params) {
        if (
          (name === "created" || name === "expires") &&
          value.type !== "integer"
        )
          throw new SignatureError("metadata", name);
        if (name === "created" && value.type === "integer")
          result.created = value.value;
        if (name === "expires" && value.type === "integer")
          result.expires = value.value;
        if (["keyid", "alg", "nonce", "tag"].includes(name)) {
          if (value.type !== "string")
            throw new SignatureError("metadata", name);
          result[name as "keyid" | "alg" | "nonce" | "tag"] = value.value;
        }
      }
      if (result.alg && result.alg !== options.algorithm)
        throw new SignatureError("algorithmMismatch", result.alg);
      if (result.expires !== null && result.expires < options.now)
        throw new SignatureError("expired");
      if (
        result.created !== null &&
        result.created > options.now + CLOCK_SKEW_SECONDS
      )
        throw new SignatureError("future");
      if (options.maxAge !== null) {
        if (result.created === null) throw new SignatureError("missingCreated");
        if (options.now - result.created > options.maxAge)
          throw new SignatureError("tooOld");
      }
      const covered = new Set(input.items.map(identityKey));
      const missing = options.required.find(
        (_, i) => !covered.has(requiredKeys[i]),
      );
      if (missing)
        throw new SignatureError("missingRequired", serializeSfItem(missing));
      const base = createSignatureBase(context, input.items, input.params);
      result.base = base.base;
      const key = await importKey(options.algorithm, options.key, "verify");
      result.valid = await subtle().verify(
        SPECS[options.algorithm].signParams,
        key,
        signature.value.value as Uint8Array<ArrayBuffer>,
        new TextEncoder().encode(base.base),
      );
      if (!result.valid) result.error = "invalid";
    } catch (error) {
      if (!(error instanceof SignatureError)) throw error;
      result.error = error.code;
      result.detail = error.detail;
    }
  }
  return results;
}

/* ------------------------------------------------------------------ */
/* RFC 9530 Content-Digest                                             */

export const DIGEST_ALGORITHMS = {
  "sha-256": "SHA-256",
  "sha-512": "SHA-512",
} as const;
export type DigestAlgorithm = keyof typeof DIGEST_ALGORITHMS;
const DEPRECATED_DIGESTS = [
  "md5",
  "sha",
  "unixsum",
  "unixcksum",
  "adler",
  "crc32c",
];

async function digest(algorithm: DigestAlgorithm, body: string) {
  return new Uint8Array(
    await subtle().digest(
      DIGEST_ALGORITHMS[algorithm],
      new TextEncoder().encode(body),
    ),
  );
}

/** Content-Digest field value over the UTF-8 bytes of the content. */
export async function computeContentDigest(
  body: string,
  algorithms: DigestAlgorithm[],
): Promise<string> {
  const members: [string, SfItem][] = [];
  for (const algorithm of algorithms)
    members.push([
      algorithm,
      {
        value: { type: "binary", value: await digest(algorithm, body) },
        params: [],
      },
    ]);
  return serializeSfDictionary(members);
}

export type DigestCheck = {
  algorithm: string;
  status: "match" | "mismatch" | "deprecated" | "unknown" | "malformed";
};

export async function checkContentDigest(
  message: HttpMessage,
): Promise<DigestCheck[]> {
  const values = headerValues(message, "content-digest");
  if (!values.length) throw new SignatureError("noDigest");
  let dictionary;
  try {
    dictionary = parseSfDictionary(values.join(", "));
  } catch {
    throw new SignatureError("digestField");
  }
  const checks: DigestCheck[] = [];
  for (const [algorithm, member] of dictionary) {
    if (isInnerList(member) || member.value.type !== "binary") {
      checks.push({ algorithm, status: "malformed" });
    } else if (algorithm in DIGEST_ALGORITHMS) {
      const expected = await digest(algorithm as DigestAlgorithm, message.body);
      const actual = member.value.value;
      const equal =
        expected.length === actual.length &&
        expected.every((byte, i) => byte === actual[i]);
      checks.push({ algorithm, status: equal ? "match" : "mismatch" });
    } else
      checks.push({
        algorithm,
        status: DEPRECATED_DIGESTS.includes(algorithm)
          ? "deprecated"
          : "unknown",
      });
  }
  return checks;
}
