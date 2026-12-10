import { describe, it, expect, beforeAll } from "vitest"
import {
  buildRedirect,
  createAuthorizationCode,
  isValidCodeChallenge,
  s256,
  verifyAuthorizationCode,
} from "@/lib/services/mobile-auth"
import { toSafeCallbackUrl } from "@/lib/utils/safe-callback-url"

const verifier = "a".repeat(20) + "-._~" + "Z9".repeat(10) // 44 chars, RFC 7636 alphabet
const challenge = s256(verifier)

describe("mobile auth codes", () => {
  beforeAll(() => {
    process.env.AUTH_SECRET = "test-secret-for-mobile-auth"
  })

  it("accepts an S256 challenge", () => {
    expect(isValidCodeChallenge(challenge)).toBe(true)
    expect(isValidCodeChallenge("short")).toBe(false)
  })

  it("round-trips a code with the matching verifier", () => {
    const code = createAuthorizationCode("user_1", challenge)
    expect(verifyAuthorizationCode(code, verifier)).toBe("user_1")
  })

  it("rejects a wrong verifier", () => {
    const code = createAuthorizationCode("user_1", challenge)
    expect(verifyAuthorizationCode(code, "b".repeat(43))).toBeNull()
  })

  it("rejects an expired code", () => {
    const code = createAuthorizationCode("user_1", challenge, Date.now() - 10 * 60 * 1000)
    expect(verifyAuthorizationCode(code, verifier)).toBeNull()
  })

  it("rejects a tampered payload", () => {
    const code = createAuthorizationCode("user_1", challenge)
    const [v, payload, sig] = code.split(".")
    const forged = JSON.parse(Buffer.from(payload, "base64url").toString())
    forged.uid = "admin"
    const tampered = `${v}.${Buffer.from(JSON.stringify(forged)).toString("base64url")}.${sig}`
    expect(verifyAuthorizationCode(tampered, verifier)).toBeNull()
  })

  it("rejects a code signed with another secret", () => {
    const code = createAuthorizationCode("user_1", challenge)
    process.env.AUTH_SECRET = "a-different-secret"
    expect(verifyAuthorizationCode(code, verifier)).toBeNull()
    process.env.AUTH_SECRET = "test-secret-for-mobile-auth"
  })

  it("builds the app deep link", () => {
    expect(buildRedirect({ code: "x", state: "s" })).toBe("lingocon://auth/callback?code=x&state=s")
  })
})

describe("toSafeCallbackUrl", () => {
  it("keeps same-site paths", () => {
    expect(toSafeCallbackUrl("/mobile/authorize?state=1")).toBe("/mobile/authorize?state=1")
  })
  it("refuses external and protocol-relative URLs", () => {
    expect(toSafeCallbackUrl("https://evil.example")).toBe("/dashboard")
    expect(toSafeCallbackUrl("//evil.example")).toBe("/dashboard")
    expect(toSafeCallbackUrl("/\\evil.example")).toBe("/dashboard")
    expect(toSafeCallbackUrl(undefined)).toBe("/dashboard")
  })
})
