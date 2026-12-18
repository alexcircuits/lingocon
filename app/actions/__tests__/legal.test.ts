// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  getUserId: vi.fn(),
  refreshSession: vi.fn(),
  update: vi.fn(),
  findUnique: vi.fn(),
}))
vi.mock("@/lib/auth-helpers", () => ({ getUserId: mocks.getUserId }))
vi.mock("@/auth", () => ({ unstable_update: mocks.refreshSession }))
vi.mock("@/lib/prisma", () => ({ prisma: { user: { update: mocks.update, findUnique: mocks.findUnique } } }))

import { acceptLegalTerms, getWordGeneratorAllowed, setWordGeneratorAllowed } from "../legal"
import { LEGAL_VERSION } from "@/lib/legal/config"

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
  mocks.getUserId.mockResolvedValue("user-1")
  mocks.update.mockResolvedValue({})
  mocks.refreshSession.mockResolvedValue(null)
})

describe("acceptLegalTerms", () => {
  it("records the current version with a timestamp and refreshes the session", async () => {
    expect(await acceptLegalTerms()).toEqual({ success: true })
    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { termsAcceptedVersion: LEGAL_VERSION, termsAcceptedAt: expect.any(Date) },
    })
    expect(mocks.refreshSession).toHaveBeenCalledWith({})
  })

  it("refuses a signed-out caller", async () => {
    mocks.getUserId.mockResolvedValue(null)
    expect(await acceptLegalTerms()).toEqual({ error: "Unauthorized" })
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it("reports a failed save, and does not fail on a failed session refresh", async () => {
    mocks.update.mockRejectedValueOnce(new Error("db down"))
    expect(await acceptLegalTerms()).toEqual({ error: "Failed to save" })

    mocks.refreshSession.mockRejectedValueOnce(new Error("no request"))
    expect(await acceptLegalTerms()).toEqual({ success: true })
  })
})

describe("setWordGeneratorAllowed", () => {
  it("stores the choice as an opt-out on the user", async () => {
    expect(await setWordGeneratorAllowed(false)).toEqual({ success: true })
    expect(mocks.update).toHaveBeenLastCalledWith({ where: { id: "user-1" }, data: { wordGeneratorOptOut: true } })

    expect(await setWordGeneratorAllowed(true)).toEqual({ success: true })
    expect(mocks.update).toHaveBeenLastCalledWith({ where: { id: "user-1" }, data: { wordGeneratorOptOut: false } })
  })

  it("accepts only a boolean, and only from a signed-in user", async () => {
    expect(await setWordGeneratorAllowed("false")).toEqual({ error: "Invalid input" })
    mocks.getUserId.mockResolvedValue(null)
    expect(await setWordGeneratorAllowed(true)).toEqual({ error: "Unauthorized" })
    expect(mocks.update).not.toHaveBeenCalled()
  })
})

describe("getWordGeneratorAllowed", () => {
  it("reads the choice back, and null when it cannot", async () => {
    mocks.findUnique.mockResolvedValueOnce({ wordGeneratorOptOut: true })
    expect(await getWordGeneratorAllowed()).toBe(false)
    mocks.findUnique.mockResolvedValueOnce({ wordGeneratorOptOut: false })
    expect(await getWordGeneratorAllowed()).toBe(true)
    mocks.findUnique.mockRejectedValueOnce(new Error("db down"))
    expect(await getWordGeneratorAllowed()).toBeNull()
    mocks.getUserId.mockResolvedValue(null)
    expect(await getWordGeneratorAllowed()).toBeNull()
  })
})
