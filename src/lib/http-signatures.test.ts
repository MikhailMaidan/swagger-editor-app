import { describe, expect, it } from "vitest";
import {
  SignatureError,
  appendHeaders,
  checkContentDigest,
  computeContentDigest,
  createSignatureBase,
  generateSignatureKey,
  listSignatureLabels,
  parseComponentLines,
  parseFieldTypes,
  parseHttpMessage,
  signHttpMessage,
  verifyHttpMessage,
  withHeader,
  type SignatureAlgorithm,
  type SignatureContext,
} from "./http-signatures";
import { parseSfItem, type SfParameters } from "./structured-fields";

/** RFC 8792 single-backslash unwrapping of the RFC's long lines. */
const unwrap = (text: string) => text.replace(/\\\n\s*/g, "");
const dedent = (text: string) =>
  unwrap(text)
    .split("\n")
    .map((line) => line.replace(/^ {4}/, ""))
    .join("\n")
    .trim();

// RFC 9421 Appendix B.1 test keys.
const RSA_PUBLIC = `-----BEGIN RSA PUBLIC KEY-----
MIIBCgKCAQEAhAKYdtoeoy8zcAcR874L8cnZxKzAGwd7v36APp7Pv6Q2jdsPBRrw
WEBnez6d0UDKDwGbc6nxfEXAy5mbhgajzrw3MOEt8uA5txSKobBpKDeBLOsdJKFq
MGmXCQvEG7YemcxDTRPxAleIAgYYRjTSd/QBwVW9OwNFhekro3RtlinV0a75jfZg
kne/YiktSvLG34lw2zqXBDTC5NHROUqGTlML4PlNZS5Ri2U4aCNx2rUPRcKIlE0P
uKxI4T+HIaFpv8+rdV6eUgOrB2xeI1dSFFn/nnv5OoZJEIB+VmuKn3DCUcCZSFlQ
PSXSfBDiUGhwOw76WuSSsf1D4b/vLoJ10wIDAQAB
-----END RSA PUBLIC KEY-----`;
const RSA_PRIVATE = `-----BEGIN RSA PRIVATE KEY-----
MIIEqAIBAAKCAQEAhAKYdtoeoy8zcAcR874L8cnZxKzAGwd7v36APp7Pv6Q2jdsP
BRrwWEBnez6d0UDKDwGbc6nxfEXAy5mbhgajzrw3MOEt8uA5txSKobBpKDeBLOsd
JKFqMGmXCQvEG7YemcxDTRPxAleIAgYYRjTSd/QBwVW9OwNFhekro3RtlinV0a75
jfZgkne/YiktSvLG34lw2zqXBDTC5NHROUqGTlML4PlNZS5Ri2U4aCNx2rUPRcKI
lE0PuKxI4T+HIaFpv8+rdV6eUgOrB2xeI1dSFFn/nnv5OoZJEIB+VmuKn3DCUcCZ
SFlQPSXSfBDiUGhwOw76WuSSsf1D4b/vLoJ10wIDAQABAoIBAG/JZuSWdoVHbi56
vjgCgkjg3lkO1KrO3nrdm6nrgA9P9qaPjxuKoWaKO1cBQlE1pSWp/cKncYgD5WxE
CpAnRUXG2pG4zdkzCYzAh1i+c34L6oZoHsirK6oNcEnHveydfzJL5934egm6p8DW
+m1RQ70yUt4uRc0YSor+q1LGJvGQHReF0WmJBZHrhz5e63Pq7lE0gIwuBqL8SMaA
yRXtK+JGxZpImTq+NHvEWWCu09SCq0r838ceQI55SvzmTkwqtC+8AT2zFviMZkKR
Qo6SPsrqItxZWRty2izawTF0Bf5S2VAx7O+6t3wBsQ1sLptoSgX3QblELY5asI0J
YFz7LJECgYkAsqeUJmqXE3LP8tYoIjMIAKiTm9o6psPlc8CrLI9CH0UbuaA2JCOM
cCNq8SyYbTqgnWlB9ZfcAm/cFpA8tYci9m5vYK8HNxQr+8FS3Qo8N9RJ8d0U5Csw
DzMYfRghAfUGwmlWj5hp1pQzAuhwbOXFtxKHVsMPhz1IBtF9Y8jvgqgYHLbmyiu1
mwJ5AL0pYF0G7x81prlARURwHo0Yf52kEw1dxpx+JXER7hQRWQki5/NsUEtv+8RT
qn2m6qte5DXLyn83b1qRscSdnCCwKtKWUug5q2ZbwVOCJCtmRwmnP131lWRYfj67
B/xJ1ZA6X3GEf4sNReNAtaucPEelgR2nsN0gKQKBiGoqHWbK1qYvBxX2X3kbPDkv
9C+celgZd2PW7aGYLCHq7nPbmfDV0yHcWjOhXZ8jRMjmANVR/eLQ2EfsRLdW69bn
f3ZD7JS1fwGnO3exGmHO3HZG+6AvberKYVYNHahNFEw5TsAcQWDLRpkGybBcxqZo
81YCqlqidwfeO5YtlO7etx1xLyqa2NsCeG9A86UjG+aeNnXEIDk1PDK+EuiThIUa
/2IxKzJKWl1BKr2d4xAfR0ZnEYuRrbeDQYgTImOlfW6/GuYIxKYgEKCFHFqJATAG
IxHrq1PDOiSwXd2GmVVYyEmhZnbcp8CxaEMQoevxAta0ssMK3w6UsDtvUvYvF22m
qQKBiD5GwESzsFPy3Ga0MvZpn3D6EJQLgsnrtUPZx+z2Ep2x0xc5orneB5fGyF1P
WtP+fG5Q6Dpdz3LRfm+KwBCWFKQjg7uTxcjerhBWEYPmEMKYwTJF5PBG9/ddvHLQ
EQeNC8fHGg4UXU8mhHnSBt3EA10qQJfRDs15M38eG2cYwB1PZpDHScDnDA0=
-----END RSA PRIVATE KEY-----`;
const RSA_PSS_PUBLIC = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAr4tmm3r20Wd/PbqvP1s2
+QEtvpuRaV8Yq40gjUR8y2Rjxa6dpG2GXHbPfvMs8ct+Lh1GH45x28Rw3Ry53mm+
oAXjyQ86OnDkZ5N8lYbggD4O3w6M6pAvLkhk95AndTrifbIFPNU8PPMO7OyrFAHq
gDsznjPFmTOtCEcN2Z1FpWgchwuYLPL+Wokqltd11nqqzi+bJ9cvSKADYdUAAN5W
Utzdpiy6LbTgSxP7ociU4Tn0g5I6aDZJ7A8Lzo0KSyZYoA485mqcO0GVAdVw9lq4
aOT9v6d+nb4bnNkQVklLQ3fVAvJm+xdDOp9LCNCN48V2pnDOkFV6+U9nV5oyc6XI
2wIDAQAB
-----END PUBLIC KEY-----`;
const RSA_PSS_PRIVATE = `-----BEGIN PRIVATE KEY-----
MIIEvgIBADALBgkqhkiG9w0BAQoEggSqMIIEpgIBAAKCAQEAr4tmm3r20Wd/Pbqv
P1s2+QEtvpuRaV8Yq40gjUR8y2Rjxa6dpG2GXHbPfvMs8ct+Lh1GH45x28Rw3Ry5
3mm+oAXjyQ86OnDkZ5N8lYbggD4O3w6M6pAvLkhk95AndTrifbIFPNU8PPMO7Oyr
FAHqgDsznjPFmTOtCEcN2Z1FpWgchwuYLPL+Wokqltd11nqqzi+bJ9cvSKADYdUA
AN5WUtzdpiy6LbTgSxP7ociU4Tn0g5I6aDZJ7A8Lzo0KSyZYoA485mqcO0GVAdVw
9lq4aOT9v6d+nb4bnNkQVklLQ3fVAvJm+xdDOp9LCNCN48V2pnDOkFV6+U9nV5oy
c6XI2wIDAQABAoIBAQCUB8ip+kJiiZVKF8AqfB/aUP0jTAqOQewK1kKJ/iQCXBCq
pbo360gvdt05H5VZ/RDVkEgO2k73VSsbulqezKs8RFs2tEmU+JgTI9MeQJPWcP6X
aKy6LIYs0E2cWgp8GADgoBs8llBq0UhX0KffglIeek3n7Z6Gt4YFge2TAcW2WbN4
XfK7lupFyo6HHyWRiYHMMARQXLJeOSdTn5aMBP0PO4bQyk5ORxTUSeOciPJUFktQ
HkvGbym7KryEfwH8Tks0L7WhzyP60PL3xS9FNOJi9m+zztwYIXGDQuKM2GDsITeD
2mI2oHoPMyAD0wdI7BwSVW18p1h+jgfc4dlexKYRAoGBAOVfuiEiOchGghV5vn5N
RDNscAFnpHj1QgMr6/UG05RTgmcLfVsI1I4bSkbrIuVKviGGf7atlkROALOG/xRx
DLadgBEeNyHL5lz6ihQaFJLVQ0u3U4SB67J0YtVO3R6lXcIjBDHuY8SjYJ7Ci6Z6
vuDcoaEujnlrtUhaMxvSfcUJAoGBAMPsCHXte1uWNAqYad2WdLjPDlKtQJK1diCm
rqmB2g8QE99hDOHItjDBEdpyFBKOIP+NpVtM2KLhRajjcL9Ph8jrID6XUqikQuVi
4J9FV2m42jXMuioTT13idAILanYg8D3idvy/3isDVkON0X3UAVKrgMEne0hJpkPL
FYqgetvDAoGBAKLQ6JZMbSe0pPIJkSamQhsehgL5Rs51iX4m1z7+sYFAJfhvN3Q/
OGIHDRp6HjMUcxHpHw7U+S1TETxePwKLnLKj6hw8jnX2/nZRgWHzgVcY+sPsReRx
NJVf+Cfh6yOtznfX00p+JWOXdSY8glSSHJwRAMog+hFGW1AYdt7w80XBAoGBAImR
NUugqapgaEA8TrFxkJmngXYaAqpA0iYRA7kv3S4QavPBUGtFJHBNULzitydkNtVZ
3w6hgce0h9YThTo/nKc+OZDZbgfN9s7cQ75x0PQCAO4fx2P91Q+mDzDUVTeG30mE
t2m3S0dGe47JiJxifV9P3wNBNrZGSIF3mrORBVNDAoGBAI0QKn2Iv7Sgo4T/XjND
dl2kZTXqGAk8dOhpUiw/HdM3OGWbhHj2NdCzBliOmPyQtAr770GITWvbAI+IRYyF
S7Fnk6ZVVVHsxjtaHy1uJGFlaZzKR4AGNaUTOJMs6NadzCmGPAxNQQOCqoUjn4XR
rOjr9w349JooGXhOxbu8nOxX
-----END PRIVATE KEY-----`;
const P256_PUBLIC = `-----BEGIN PUBLIC KEY-----
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEqIVYZVLCrPZHGHjP17CTW0/+D9Lf
w0EkjqF7xB4FivAxzic30tMM4GF+hR6Dxh71Z50VGGdldkkDXZCnTNnoXQ==
-----END PUBLIC KEY-----`;
const P256_PRIVATE = `-----BEGIN EC PRIVATE KEY-----
MHcCAQEEIFKbhfNZfpDsW43+0+JjUr9K+bTeuxopu653+hBaXGA7oAoGCCqGSM49
AwEHoUQDQgAEqIVYZVLCrPZHGHjP17CTW0/+D9Lfw0EkjqF7xB4FivAxzic30tMM
4GF+hR6Dxh71Z50VGGdldkkDXZCnTNnoXQ==
-----END EC PRIVATE KEY-----`;
const ED25519_PUBLIC = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAJrQLj5P/89iXES9+vFgrIy29clF9CC/oPPsw3c5D0bs=
-----END PUBLIC KEY-----`;
const ED25519_PRIVATE = `-----BEGIN PRIVATE KEY-----
MC4CAQAwBQYDK2VwBCIEIJ+DYvh6SEqVTm50DFtMDoQikTmiCqirVv9mWG9qfSnF
-----END PRIVATE KEY-----`;
const ED25519_JWK = JSON.stringify({
  kty: "OKP",
  crv: "Ed25519",
  kid: "test-key-ed25519",
  d: "n4Ni-HpISpVObnQMW0wOhCKROaIKqKtW_2ZYb2p9KcU",
  x: "JrQLj5P_89iXES9-vFgrIy29clF9CC_oPPsw3c5D0bs",
});
const SHARED_SECRET =
  unwrap(`uzvJfB4u3N0Jy4T7NZ75MDVcr8zSTInedJtkgcu46YW4XByzNJjxBdtjUkdJPBt\\
  bmHhIDi6pcl8jsasjlTMtDQ==`);

