// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Session } from "next-auth"

const findUnique = vi.hoisted(() => vi.fn())
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique } } }))

import { needsLegalAcceptance } from "../acceptance"
import { LEGAL_VERSION } from "../config"

function session(termsVersion?: string | null): Session {
  const user: Session["user"] = { id: "user-1" }
  if (termsVersion !== undefined) user.termsVersion = termsVersion
  return { user, expires: "2099-01-01T00:00:00Z" }
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("needsLegalAcceptance", () => {
  it("never asks a signed-out visitor", async () => {
    expect(await needsLegalAcceptance(null)).toBe(false)
    expect(await needsLegalAcceptance(undefined)).toBe(false)
    expect(findUnique).not.toHaveBeenCalled()
  })

  it("trusts a session that already carries the current version, without a query", async () => {
    expect(await needsLegalAcceptance(session(LEGAL_VERSION))).toBe(false)
    expect(findUnique).not.toHaveBeenCalled()
  })

  it("asks when the database has no acceptance of the current version", async () => {
    findUnique.mockResolvedValue({ termsAcceptedVersion: null })
    expect(await needsLegalAcceptance(session(null))).toBe(true)

    findUnique.mockResolvedValue({ termsAcceptedVersion: "2000-01-01" })
    expect(await needsLegalAcceptance(session("2000-01-01"))).toBe(true)
  })

  it("does not ask twice when the session is older than the acceptance (another device)", async () => {
    findUnique.mockResolvedValue({ termsAcceptedVersion: LEGAL_VERSION })
    expect(await needsLegalAcceptance(session(undefined))).toBe(false)
    expect(findUnique).toHaveBeenCalledWith({ where: { id: "user-1" }, select: { termsAcceptedVersion: true } })
  })

  it("stays out of the way when the lookup fails or the account is gone", async () => {
    findUnique.mockRejectedValue(new Error("db down"))
    expect(await needsLegalAcceptance(session(null))).toBe(false)

    findUnique.mockReset().mockResolvedValue(null)
    expect(await needsLegalAcceptance(session(null))).toBe(false)
  })
})
