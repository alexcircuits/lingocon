/**
 * Sign-in for the native mobile app (OAuth 2.0 authorization-code flow with PKCE, RFC 7636).
 *
 * 1. The app opens `/mobile/authorize?code_challenge=…&state=…&redirect_uri=lingocon://auth/callback`
 *    in a Custom Tab. The user signs in there with any provider the website offers (GitHub, Google,
 *    email) and confirms access.
 * 2. The site redirects to the app's redirect URI with a short-lived authorization code.
 * 3. The app exchanges the code plus its secret `code_verifier` at `POST /api/mobile/token` for a
 *    bearer token (an ExtensionToken of kind "mobile", so it is listed and revocable in
 *    Settings → Extension). Each code can be exchanged once.
 *
 * The authorization code is stateless: an HMAC-signed payload (user id, code challenge, expiry).
 * Only the app that started the flow knows the verifier, so a code intercepted by another app
 * that registered the same URI scheme is useless to it.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto"
import { issueExtensionToken } from "@/lib/services/extension-token"
import { ValidationError } from "@/lib/errors"

/** The only redirect target accepted: the app's registered deep link. */
export const MOBILE_REDIRECT_URI = "lingocon://auth/callback"

const CODE_TTL_MS = 2 * 60 * 1000
const CODE_VERSION = "v1"

// RFC 7636 §4.1/§4.2: verifier is 43–128 unreserved chars; an S256 challenge is 43 base64url chars.
const VERIFIER_PATTERN = /^[A-Za-z0-9\-._~]{43,128}$/
const CHALLENGE_PATTERN = /^[A-Za-z0-9_-]{43}$/
const STATE_PATTERN = /^[A-Za-z0-9\-._~]{1,200}$/

interface CodePayload {
  uid: string
  cc: string
  exp: number
  n: string
}

function secret(): string {
  const value = process.env.AUTH_SECRET
  if (!value) throw new Error("AUTH_SECRET is not configured")
  return value
}

function sign(data: string): string {
  return createHmac("sha256", `mobile-auth:${secret()}`).update(data).digest("base64url")
}

export function isValidCodeChallenge(value: unknown): value is string {
  return typeof value === "string" && CHALLENGE_PATTERN.test(value)
}

export function isValidState(value: unknown): value is string {
  return typeof value === "string" && STATE_PATTERN.test(value)
}

export function s256(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url")
}

/** Builds the app redirect, e.g. lingocon://auth/callback?code=…&state=… */
export function buildRedirect(params: Record<string, string>): string {
  const query = new URLSearchParams(params).toString()
  return `${MOBILE_REDIRECT_URI}?${query}`
}

/** Issues a short-lived authorization code bound to the user and the app's code challenge. */
export function createAuthorizationCode(userId: string, codeChallenge: string, now = Date.now()): string {
  if (!isValidCodeChallenge(codeChallenge)) throw new ValidationError("Invalid code_challenge")
  const payload: CodePayload = {
    uid: userId,
    cc: codeChallenge,
    exp: now + CODE_TTL_MS,
    n: randomBytes(8).toString("base64url"),
  }
  const body = `${CODE_VERSION}.${Buffer.from(JSON.stringify(payload)).toString("base64url")}`
  return `${body}.${sign(body)}`
}

/** Verifies a code and its PKCE verifier. Returns the user id, or null when anything is off. */
export function verifyAuthorizationCode(code: string, codeVerifier: string, now = Date.now()): string | null {
  return readAuthorizationCode(code, codeVerifier, now)?.userId ?? null
}

/** Like verifyAuthorizationCode, but also returns the code's nonce (used to make it single-use). */
export function readAuthorizationCode(
  code: string,
  codeVerifier: string,
  now = Date.now()
): { userId: string; nonce: string } | null {
  if (typeof code !== "string" || typeof codeVerifier !== "string") return null
  if (!VERIFIER_PATTERN.test(codeVerifier)) return null

  const parts = code.split(".")
  if (parts.length !== 3 || parts[0] !== CODE_VERSION) return null
  const body = `${parts[0]}.${parts[1]}`

  const expected = Buffer.from(sign(body))
  const given = Buffer.from(parts[2])
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null

  let payload: CodePayload
  try {
    payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"))
  } catch {
    return null
  }
  if (typeof payload?.uid !== "string" || typeof payload.cc !== "string" || typeof payload.n !== "string") return null
  if (typeof payload.exp !== "number" || payload.exp < now) return null

  const challenge = Buffer.from(s256(codeVerifier))
  const stored = Buffer.from(payload.cc)
  if (challenge.length !== stored.length || !timingSafeEqual(challenge, stored)) return null

  return { userId: payload.uid, nonce: payload.n }
}

/** Exchanges a verified code for a bearer token named after the device. */
export async function exchangeAuthorizationCode(
  code: string,
  codeVerifier: string,
  deviceName?: string
): Promise<{ token: string; expiresAt: Date; userId: string } | null> {
  const verified = readAuthorizationCode(code, codeVerifier)
  if (!verified) return null
  const { userId, nonce } = verified
  const name = `Android app${deviceName ? ` · ${deviceName.slice(0, 60)}` : ""}`
  try {
    // codeNonce is unique, so a second exchange of the same code fails here (RFC 6749 §4.1.2:
    // authorization codes are single-use).
    const { rawToken, expiresAt } = await issueExtensionToken(userId, name, { kind: "mobile", codeNonce: nonce })
    return { token: rawToken, expiresAt, userId }
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002") return null
    throw error
  }
}

/** Revokes just the presented token (sign-out on one device leaves the others signed in). */
export async function revokeRawToken(raw: string): Promise<boolean> {
  const { prisma } = await import("@/lib/prisma")
  const { count } = await prisma.extensionToken.updateMany({
    where: { tokenHash: createHash("sha256").update(raw).digest("hex"), revokedAt: null },
    data: { revokedAt: new Date() },
  })
  return count > 0
}