// RFC 9421 Appendix B.2 test messages.
const TEST_REQUEST = dedent(`
    POST /foo?param=Value&Pet=dog HTTP/1.1
    Host: example.com
    Date: Tue, 20 Apr 2021 02:07:55 GMT
    Content-Type: application/json
    Content-Digest: sha-512=:WZDPaVn/7XgHaAy8pmojAkGWoRx2UFChF41A2svX+T\\
      aPm+AbwAgBWnrIiYllu7BNNyealdVLvRwEmTHWXvJwew==:
    Content-Length: 18

    {"hello": "world"}`);
const TEST_RESPONSE = dedent(`
    HTTP/1.1 200 OK
    Date: Tue, 20 Apr 2021 02:07:56 GMT
    Content-Type: application/json
    Content-Digest: sha-512=:mEWXIS7MaLRuGgxOBdODa3xqM1XdEvxoYhvlCFJ41Q\\
      JgJc4GTsPp29l5oGX69wWdXymyU0rjJuahq4l5aGgfLQ==:
    Content-Length: 23

    {"message": "good dog"}`);

const context = (
  message: string,
  request: string | null = null,
  fieldTypes = "",
): SignatureContext => ({
  message: parseHttpMessage(message),
  request: request === null ? null : parseHttpMessage(request),
  scheme: "https",
  fieldTypes: parseFieldTypes(fieldTypes),
});
const signed = (message: string, input: string, signature: string) =>
  appendHeaders(message, [
    `Signature-Input: ${unwrap(input)}`,
    `Signature: ${unwrap(signature)}`,
  ]);
