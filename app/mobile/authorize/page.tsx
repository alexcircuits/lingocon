import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Smartphone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LogoMark } from "@/components/brand/logo-mark"
import { getUserId } from "@/lib/auth-helpers"
import { prisma } from "@/lib/prisma"
import {
  MOBILE_REDIRECT_URI,
  buildRedirect,
  isValidCodeChallenge,
  isValidState,
} from "@/lib/services/mobile-auth"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Connect the LingoCon app",
  robots: { index: false, follow: false },
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/**
 * Consent screen of the mobile sign-in (see lib/services/mobile-auth.ts). Signed-out visitors go
 * through the normal login page (GitHub, Google or email) and come back here.
 */
export default async function MobileAuthorizePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const codeChallenge = first(params.code_challenge)
  const state = first(params.state)
  const redirectUri = first(params.redirect_uri)
  const method = first(params.code_challenge_method) ?? "S256"

  const valid =
    redirectUri === MOBILE_REDIRECT_URI &&
    method === "S256" &&
    isValidCodeChallenge(codeChallenge) &&
    isValidState(state)

  if (!valid) {
    return (
      <Shell>
        <CardHeader>
          <CardTitle>Invalid sign-in request</CardTitle>
          <CardDescription>
            This link was not opened by the LingoCon app or is incomplete. Start the sign-in again from the app.
          </CardDescription>
        </CardHeader>
      </Shell>
    )
  }

  const userId = await getUserId()
  if (!userId) {
    const self = `/mobile/authorize?${new URLSearchParams({
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
      state,
      redirect_uri: redirectUri,
    }).toString()}`
    redirect(`/login?callbackUrl=${encodeURIComponent(self)}`)
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true },
  })

  return (
    <Shell>
      <CardHeader className="text-center">
        <Smartphone className="mx-auto h-8 w-8 text-primary" />
        <CardTitle>Connect the LingoCon app?</CardTitle>
        <CardDescription>
          The Android app will be able to read and edit the languages you own or collaborate on, as{" "}
          <span className="font-medium text-foreground">{user?.name || user?.email || "you"}</span>. You can
          disconnect it anytime under Settings → Extension.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <form method="POST" action="/api/mobile/authorize">
          <input type="hidden" name="code_challenge" value={codeChallenge} />
          <input type="hidden" name="state" value={state} />
          <input type="hidden" name="redirect_uri" value={redirectUri} />
          <Button type="submit" className="w-full">
            Allow access
          </Button>
        </form>
        <Button asChild variant="outline" className="w-full">
          <a href={buildRedirect({ error: "access_denied", state })}>Cancel</a>
        </Button>
      </CardContent>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <LogoMark className="mx-auto block h-12 w-12" />
        <Card>{children}</Card>
      </div>
    </div>
  )
}
