import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { io } from "next/cache";

// Admin session = an httpOnly cookie holding "<expiresAt>.<signature>".
// The signature is an HMAC of expiresAt, keyed by a hash of ADMIN_PASSWORD:
// readable, but impossible to forge without the password. Changing the
// password invalidates every existing session.

const COOKIE = "admin_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function password() {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) throw new Error("Missing ADMIN_PASSWORD in .env.local");
  return pw;
}

function sign(value) {
  const key = createHash("sha256").update(`pickup-admin:${password()}`).digest();
  return createHmac("sha256", key).update(value).digest("base64url");
}

// Constant-time comparison: a normal === can leak, through response timing,
// how many characters were correct.
function safeEqual(a, b) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** @param {unknown} input */
export function checkPassword(input) {
  return typeof input === "string" && safeEqual(input, password());
}

export async function createAdminSession() {
  const expiresAt = String(Date.now() + MAX_AGE_SECONDS * 1000);
  (await cookies()).set(COOKIE, `${expiresAt}.${sign(expiresAt)}`, {
    httpOnly: true, // page JavaScript can't read it
    secure: process.env.NODE_ENV === "production", // HTTPS only (relaxed on localhost)
    sameSite: "lax", // not sent on cross-site POSTs
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroyAdminSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [expiresAt, signature] = value.split(".");
  if (!expiresAt || !signature) return false;
  if (!safeEqual(signature, sign(expiresAt))) return false;
  // Cache Components: reading the clock must be marked as request-time work.
  await io();
  return Number(expiresAt) > Date.now();
}

/** Call at the top of EVERY admin server action: they are public POST endpoints. */
export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Unauthorized");
}
