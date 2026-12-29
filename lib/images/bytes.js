// For reading numbers of more than one byte. Reading past the end throws.
export function viewOf(bytes) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

export function toBytes(text) {
  return Uint8Array.from(text, (character) => character.charCodeAt(0));
}

export function hasTextAt(bytes, position, text) {
  return toBytes(text).every((byte, index) => bytes[position + index] === byte);
}
