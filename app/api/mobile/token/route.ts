import { NextRequest, NextResponse } from "next/server"
import { exchangeAuthorizationCode } from "@/lib/services/mobile-auth"

export const dynamic = "force-dynamic"

/**
 * POST /api/mobile/token
 * Body: { code, code_verifier, device_name? } → { token, expiresAt }
 * Exchanges the authorization code from /mobile/authorize for a bearer token.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const code = body?.code
  const verifier = body?.code_verifier
  const deviceName = typeof body?.device_name === "string" ? body.device_name : undefined

  if (typeof code !== "string" || typeof verifier !== "string") {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 })
  }

  const result = await exchangeAuthorizationCode(code, verifier, deviceName)
  if (!result) {
    return NextResponse.json({ error: "invalid_grant" }, { status: 400 })
  }

  return NextResponse.json(
    { token: result.token, expiresAt: result.expiresAt.toISOString() },
    { headers: { "Cache-Control": "no-store" } }
  )
}
