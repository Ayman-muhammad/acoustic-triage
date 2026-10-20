/*
 * Read the CSRF token from its cookie.
 *
 * The backend sets `csrf_token` as a NON-HttpOnly cookie specifically so
 * that the dashboard can read it and echo it back in the X-CSRF-Token
 * header on state-changing requests. That is the double-submit pattern.
 *
 * This helper is only valid in a browser. On the server, the caller must
 * pass the CSRF value explicitly to the API call.
 */
export function readCsrfToken(): string | undefined {
    if (typeof document === "undefined") return undefined;
    const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
    return match ? decodeURIComponent(match[1]!) : undefined;
  }