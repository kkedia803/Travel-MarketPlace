/** Only ever send someone to a path on this site. */
export function safeNext(value: string | null | undefined, fallback = "/") {
  return value && /^\/(?![/\\])/.test(value) ? value : fallback
}
