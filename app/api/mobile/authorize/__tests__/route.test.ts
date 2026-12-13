// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"

const getUserId = vi.hoisted(() => vi.fn())
vi.mock("@/lib/auth-helpers", () => ({ getUserId }))

import { POST } from "@/app/api/mobile/authorize/route"
import { MOBILE_REDIRECT_URI, s256 } from "@/lib/services/mobile-auth"

const challenge = s256("v".repeat(50))

// Behind nginx, Next sees the loopback address it listens on, not lingocon.com.
function consent(headers: Record<string, string> = {}) {
  const form = new URLSearchParams({ code_challenge: challenge, state: "abc123", redirect_uri: MOBILE_REDIRECT_URI })
  return new NextRequest("http://127.0.0.1:3000/api/mobile/authorize", {
    method: "POST",
    body: form.toString(),
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      host: "lingocon.com",
      origin: "https://lingocon.com",
      ...headers,
    },
  })
}

describe("POST /api/mobile/authorize", () => {
  beforeAll(() => {
    process.env.AUTH_SECRET = "test-secret-for-mobile-auth"
  })
  beforeEach(() => {
    getUserId.mockReset()
    getUserId.mockResolvedValue("user_1")
  })

  it("accepts the consent form posted from the public site behind the proxy", async () => {
    const res = await POST(consent({ "sec-fetch-site": "same-origin" }))
    expect(res.status).toBe(303)
    expect(res.headers.get("location")).toMatch(/^lingocon:\/\/auth\/callback\?code=.+&state=abc123$/)
  })

  it("compares Origin with the Host header when Sec-Fetch-Site is missing", async () => {
    expect((await POST(consent())).status).toBe(303)
    expect((await POST(consent({ origin: "https://evil.example" }))).status).toBe(403)
  })

  it("rejects cross-site posts", async () => {
    expect((await POST(consent({ "sec-fetch-site": "cross-site", origin: "https://evil.example" }))).status).toBe(403)
    expect((await POST(consent({ "sec-fetch-site": "same-site" }))).status).toBe(403)
  })

  it("requires a signed-in user", async () => {
    getUserId.mockResolvedValue(null)
    expect((await POST(consent({ "sec-fetch-site": "same-origin" }))).status).toBe(401)
  })
})
