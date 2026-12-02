import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HttpSignaturePanel } from "./http-signature-panel";
import { setAppLanguage } from "./i18n-provider";
import { writeTextToClipboard } from "@/lib/clipboard";
import { signatureTranslations } from "@/lib/signature-translations";

vi.mock("@/lib/clipboard", () => ({ writeTextToClipboard: vi.fn() }));

const en = signatureTranslations.en;
const button = (name: string) => screen.getByRole("button", { name });
const field = (label: string) =>
  screen.getByLabelText(label) as HTMLInputElement | HTMLTextAreaElement;
const change = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } });
const results = async () =>
  Array.from(
    (await screen.findByRole("list", { name: en["sig.results"] })).children,
  ).map((item) => item.textContent ?? "");

async function setup() {
  render(<HttpSignaturePanel />);
  fireEvent.click(screen.getByText(en["sig.title"]));
  await screen.findByRole("button", { name: en["sig.example"] });
}

beforeEach(() => {
  vi.mocked(writeTextToClipboard).mockReset().mockResolvedValue(true);
});

describe("HttpSignaturePanel", () => {
  it("verifies the RFC 9421 Ed25519 example without requests or storage writes", async () => {
    const network = vi.spyOn(globalThis, "fetch");
    const storage = vi.spyOn(Storage.prototype, "setItem");
    await setup();
    fireEvent.click(button(en["sig.example"]));
    expect(screen.getByRole("status")).toHaveTextContent(
      en["sig.exampleLoaded"],
    );
    fireEvent.click(button(en["sig.verify"]));
    const [result] = await results();
    expect(result).toContain("sig-b26: valid signature.");
    expect(result).toContain("created=1618884473; keyid=test-key-ed25519");
    expect(result).toContain('"@signature-params": ("date" "@method"');
    expect(network).not.toHaveBeenCalled();
    expect(storage).not.toHaveBeenCalled();
  });

  it("signs, adds the signature, verifies both and detects tampering", async () => {
    await setup();
    fireEvent.click(button(en["sig.example"]));
    fireEvent.click(button(en["sig.sign"]));
    const base = await screen.findByLabelText(en["sig.base"]);
    expect(base.textContent).toBe(
      [
        '"@method": POST',
        '"@authority": example.com',
        '"@path": /foo',
        '"content-digest": sha-512=:WZDPaVn/7XgHaAy8pmojAkGWoRx2UFChF41A2svX+TaPm+AbwAgBWnrIiYllu7BNNyealdVLvRwEmTHWXvJwew==:',
        '"content-type": application/json',
        '"@signature-params": ("@method" "@authority" "@path" "content-digest" "content-type");created=1618884480;expires=1618884780;keyid="test-key-ed25519"',
      ].join("\n"),
    );
    fireEvent.click(button(en["sig.copyHeaders"]));
    await screen.findByText(en["sig.copied"]);
    expect(vi.mocked(writeTextToClipboard).mock.calls[0][0]).toMatch(
      /^Signature-Input: sig1=\(.*\nSignature: sig1=:[A-Za-z0-9+/]+=*:$/,
    );
    fireEvent.click(button(en["sig.addSignature"]));
    expect(field(en["sig.message"]).value).toContain("Signature: sig1=:");
    const labels = within(
      screen.getByLabelText(en["sig.labelChoice"]),
    ).getAllByRole("option");
    expect(labels.map((option) => option.textContent)).toEqual([
      en["sig.allLabels"],
      "sig-b26",
      "sig1",
    ]);
    fireEvent.click(button(en["sig.verify"]));
    expect(await results()).toEqual([
      expect.stringContaining("sig-b26: valid signature."),
      expect.stringContaining("sig1: valid signature."),
    ]);
    change(
      en["sig.message"],
      field(en["sig.message"]).value.replace("POST /foo", "POST /admin"),
    );
    fireEvent.click(button(en["sig.verify"]));
    expect(await results()).toEqual([
      expect.stringContaining(`sig-b26: ${en["sig.error.invalid"]}`),
      expect.stringContaining(`sig1: ${en["sig.error.invalid"]}`),
    ]);
    change(en["sig.required"], "content-length");
    fireEvent.click(button(en["sig.verify"]));
    expect((await results())[1]).toContain(
      `${en["sig.error.missingRequired"]} "content-length"`,
    );
  });

  it("adds and checks Content-Digest values", async () => {
    await setup();
    fireEvent.click(button(en["sig.checkDigest"]));
    expect(
      await screen.findByText("sha-512: matches the content."),
    ).toBeVisible();
    change(
      en["sig.message"],
      field(en["sig.message"]).value.replace('"world"', '"there"'),
    );
    fireEvent.click(button(en["sig.checkDigest"]));
    expect(
      await screen.findByText("sha-512: does not match the content."),
    ).toBeVisible();
    fireEvent.click(button("Add Content-Digest (sha-256)"));
    await screen.findByText(en["sig.digestAdded"]);
    expect(field(en["sig.message"]).value).toContain(
      "Content-Digest: sha-256=:",
    );
    expect(field(en["sig.message"]).value).not.toContain("sha-512=");
    fireEvent.click(button(en["sig.checkDigest"]));
    expect(
      await screen.findByText("sha-256: matches the content."),
    ).toBeVisible();
  });

  it("generates HMAC keys and reports component and input errors", async () => {
    await setup();
    change(en["sig.algorithm"], "hmac-sha256");
    fireEvent.click(button(en["sig.generateKey"]));
    await screen.findByText(en["sig.keyGenerated"]);
    expect(field(en["sig.signKey"]).value).toMatch(/^[A-Za-z0-9+/]{86}==$/);
    expect(field(en["sig.verifyKey"]).value).toBe(
      field(en["sig.signKey"]).value,
    );
    expect(field(en["sig.verifyAlgorithm"]).value).toBe("hmac-sha256");
    change(en["sig.components"], "@method\n@status");
    fireEvent.click(button(en["sig.sign"]));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      `${en["sig.error.responseOnly"]} @status`,
    );
    change(en["sig.components"], "@method");
    change(en["sig.expiresIn"], "soon");
    fireEvent.click(button(en["sig.sign"]));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      en["sig.error.number"],
    );
    change(en["sig.expiresIn"], "");
    fireEvent.click(button(en["sig.sign"]));
    await screen.findByLabelText(en["sig.headers"]);
    fireEvent.click(button(en["sig.addSignature"]));
    fireEvent.click(button(en["sig.verify"]));
    expect(await results()).toEqual([
      expect.stringContaining("sig1: valid signature."),
    ]);
  });

  it("verifies all signatures once the chosen label leaves the message", async () => {
    await setup();
    fireEvent.click(button(en["sig.example"]));
    change(en["sig.labelChoice"], "sig-b26");
    // Re-label the signature: the old choice no longer exists, so the
    // selector falls back to "All signatures" and verification must too.
    change(
      en["sig.message"],
      field(en["sig.message"]).value.replaceAll("sig-b26=", "renamed="),
    );
    expect(field(en["sig.labelChoice"]).value).toBe("");
    fireEvent.click(button(en["sig.verify"]));
    expect(await results()).toEqual([
      expect.stringContaining("renamed: valid signature."),
    ]);
  });

  it("ignores the hidden related request once the target is a request again", async () => {
    await setup();
    fireEvent.click(button(en["sig.example"]));
    const example = field(en["sig.message"]).value;
    change(en["sig.message"], "HTTP/1.1 200 OK\n\nok");
    // A half-typed request: its second line is not a valid header yet.
    change(en["sig.request"], "GET /x HTTP/1.1\nHost");
    change(en["sig.message"], example);
    expect(screen.queryByLabelText(en["sig.request"])).not.toBeInTheDocument();
    fireEvent.click(button(en["sig.verify"]));
    expect(await results()).toEqual([
      expect.stringContaining("sig-b26: valid signature."),
    ]);
    fireEvent.click(button(en["sig.sign"]));
    expect(await screen.findByLabelText(en["sig.headers"])).toBeVisible();
  });

  it("asks for the related request when the target is a response", async () => {
    await setup();
    fireEvent.click(button(en["sig.example"]));
    expect(screen.queryByLabelText(en["sig.request"])).not.toBeInTheDocument();
    change(
      en["sig.message"],
      "HTTP/1.1 200 OK\nContent-Type: text/plain\n\nok",
    );
    expect(field(en["sig.request"])).toBeVisible();
    change(en["sig.components"], '@status\n"@method";req');
    fireEvent.click(button(en["sig.sign"]));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      `${en["sig.error.missingRequest"]} "@method";req`,
    );
    change(en["sig.request"], "GET /x HTTP/1.1\nHost: example.com\n\n");
    fireEvent.click(button(en["sig.sign"]));
    expect(
      (await screen.findByLabelText(en["sig.base"])).textContent,
    ).toContain('"@status": 200\n"@method";req: GET');
  });

  it("switches language", async () => {
    await setup();
    act(() => setAppLanguage("ru"));
    expect(
      screen.getByText(signatureTranslations.ru["sig.title"]),
    ).toBeVisible();
    expect(button(signatureTranslations.ru["sig.verify"])).toBeVisible();
    act(() => setAppLanguage("en"));
  });
});
