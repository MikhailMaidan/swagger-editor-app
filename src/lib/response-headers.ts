/** One line per header; a value with line breaks (several Set-Cookie
 * headers) becomes one line per entry, as the server sent them. */
export function formatResponseHeaders(headers: Record<string, string>) {
  return Object.entries(headers)
    .sort(([left], [right]) => left.localeCompare(right))
    .flatMap(([header, value]) =>
      value.split("\n").map((line) => `${header}: ${line}`),
    )
    .join("\n");
}
