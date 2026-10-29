/** Only ever send someone to a path on this site. */
export function safeNext(value: string | null | undefined, fallback = "/") {
  // Browsers drop tabs and newlines and treat "\\" as "/", so none of those may appear anywhere.
  return value && /^\/(?!\/)[^\\\u0000-\u001f\u007f]*$/.test(value) ? value : fallback
}
