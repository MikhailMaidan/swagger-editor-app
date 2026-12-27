const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

/** Count Unicode code points without allocating an array of characters. */
export function countCodePoints(value: string) {
  let count = 0;
  let index = 0;
  while (index < value.length) {
    index += value.codePointAt(index)! > 0xffff ? 2 : 1;
    count++;
  }
  return count;
}

export function getByteSize(value: string) {
  return textEncoder.encode(value).length;
}

export function encodeUtf8(value: string) {
  return textEncoder.encode(value);
}

export function decodeUtf8(bytes: Uint8Array) {
  return textDecoder.decode(bytes);
}
