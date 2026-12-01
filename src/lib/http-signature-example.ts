/** RFC 9421 Appendix B material for the studio's example. These are the
 * RFC's published test keys; the RFC says they MUST NOT be used for any
 * purpose other than testing. */

export const RFC_EXAMPLE_REQUEST = [
  "POST /foo?param=Value&Pet=dog HTTP/1.1",
  "Host: example.com",
  "Date: Tue, 20 Apr 2021 02:07:55 GMT",
  "Content-Type: application/json",
  "Content-Digest: sha-512=:WZDPaVn/7XgHaAy8pmojAkGWoRx2UFChF41A2svX+TaPm+AbwAgBWnrIiYllu7BNNyealdVLvRwEmTHWXvJwew==:",
  "Content-Length: 18",
  'Signature-Input: sig-b26=("date" "@method" "@path" "@authority" "content-type" "content-length");created=1618884473;keyid="test-key-ed25519"',
  "Signature: sig-b26=:wqcAqbmYJ2ji2glfAMaRy4gruYYnx2nEFN2HN6jrnDnQCK1u02Gb04v9EDgwUPiu4A0w6vuQv5lIp5WPpBKRCw==:",
  "",
  '{"hello": "world"}',
].join("\n");

/** Shortly after the example's created timestamp (1618884473). */
export const RFC_EXAMPLE_TIME = 1618884480;

export const RFC_ED25519_PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----
MC4CAQAwBQYDK2VwBCIEIJ+DYvh6SEqVTm50DFtMDoQikTmiCqirVv9mWG9qfSnF
-----END PRIVATE KEY-----`;

export const RFC_ED25519_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAJrQLj5P/89iXES9+vFgrIy29clF9CC/oPPsw3c5D0bs=
-----END PUBLIC KEY-----`;