const verify = (
  message: string,
  algorithm: SignatureAlgorithm,
  key: string,
  extra: Partial<Parameters<typeof verifyHttpMessage>[1]> = {},
  request: string | null = null,
) =>
  verifyHttpMessage(context(message, request), {
    algorithm,
    key,
    label: null,
    required: [],
    maxAge: null,
    now: 1618884480,
    ...extra,
  });
const params = (text: string): SfParameters => parseSfItem(`x${text}`).params;

describe("RFC 9421 HTTP Message Signatures", () => {
  it("reproduces the RFC's signature base for the Section 2.5 example", () => {
    const base = createSignatureBase(
      context(TEST_REQUEST),
      parseComponentLines(
        '"@method"\n"@authority"\n"@path"\ncontent-digest\ncontent-length\ncontent-type',
      ),
      params(';created=1618884473;keyid="test-key-rsa-pss"'),
    );
    expect(base.base).toBe(
      dedent(`
    "@method": POST
    "@authority": example.com
    "@path": /foo
    "content-digest": sha-512=:WZDPaVn/7XgHaAy8pmojAkGWoRx2UFChF41A2svX\\
      +TaPm+AbwAgBWnrIiYllu7BNNyealdVLvRwEmTHWXvJwew==:
    "content-length": 18
    "content-type": application/json
    "@signature-params": ("@method" "@authority" "@path" \\
      "content-digest" "content-length" "content-type")\\
      ;created=1618884473;keyid="test-key-rsa-pss"`),
    );
  });

  it("canonicalizes fields: combination, obs-fold, sf, key and bs (Section 2.1)", () => {
    const message = [
      "GET /path HTTP/1.1",
      "Host: www.example.com",
      "X-OWS-Header:   Leading and trailing whitespace.   ",
      "X-Obs-Fold-Header: Obsolete",
      "    line folding.",
      "Cache-Control: max-age=60",
      "Cache-Control:    must-revalidate",
      "Example-Dict:  a=1,    b=2;x=1;y=2,   c=(a   b   c), d",
      "X-Empty-Header: ",
      "Example-Header: value, with, lots",
      "Example-Header: of, commas",
      "",
      "",
    ].join("\n");
    const base = createSignatureBase(
      context(message, null, "example-dict: dictionary"),
      parseComponentLines(
        [
          "x-ows-header",
          "x-obs-fold-header",
          "cache-control",
          "example-dict",
          '"example-dict";sf',
          'example-dict;key="a"',
          'example-dict;key="d"',
          'example-dict;key="b"',
          'example-dict;key="c"',
          "x-empty-header",
          "example-header;bs",
        ].join("\n"),
      ),
      [],
    );
    expect(
      base.lines.map((line) => `${line.identifier}: ${line.value}`),
    ).toEqual([
      '"x-ows-header": Leading and trailing whitespace.',
      '"x-obs-fold-header": Obsolete line folding.',
      '"cache-control": max-age=60, must-revalidate',
      '"example-dict": a=1,    b=2;x=1;y=2,   c=(a   b   c), d',
      '"example-dict";sf: a=1, b=2;x=1;y=2, c=(a b c), d',
      '"example-dict";key="a": 1',
      '"example-dict";key="d": ?1',
      '"example-dict";key="b": 2;x=1;y=2',
      '"example-dict";key="c": (a b c)',
      '"x-empty-header": ',
      '"example-header";bs: :dmFsdWUsIHdpdGgsIGxvdHM=:, :b2YsIGNvbW1hcw==:',
    ]);
  });

  it("derives request components and encodes query parameters (Section 2.2)", () => {
    const base = createSignatureBase(
      context(
        unwrap(`GET /parameters?var=this%20is%20a%20big%0Amultiline%20value&\\
  bar=with+plus+whitespace&fa%C3%A7ade%22%3A%20=something HTTP/1.1
Host: WWW.Example.com:443
Date: Tue, 20 Apr 2021 02:07:56 GMT

`),
      ),
      parseComponentLines(
        [
          "@method",
          "@target-uri",
          "@authority",
          "@scheme",
          "@request-target",
          "@path",
          "@query",
          '@query-param;name="var"',
          '@query-param;name="bar"',
          '@query-param;name="fa%C3%A7ade%22%3A%20"',
        ].join("\n"),
      ),
      [],
    );
    expect(base.lines.map((line) => line.value)).toEqual([
      "GET",
      "https://WWW.Example.com:443/parameters?var=this%20is%20a%20big%0Amultiline%20value&bar=with+plus+whitespace&fa%C3%A7ade%22%3A%20=something",
      "www.example.com",
      "https",
      "/parameters?var=this%20is%20a%20big%0Amultiline%20value&bar=with+plus+whitespace&fa%C3%A7ade%22%3A%20=something",
      "/parameters",
      "?var=this%20is%20a%20big%0Amultiline%20value&bar=with+plus+whitespace&fa%C3%A7ade%22%3A%20=something",
      "this%20is%20a%20big%0Amultiline%20value",
      "with%20plus%20whitespace",
      "something",
    ]);
  });

  it("verifies the RSA-PSS test cases B.2.1-B.2.3", async () => {
    const message = signed(
      signed(
        signed(
          TEST_REQUEST,
          'sig-b21=();created=1618884473;keyid="test-key-rsa-pss";nonce="b3k2pp5k7z-50gnwp.yemd"',
          `sig-b21=:d2pmTvmbncD3xQm8E9ZV2828BjQWGgiwAaw5bAkgibUopem\\
  LJcWDy/lkbbHAve4cRAtx31Iq786U7it++wgGxbtRxf8Udx7zFZsckzXaJMkA7ChG\\
  52eSkFxykJeNqsrWH5S+oxNFlD4dzVuwe8DhTSja8xxbR/Z2cOGdCbzR72rgFWhzx\\
  2VjBqJzsPLMIQKhO4DGezXehhWwE56YCE+O6c0mKZsfxVrogUvA4HELjVKWmAvtl6\\
  UnCh8jYzuVG5WSb/QEVPnP5TmcAnLH1g+s++v6d4s8m0gCw1fV5/SITLq9mhho8K3\\
  +7EPYTU8IU1bLhdxO5Nyt8C8ssinQ98Xw9Q==:`,
        ),
        `sig-b22=("@authority" "content-digest" \\
  "@query-param";name="Pet");created=1618884473\\
  ;keyid="test-key-rsa-pss";tag="header-example"`,
        `sig-b22=:LjbtqUbfmvjj5C5kr1Ugj4PmLYvx9wVjZvD9GsTT4F7GrcQ\\
  EdJzgI9qHxICagShLRiLMlAJjtq6N4CDfKtjvuJyE5qH7KT8UCMkSowOB4+ECxCmT\\
  8rtAmj/0PIXxi0A0nxKyB09RNrCQibbUjsLS/2YyFYXEu4TRJQzRw1rLEuEfY17SA\\
  RYhpTlaqwZVtR8NV7+4UKkjqpcAoFqWFQh62s7Cl+H2fjBSpqfZUJcsIk4N6wiKYd\\
  4je2U/lankenQ99PZfB4jY3I5rSV2DSBVkSFsURIjYErOs0tFTQosMTAoxk//0RoK\\
  UqiYY8Bh0aaUEb0rQl3/XaVe4bXTugEjHSw==:`,
      ),
      `sig-b23=("date" "@method" "@path" "@query" \\
  "@authority" "content-type" "content-digest" "content-length")\\
  ;created=1618884473;keyid="test-key-rsa-pss"`,
      `sig-b23=:bbN8oArOxYoyylQQUU6QYwrTuaxLwjAC9fbY2F6SVWvh0yB\\
  iMIRGOnMYwZ/5MR6fb0Kh1rIRASVxFkeGt683+qRpRRU5p2voTp768ZrCUb38K0fU\\
  xN0O0iC59DzYx8DFll5GmydPxSmme9v6ULbMFkl+V5B1TP/yPViV7KsLNmvKiLJH1\\
  pFkh/aYA2HXXZzNBXmIkoQoLd7YfW91kE9o/CCoC1xMy7JA1ipwvKvfrs65ldmlu9\\
  bpG6A9BmzhuzF8Eim5f8ui9eH8LZH896+QIF61ka39VBrohr9iyMUJpvRX2Zbhl5Z\\
  JzSRxpJyoEZAFL2FUo5fTIztsDZKEgM4cUA==:`,
    );
    expect(listSignatureLabels(parseHttpMessage(message))).toEqual([
      "sig-b21",
      "sig-b22",
      "sig-b23",
    ]);
    const results = await verify(message, "rsa-pss-sha512", RSA_PSS_PUBLIC);
    expect(results.map((r) => [r.label, r.valid, r.error])).toEqual([
      ["sig-b21", true, null],
      ["sig-b22", true, null],
      ["sig-b23", true, null],
    ]);
    expect(results[1].base).toContain('"@query-param";name="Pet": dog');
    expect(results[0]).toMatchObject({
      created: 1618884473,
      keyid: "test-key-rsa-pss",
      nonce: "b3k2pp5k7z-50gnwp.yemd",
    });
    // The PKCS#8 private key (id-RSASSA-PSS) verifies through its public half.
    const viaPrivate = await verify(
      message,
      "rsa-pss-sha512",
      RSA_PSS_PRIVATE,
      {
        label: "sig-b23",
      },
    );
    expect(viaPrivate[0].valid).toBe(true);
  });

  it("verifies the ECDSA response test case B.2.4 and request-bound responses (Section 2.4)", async () => {
    const response = signed(
      TEST_RESPONSE,
      `sig-b24=("@status" "content-type" \\
  "content-digest" "content-length");created=1618884473\\
  ;keyid="test-key-ecc-p256"`,
      `sig-b24=:wNmSUAhwb5LxtOtOpNa6W5xj067m5hFrj0XQ4fvpaCLx0NK\\
  ocgPquLgyahnzDnDAUy5eCdlYUEkLIj+32oiasw==:`,
    );
    expect(
      (await verify(response, "ecdsa-p256-sha256", P256_PUBLIC))[0].valid,
    ).toBe(true);
    const busy = dedent(`
    HTTP/1.1 503 Service Unavailable
    Date: Tue, 20 Apr 2021 02:07:56 GMT
    Content-Type: application/json
    Content-Length: 62
    Content-Digest: sha-512=:0Y6iCBzGg5rZtoXS95Ijz03mslf6KAMCloESHObfwn\\
      HJDbkkWWQz6PhhU9kxsTbARtY2PTBOzq24uJFpHsMuAg==:

    {"busy": true, "message": "Your call is very important to us"}`);
    const reqres = signed(
      busy,
      `reqres=("@status" "content-digest" "content-type" \\
  "@authority";req "@method";req "@path";req "content-digest";req)\\
  ;created=1618884479;keyid="test-key-ecc-p256"`,
      `reqres=:dMT/A/76ehrdBTD/2Xx8QuKV6FoyzEP/I9hdzKN8LQJLNgzU\\
  4W767HK05rx1i8meNQQgQPgQp8wq2ive3tV5Ag==:`,
    );
    const [result] = await verify(
      reqres,
      "ecdsa-p256-sha256",
      P256_PUBLIC,
      {},
      TEST_REQUEST,
    );
    expect(result.valid).toBe(true);
    expect(result.base).toContain('"@path";req: /foo');
    // Without the related request the req components cannot be derived.
    expect(
      (await verify(reqres, "ecdsa-p256-sha256", P256_PUBLIC))[0].error,
    ).toBe("missingRequest");
  });

  it("creates the deterministic HMAC and Ed25519 signatures exactly (B.2.5, B.2.6)", async () => {
    const hmac = await signHttpMessage(context(TEST_REQUEST), {
      label: "sig-b25",
      components: parseComponentLines("date\n@authority\ncontent-type"),
      created: 1618884473,
      expires: null,
      keyid: "test-shared-secret",
      nonce: "",
      tag: "",
      includeAlgorithm: false,
      algorithm: "hmac-sha256",
      key: SHARED_SECRET,
    });
    expect(hmac.signature).toBe(
      "sig-b25=:pxcQw6G3AjtMBQjwo8XzkZf/bws5LelbaMk5rGIGtE8=:",
    );
    expect(hmac.signatureInput).toBe(
      'sig-b25=("date" "@authority" "content-type");created=1618884473;keyid="test-shared-secret"',
    );
    const expected =
      unwrap(`sig-b26=:wqcAqbmYJ2ji2glfAMaRy4gruYYnx2nEFN2HN6jrnDnQCK1\\
  u02Gb04v9EDgwUPiu4A0w6vuQv5lIp5WPpBKRCw==:`);
    for (const key of [ED25519_PRIVATE, ED25519_JWK]) {
      const ed = await signHttpMessage(context(TEST_REQUEST), {
        label: "sig-b26",
        components: parseComponentLines(
          "date\n@method\n@path\n@authority\ncontent-type\ncontent-length",
        ),
        created: 1618884473,
        expires: null,
        keyid: "test-key-ed25519",
        nonce: "",
        tag: "",
        includeAlgorithm: false,
        algorithm: "ed25519",
        key,
      });
      expect(ed.signature).toBe(expected);
      const message = appendHeaders(TEST_REQUEST, [
        `Signature-Input: ${ed.signatureInput}`,
        `Signature: ${ed.signature}`,
      ]);
      expect((await verify(message, "ed25519", ED25519_PUBLIC))[0].valid).toBe(
        true,
      );
    }
    const message = appendHeaders(TEST_REQUEST, [
      `Signature-Input: ${hmac.signatureInput}`,
      `Signature: ${hmac.signature}`,
    ]);
    expect((await verify(message, "hmac-sha256", SHARED_SECRET))[0].valid).toBe(
      true,
    );
  });

  it("verifies multiple signatures with PKCS#1 RSA keys (Section 4.3)", async () => {
    const proxied = dedent(`
    POST /foo?param=Value&Pet=dog HTTP/1.1
    Host: origin.host.internal.example
    Date: Tue, 20 Apr 2021 02:07:56 GMT
    Content-Type: application/json
    Content-Length: 18
    Forwarded: for=192.0.2.123;host=example.com;proto=https
    Content-Digest: sha-512=:WZDPaVn/7XgHaAy8pmojAkGWoRx2UFChF41A2svX+T\\
      aPm+AbwAgBWnrIiYllu7BNNyealdVLvRwEmTHWXvJwew==:
    Signature-Input: sig1=("@method" "@authority" "@path" \\
        "content-digest" "content-type" "content-length")\\
        ;created=1618884475;keyid="test-key-ecc-p256", \\
      proxy_sig=("@method" "@authority" "@path" "content-digest" \\
        "content-type" "content-length" "forwarded")\\
        ;created=1618884480;keyid="test-key-rsa";alg="rsa-v1_5-sha256"\\
        ;expires=1618884540
    Signature: sig1=:X5spyd6CFnAG5QnDyHfqoSNICd+BUP4LYMz2Q0JXlb//4Ijpzp\\
        +kve2w4NIyqeAuM7jTDX+sNalzA8ESSaHD3A==:, \\
      proxy_sig=:S6ZzPXSdAMOPjN/6KXfXWNO/f7V6cHm7BXYUh3YD/fRad4BCaRZxP+\\
        JH+8XY1I6+8Cy+CM5g92iHgxtRPz+MjniOaYmdkDcnL9cCpXJleXsOckpURl49G\\
        wiyUpZ10KHgOEe11sx3G2gxI8S0jnxQB+Pu68U9vVcasqOWAEObtNKKZd8tSFu7\\
        LB5YAv0RAGhB8tmpv7sFnIm9y+7X5kXQfi8NMaZaA8i2ZHwpBdg7a6CMfwnnrtf\\
        lzvZdXAsD3LH2TwevU+/PBPv0B6NMNk93wUs/vfJvye+YuI87HU38lZHowtznbL\\
        Vdp770I6VHR6WfgS9ddzirrswsE1w5o0LV/g==:

    {"hello": "world"}`);
    const [proxy] = await verify(proxied, "rsa-v1_5-sha256", RSA_PUBLIC, {
      label: "proxy_sig",
    });
    expect(proxy).toMatchObject({
      valid: true,
      alg: "rsa-v1_5-sha256",
      expires: 1618884540,
    });
    // The proxy changed the authority, so the client's signature no longer holds.
    const [client] = await verify(proxied, "ecdsa-p256-sha256", P256_PUBLIC, {
      label: "sig1",
    });
    expect(client).toMatchObject({ valid: false, error: "invalid" });
    // alg in the signature must match the verifier's algorithm.
    const [mismatch] = await verify(proxied, "rsa-pss-sha512", RSA_PSS_PUBLIC, {
      label: "proxy_sig",
    });
    expect(mismatch.error).toBe("algorithmMismatch");
  });

  it("round-trips every algorithm with PEM, PKCS#1, SEC1 and generated keys", async () => {
    const keys: [SignatureAlgorithm, string, string][] = [
      ["rsa-v1_5-sha256", RSA_PRIVATE, RSA_PUBLIC],
      ["rsa-pss-sha512", RSA_PSS_PRIVATE, RSA_PSS_PUBLIC],
      ["ecdsa-p256-sha256", P256_PRIVATE, P256_PUBLIC],
    ];
    for (const algorithm of [
      "ed25519",
      "ecdsa-p256-sha256",
      "ecdsa-p384-sha384",
      "rsa-pss-sha512",
      "hmac-sha256",
    ] as const) {
      const pair = await generateSignatureKey(algorithm);
      keys.push([algorithm, pair.privateKey, pair.publicKey]);
    }
    for (const [algorithm, privateKey, publicKey] of keys) {
      const result = await signHttpMessage(context(TEST_REQUEST), {
        label: "roundtrip",
        components: parseComponentLines("@method\n@target-uri\ncontent-digest"),
        created: 1618884470,
        expires: 1618884500,
        keyid: "k",
        nonce: "n-1",
        tag: "app",
        includeAlgorithm: true,
        algorithm,
        key: privateKey,
      });
      expect(result.signatureInput).toBe(
        `roundtrip=("@method" "@target-uri" "content-digest");created=1618884470;expires=1618884500;keyid="k";alg="${algorithm}";nonce="n-1";tag="app"`,
      );
      const message = appendHeaders(TEST_REQUEST, [
        `Signature-Input: ${result.signatureInput}`,
        `Signature: ${result.signature}`,
      ]);
      const [ok] = await verify(message, algorithm, publicKey);
      expect([algorithm, ok.valid, ok.error]).toEqual([algorithm, true, null]);
      // Uncovered fields may change; covered ones (the query is part of
      // @target-uri) may not.
      const uncovered = message.replace("02:07:55", "03:00:00");
      expect((await verify(uncovered, algorithm, publicKey))[0].valid).toBe(
        true,
      );
      const tampered = message.replace("Pet=dog", "Pet=cat");
      expect((await verify(tampered, algorithm, publicKey))[0].error).toBe(
        "invalid",
      );
      const retargeted = message.replace("POST /foo", "POST /bar");
      expect((await verify(retargeted, algorithm, publicKey))[0].error).toBe(
        "invalid",
      );
    }
  });

  it("enforces application requirements during verification", async () => {
    const result = await signHttpMessage(context(TEST_REQUEST), {
      label: "app",
      components: parseComponentLines("@method\n@authority"),
      created: 1000,
      expires: 2000,
      keyid: "",
      nonce: "",
      tag: "",
      includeAlgorithm: false,
      algorithm: "hmac-sha256",
      key: SHARED_SECRET,
    });
    const message = appendHeaders(TEST_REQUEST, [
      `Signature-Input: ${result.signatureInput}`,
      `Signature: ${result.signature}`,
    ]);
    const check = async (extra: Parameters<typeof verify>[3]) =>
      (await verify(message, "hmac-sha256", SHARED_SECRET, extra))[0];
    expect(await check({ now: 1500 })).toMatchObject({ valid: true });
    expect((await check({ now: 2500 })).error).toBe("expired");
    expect((await check({ now: 900 })).error).toBe("future");
    expect((await check({ now: 1500, maxAge: 300 })).error).toBe("tooOld");
    expect(
      await check({
        now: 1500,
        required: parseComponentLines("content-digest"),
      }),
    ).toMatchObject({ error: "missingRequired", detail: '"content-digest"' });
    expect((await check({ now: 1500, key: "d3Jvbmc=" })).error).toBe("invalid");
    const half = appendHeaders(TEST_REQUEST, [
      `Signature-Input: ${result.signatureInput}`,
    ]);
    expect(
      (await verify(half, "hmac-sha256", SHARED_SECRET, { now: 1500 }))[0]
        .error,
    ).toBe("labelMismatch");
    await expect(
      verify(TEST_REQUEST, "hmac-sha256", SHARED_SECRET),
    ).rejects.toMatchObject({
      code: "noSignatures",
    });
    await expect(
      signHttpMessage(context(message), {
        label: "app",
        components: [],
        created: null,
        expires: null,
        keyid: "",
        nonce: "",
        tag: "",
        includeAlgorithm: false,
        algorithm: "hmac-sha256",
        key: SHARED_SECRET,
      }),
    ).rejects.toMatchObject({ code: "labelExists" });
    await expect(
      signHttpMessage(context(TEST_REQUEST), {
        label: "x",
        components: [],
        created: null,
        expires: null,
        keyid: "",
        nonce: "",
        tag: "",
        includeAlgorithm: false,
        algorithm: "ed25519",
        key: ED25519_PUBLIC,
      }),
    ).rejects.toMatchObject({ code: "privateKeyRequired" });
  });

  it.each([
    ['"@method";req', TEST_REQUEST, "reqOnRequest"],
    ["@status", TEST_REQUEST, "responseOnly"],
    ["@method", TEST_RESPONSE, "requestOnly"],
    ["@method\n@method", TEST_REQUEST, "duplicate"],
    // Parameter order does not make identifiers distinct.
    [
      'content-digest;sf;key="sha-512"\ncontent-digest;key="sha-512";sf',
      TEST_REQUEST,
      "duplicate",
    ],
    ["content-type;foo", TEST_REQUEST, "parameter"],
    ['@path;name="x"', TEST_REQUEST, "parameter"],
    ["content-type;bs;sf", TEST_REQUEST, "incompatible"],
    ["Content-Type", TEST_REQUEST, "uppercase"],
    ["x-missing", TEST_REQUEST, "missingField"],
    ["expires;tr", TEST_REQUEST, "trailers"],
    ['content-digest;key="sha-256"', TEST_REQUEST, "missingKey"],
    ["content-type;sf", TEST_REQUEST, "unknownType"],
    ['@query-param;name="missing"', TEST_REQUEST, "missingQueryParam"],
    ["@query-param", TEST_REQUEST, "missingName"],
    ["@unknown", TEST_REQUEST, "unknownDerived"],
    ["@signature-params", TEST_REQUEST, "signatureParams"],
  ])("rejects %s with %s", (components, message, code) => {
    expect(() =>
      createSignatureBase(
        context(message),
        parseComponentLines(components),
        [],
      ),
    ).toThrow(expect.objectContaining({ code }) as SignatureError);
  });

  it("rejects signature labels that repeat within or across fields (Section 4.1)", async () => {
    const hmac = await signHttpMessage(context(TEST_REQUEST), {
      label: "one",
      components: parseComponentLines("@method"),
      created: 1618884473,
      expires: null,
      keyid: "",
      nonce: "",
      tag: "",
      includeAlgorithm: false,
      algorithm: "hmac-sha256",
      key: SHARED_SECRET,
    });
    const other = await signHttpMessage(context(TEST_REQUEST), {
      label: "two",
      components: parseComponentLines("@path"),
      created: 1618884473,
      expires: null,
      keyid: "",
      nonce: "",
      tag: "",
      includeAlgorithm: false,
      algorithm: "hmac-sha256",
      key: SHARED_SECRET,
    });
    // Distinct labels in separate fields are allowed and both verify.
    const separate = appendHeaders(TEST_REQUEST, [
      `Signature-Input: ${hmac.signatureInput}`,
      `Signature-Input: ${other.signatureInput}`,
      `Signature: ${hmac.signature}`,
      `Signature: ${other.signature}`,
    ]);
    expect(
      (await verify(separate, "hmac-sha256", SHARED_SECRET)).map(
        (r) => r.valid,
      ),
    ).toEqual([true, true]);
    // The same label defined twice, across lines or within one line.
    const relabelled = other.signatureInput.replace("two=", "one=");
    for (const message of [
      appendHeaders(TEST_REQUEST, [
        `Signature-Input: ${hmac.signatureInput}`,
        `Signature-Input: ${relabelled}`,
        `Signature: ${hmac.signature}`,
      ]),
      appendHeaders(TEST_REQUEST, [
        `Signature-Input: ${hmac.signatureInput}`,
        `Signature: ${hmac.signature}, ${hmac.signature}`,
      ]),
    ]) {
      await expect(
        verify(message, "hmac-sha256", SHARED_SECRET),
      ).rejects.toMatchObject({ code: "duplicateLabel", detail: "one" });
      expect(() => listSignatureLabels(parseHttpMessage(message))).toThrow(
        expect.objectContaining({ code: "duplicateLabel" }) as SignatureError,
      );
    }
  });

  it("rejects a named query parameter that occurs more than once", () => {
    expect(() =>
      createSignatureBase(
        context("GET /?a=1&a=2 HTTP/1.1\nHost: example.com\n\n"),
        parseComponentLines('@query-param;name="a"'),
        [],
      ),
    ).toThrow(
      expect.objectContaining({
        code: "duplicateQueryParam",
      }) as SignatureError,
    );
  });

  it("inserts headers below the start line when blank lines precede it", () => {
    const pasted =
      "\r\n\r\nGET /a HTTP/1.1\r\nHost: example.com\r\n\r\nbody\n\nend";
    const expected = {
      ...parseHttpMessage(pasted),
      headers: [
        { name: "Host", value: "example.com" },
        { name: "X-A", value: "1" },
      ],
    };
    expect(expected.body).toBe("body\n\nend");
    expect(parseHttpMessage(withHeader(pasted, "X-A", "1"))).toEqual(expected);
    expect(parseHttpMessage(appendHeaders(pasted, ["X-A: 1"]))).toEqual(
      expected,
    );
  });

  it("parses messages, field-type declarations and component lines strictly", () => {
    expect(parseHttpMessage("HTTP/2 204\nVary: accept\n\n")).toEqual({
      kind: "response",
      status: 204,
      headers: [{ name: "Vary", value: "accept" }],
      body: "",
    });
    expect(() => parseHttpMessage("not a start line")).toThrow(
      expect.objectContaining({
        code: "message",
        detail: "1",
      }) as SignatureError,
    );
    expect(() => parseHttpMessage("GET / HTTP/1.1\nbad header line")).toThrow(
      expect.objectContaining({
        code: "message",
        detail: "2",
      }) as SignatureError,
    );
    expect(() => parseFieldTypes("x-a: map")).toThrow(
      expect.objectContaining({ code: "fieldTypes" }) as SignatureError,
    );
    expect(() => parseComponentLines("ok\n(bad")).toThrow(
      expect.objectContaining({
        code: "component",
        detail: "2",
      }) as SignatureError,
    );
    expect(withHeader(TEST_REQUEST, "content-type", "text/plain")).toContain(
      "Content-Length: 18\ncontent-type: text/plain\n\n{",
    );
  });
});

