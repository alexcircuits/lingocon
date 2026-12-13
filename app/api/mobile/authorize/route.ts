import { NextRequest, NextResponse } from "next/server"
import { getUserId } from "@/lib/auth-helpers"
import {
  MOBILE_REDIRECT_URI,
  buildRedirect,
  createAuthorizationCode,
  isValidCodeChallenge,
  isValidState,
} from "@/lib/services/mobile-auth"

export const dynamic = "force-dynamic"

/**
 * POST /api/mobile/authorize — the consent form on /mobile/authorize.
 * Session-authenticated (the session cookie is SameSite=Lax, so cross-site posts arrive signed
 * out); the Origin check below is a second line of defence. Answers with a 303 to the app's deep
 * link carrying a short-lived authorization code.
 */
// Behind nginx, `request.nextUrl.origin` is the loopback address Next listens on
// (http://127.0.0.1:3000), never the public one, so compare against the Host header the
// browser sent instead (same approach as /api/stats).
function isCrossSite(request: NextRequest): boolean {
  const fetchSite = request.headers.get("sec-fetch-site")
  if (fetchSite) return fetchSite !== "same-origin"
  const origin = request.headers.get("origin")
  if (!origin) return false
  try {
    return new URL(origin).host !== request.headers.get("host")
  } catch {
    return true
  }
}

export async function POST(request: NextRequest) {
  if (isCrossSite(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const form = await request.formData().catch(() => null)
  const codeChallenge = form?.get("code_challenge")
  const state = form?.get("state")
  const redirectUri = form?.get("redirect_uri")

  if (redirectUri !== MOBILE_REDIRECT_URI || !isValidCodeChallenge(codeChallenge) || !isValidState(state)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  const userId = await getUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const code = createAuthorizationCode(userId, codeChallenge)
  return new NextResponse(null, {
    status: 303,
    headers: { Location: buildRedirect({ code, state }), "Cache-Control": "no-store" },
  })
}
