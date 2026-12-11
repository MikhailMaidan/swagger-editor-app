const IPV4_PATTERN = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

/** The eight 16-bit groups of an IPv6 address, or null when it is not one. */
function readIpv6Groups(address: string) {
  let canonical: string;

  try {
    // The URL parser validates the address and writes it in one fixed form.
    canonical = new URL(`http://[${address.split("%")[0]}]/`).hostname;
  } catch {
    return null;
  }

  const [head, tail] = canonical
    .slice(1, -1)
    .split("::")
    .map((part) =>
      part ? part.split(":").map((group) => Number.parseInt(group, 16)) : [],
    );

  return tail
    ? [...head, ...Array(8 - head.length - tail.length).fill(0), ...tail]
    : head;
}

function isPrivateIpv6(groups: number[]): boolean {
  const [first, second, third] = groups;
  const embedsIpv4 = (high: number, low: number) =>
    isPrivateIpv4([high >> 8, high & 255, low >> 8, low & 255]);

  // IPv4-compatible (::a.b.c.d, which covers :: and ::1) and IPv4-mapped.
  if (
    groups.slice(0, 5).every((group) => group === 0) &&
    (groups[5] === 0 || groups[5] === 0xffff)
  ) {
    return embedsIpv4(groups[6], groups[7]);
  }

  // IPv4-translated (::ffff:0:a.b.c.d), which SIIT translators hand to IPv4.
  if (
    groups.slice(0, 4).every((group) => group === 0) &&
    groups[4] === 0xffff &&
    groups[5] === 0
  ) {
    return embedsIpv4(groups[6], groups[7]);
  }

  // NAT64 gateways and 6to4 relays forward to the IPv4 address inside.
  if (first === 0x64 && second === 0xff9b) {
    return third === 1 || embedsIpv4(groups[6], groups[7]);
  }

  if (first === 0x2002) {
    return embedsIpv4(second, third);
  }

  return (
    (first & 0xfe00) === 0xfc00 || // Unique local
    (first & 0xff80) === 0xfe80 || // Link-local and site-local
    (first & 0xff00) === 0xff00 // Multicast
  );
}

function isPrivateIpv4([first, second, third, fourth]: number[]) {
  return (
    first === 127 ||
    first === 10 ||
    first === 0 ||
    first >= 224 || // Multicast, reserved and broadcast
    (first === 100 && second >= 64 && second <= 127) ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168) ||
    // Protocol assignments, including Oracle Cloud's metadata service.
    (first === 192 && second === 0 && third === 0) ||
    (first === 198 && (second === 18 || second === 19)) ||
    // Azure's host agent has a public-looking address.
    (first === 168 && second === 63 && third === 129 && fourth === 16)
  );
}

export function isPrivateOrLocalHostname(hostname: string) {
  // A fully qualified name such as `localhost.` resolves like `localhost`.
  const normalizedHostname = hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.+$/, "");

  if (
    normalizedHostname === "localhost" ||
    normalizedHostname.endsWith(".localhost")
  ) {
    return true;
  }

  // Only IPv6 addresses contain a colon.
  if (normalizedHostname.includes(":")) {
    const groups = readIpv6Groups(normalizedHostname);

    return groups !== null && isPrivateIpv6(groups);
  }

  const octets = normalizedHostname.match(IPV4_PATTERN)?.slice(1).map(Number);

  return (
    octets !== undefined &&
    octets.every((octet) => octet <= 255) &&
    isPrivateIpv4(octets)
  );
}

export function isPublicHttpServerUrl(serverUrl: string) {
  try {
    const parsedUrl = new URL(serverUrl);

    return (
      (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") &&
      !isPrivateOrLocalHostname(parsedUrl.hostname)
    );
  } catch {
    return false;
  }
}
