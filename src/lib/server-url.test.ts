import { describe, expect, it } from "vitest";
import { isPrivateOrLocalHostname, isPublicHttpServerUrl } from "./server-url";

describe("server URL validation", () => {
  it("accepts public HTTP and HTTPS server URLs", () => {
    expect(isPublicHttpServerUrl("https://staging.example.com/v2")).toBe(true);
    expect(isPublicHttpServerUrl("http://api.example.org")).toBe(true);
  });

  it("rejects unsupported, relative, local, and private server URLs", () => {
    for (const serverUrl of [
      "/api",
      "ftp://example.com",
      "http://localhost:8080",
      "http://127.0.0.1",
      "http://10.0.0.5",
      "http://172.16.0.1",
      "http://192.168.1.1",
      "http://[::1]",
      "http://[::ffff:127.0.0.1]",
      "http://[fd00::1]",
      "http://100.64.0.1",
      "http://localhost.:8080",
      "http://api.localhost./v1",
    ]) {
      expect(isPublicHttpServerUrl(serverUrl)).toBe(false);
    }
  });

  it("recognizes internal addresses in every form DNS can return", () => {
    for (const address of [
      "::",
      "0:0:0:0:0:0:0:1",
      "::127.0.0.1",
      "::ffff:a9fe:a9fe",
      "::ffff:0:7f00:1",
      "::ffff:0:10.0.0.1",
      "64:ff9b::169.254.169.254",
      "64:ff9b:1::1",
      "2002:7f00:1::",
      "fc00::1",
      "fdff::1",
      "fe80::1%eth0",
      "fec0::1",
      "ff02::1",
      "192.0.0.192",
      "168.63.129.16",
      "198.19.0.1",
      "224.0.0.1",
      "255.255.255.255",
    ]) {
      expect(isPrivateOrLocalHostname(address), address).toBe(true);
    }

    // Public addresses next to those ranges, or wrapped the same way.
    for (const address of [
      "93.184.216.34",
      "168.63.129.17",
      "192.0.1.1",
      "198.20.0.1",
      "223.255.255.255",
      "2606:4700:4700::1111",
      "2001:db8:1:2:3:4:5:6",
      "::ffff:93.184.216.34",
      "::ffff:0:93.184.216.34",
      "64:ff9b::93.184.216.34",
      "2002:5db8:d822::1",
    ]) {
      expect(isPrivateOrLocalHostname(address), address).toBe(false);
    }
  });

  it("does not mistake public domain names for private IPv6 addresses", () => {
    expect(isPrivateOrLocalHostname("fca.example.com")).toBe(false);
    expect(isPrivateOrLocalHostname("fdnews.example.com")).toBe(false);
    expect(isPublicHttpServerUrl("https://fca.example.com")).toBe(true);
  });
});
