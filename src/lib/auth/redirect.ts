const DEFAULT_REDIRECT = "/dashboard";

/**
 * Validates that a callback/redirect URL is a safe relative internal path,
 * preventing open-redirect vulnerabilities (e.g. `https://evil.example`,
 * `//evil.example`, `/\evil.example`, or `javascript:` URLs).
 */
export function getSafeCallbackUrl(
  rawUrl: string | null | undefined,
  fallback: string = DEFAULT_REDIRECT,
): string {
  if (!rawUrl || typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (/[\r\n\t]/.test(trimmed)) return fallback;

  try {
    const parsed = new URL(trimmed, "http://explainit.local");
    if (parsed.origin !== "http://explainit.local") return fallback;
    const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    // Prevent looping back into auth pages after successful authentication
    if (
      parsed.pathname === "/login" ||
      parsed.pathname === "/signup" ||
      parsed.pathname === "/forgot-password" ||
      parsed.pathname === "/reset-password"
    ) {
      return fallback;
    }
    return normalized;
  } catch {
    return fallback;
  }
}