describe("RFC 9530 Content-Digest", () => {
  it("computes and checks digests against the RFC 9421 test messages", async () => {
    expect(await computeContentDigest('{"hello": "world"}', ["sha-512"])).toBe(
      unwrap(`sha-512=:WZDPaVn/7XgHaAy8pmojAkGWoRx2UFChF41A2svX+T\\
  aPm+AbwAgBWnrIiYllu7BNNyealdVLvRwEmTHWXvJwew==:`),
    );
    expect(await checkContentDigest(parseHttpMessage(TEST_RESPONSE))).toEqual([
      { algorithm: "sha-512", status: "match" },
    ]);
    const both = withHeader(
      TEST_REQUEST,
      "Content-Digest",
      await computeContentDigest('{"hello": "world"}', ["sha-256", "sha-512"]),
    );
    expect(
      await checkContentDigest(
        parseHttpMessage(both.replace('"world"', '"World"')),
      ),
    ).toEqual([
      { algorithm: "sha-256", status: "mismatch" },
      { algorithm: "sha-512", status: "mismatch" },
    ]);
    const legacy = withHeader(
      TEST_REQUEST,
      "Content-Digest",
      "md5=:AAAA:, sha-512=?1, x=:AA==:",
    );
    expect(await checkContentDigest(parseHttpMessage(legacy))).toEqual([
      { algorithm: "md5", status: "deprecated" },
      { algorithm: "sha-512", status: "malformed" },
      { algorithm: "x", status: "unknown" },
    ]);
    await expect(
      checkContentDigest(parseHttpMessage("GET / HTTP/1.1\nHost: a\n\n")),
    ).rejects.toMatchObject({ code: "noDigest" });
  });
});
