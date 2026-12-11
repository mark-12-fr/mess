const DEVELOPMENT_SECRET = "development-only-change-me";

/**
 * Shared signing secret for session JWTs and WebSocket tokens.
 * Production builds must provide NEXTAUTH_SECRET instead of silently
 * falling back to the development value.
 */
export function authSecret(): Uint8Array {
  const configured = process.env.NEXTAUTH_SECRET;
  if (configured && configured.length > 0) {
    return new TextEncoder().encode(configured);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXTAUTH_SECRET must be set in production");
  }
  return new TextEncoder().encode(DEVELOPMENT_SECRET);
}
