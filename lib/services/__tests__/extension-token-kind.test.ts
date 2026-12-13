import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

const prisma = vi.hoisted(() => ({
  extensionToken: { findUnique: vi.fn(), update: vi.fn(), create: vi.fn() },
}))
vi.mock("@/lib/prisma", () => ({ prisma }))

import { validateExtensionToken } from "@/lib/services/extension-token"
import { createAuthorizationCode, exchangeAuthorizationCode, s256 } from "@/lib/services/mobile-auth"

const future = new Date(Date.now() + 86_400_000)
const row = (kind: string) => ({
  id: "t1", userId: "user_1", revokedAt: null, expiresAt: future, kind, user: { isSuspended: false },
})

describe("token kinds", () => {
  beforeEach(() => {
    prisma.extensionToken.findUnique.mockReset()
    prisma.extensionToken.update.mockReset().mockResolvedValue({})
    prisma.extensionToken.create.mockReset().mockResolvedValue({})
  })

  it("the mobile API rejects the browser extension's read-only tokens", async () => {
    prisma.extensionToken.findUnique.mockResolvedValue(row("extension"))
    expect(await validateExtensionToken("raw", "mobile")).toBeNull()
  })

  it("the mobile API accepts mobile tokens", async () => {
    prisma.extensionToken.findUnique.mockResolvedValue(row("mobile"))
    expect(await validateExtensionToken("raw", "mobile")).toBe("user_1")
  })

  it("the extension API (no kind) keeps accepting any valid token", async () => {
    prisma.extensionToken.findUnique.mockResolvedValue(row("extension"))
    expect(await validateExtensionToken("raw")).toBe("user_1")
  })
})

describe("authorization code exchange", () => {
  const verifier = "w".repeat(48)
  beforeAll(() => {
    process.env.AUTH_SECRET = "test-secret-for-mobile-auth"
  })
  beforeEach(() => {
    prisma.extensionToken.create.mockReset()
  })

  it("issues a mobile token bound to the code's nonce", async () => {
    prisma.extensionToken.create.mockResolvedValue({})
    const code = createAuthorizationCode("user_1", s256(verifier))
    const result = await exchangeAuthorizationCode(code, verifier, "Pixel")
    expect(result?.userId).toBe("user_1")
    const data = prisma.extensionToken.create.mock.calls[0][0].data
    expect(data.kind).toBe("mobile")
    expect(typeof data.codeNonce).toBe("string")
  })

  it("refuses a second exchange of the same code", async () => {
    prisma.extensionToken.create.mockRejectedValue(Object.assign(new Error("Unique constraint"), { code: "P2002" }))
    const code = createAuthorizationCode("user_1", s256(verifier))
    expect(await exchangeAuthorizationCode(code, verifier)).toBeNull()
  })
})
