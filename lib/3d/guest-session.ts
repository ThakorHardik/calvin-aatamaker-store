/**
 * CALVIN AATAMAKER — Cryptographic Guest Session & Secure Cookie Management
 *
 * Implements hardened guest authorization:
 * 1. 256-bit cryptographically secure random token (CSPRNG via crypto.randomBytes / crypto.getRandomValues).
 * 2. Secure HTTP-only, SameSite=Lax, Secure cookie ('calvin_guest_token') to prevent XSS exfiltration.
 * 3. Transparent backward compatibility & migration for existing localStorage guest sessions.
 * 4. Eliminates the need to transmit bearer credentials in public URL query parameters.
 */

import crypto from "node:crypto";

export const GUEST_COOKIE_NAME = "calvin_guest_token";
export const GUEST_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year persistence across browser restarts

/**
 * Generates a 256-bit cryptographically secure random token.
 * Prefix: gst-
 * Total entropy: 32 bytes (256 bits) hex-encoded (64 hex characters)
 * Example: gst-e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
 */
export function generateSecureGuestToken(): string {
  const randomBytes = crypto.randomBytes(32).toString("hex");
  return `gst-${randomBytes}`;
}

/**
 * Validates whether a token adheres to the secure guest token format:
 * - Must start with 'gst-'
 * - Must be at least 16 alphanumeric / hex characters (supports both legacy UUIDs and 256-bit hex)
 * - Must contain only safe URL characters [a-zA-Z0-9_-]
 */
export function isValidGuestToken(token: unknown): token is string {
  if (typeof token !== "string") return false;
  const trimmed = token.trim();
  if (!trimmed.startsWith("gst-")) return false;
  if (trimmed.length < 16 || trimmed.length > 128) return false;
  return /^gst-[a-zA-Z0-9_-]+$/.test(trimmed);
}

/**
 * Parses the guest token cookie from a standard Cookie header string.
 */
export function parseGuestTokenFromCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(";");
  for (const cookie of cookies) {
    const [name, ...valParts] = cookie.trim().split("=");
    if (name === GUEST_COOKIE_NAME) {
      const val = decodeURIComponent(valParts.join("="));
      if (isValidGuestToken(val)) {
        return val;
      }
    }
  }
  return null;
}

/**
 * Generates the Set-Cookie header string for the secure HTTP-only guest token.
 */
export function buildGuestTokenSetCookie(token: string, isProduction = process.env.NODE_ENV === "production"): string {
  const secureFlag = isProduction ? "; Secure" : "";
  return `${GUEST_COOKIE_NAME}=${encodeURIComponent(
    token
  )}; Path=/; Max-Age=${GUEST_COOKIE_MAX_AGE}; HttpOnly; SameSite=Lax${secureFlag}`;
}
