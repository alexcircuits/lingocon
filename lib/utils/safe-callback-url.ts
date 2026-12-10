/**
 * Where to send the user after signing in. Only same-site paths are accepted ("/learn",
 * "/mobile/authorize?…"); absolute and protocol-relative URLs fall back to the default, so the
 * login page cannot be used as an open redirect.
 */
export function toSafeCallbackUrl(value: string | undefined | null, fallback = "/dashboard"): string {
  if (!value || typeof value !== "string") return fallback
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback
  if (/[\u0000-\u001f]/.test(value)) return fallback
  return value
}
