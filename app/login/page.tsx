import type { Metadata } from "next"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft } from "lucide-react"
import { LogoMark } from "@/components/brand/logo-mark"
import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { LoginForm } from "./components/login-form"
import { toSafeCallbackUrl } from "@/lib/utils/safe-callback-url"
import { getTranslations } from "next-intl/server"

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to LingoCon to manage your constructed languages and documentation.",
  robots: {
    index: false,
    follow: true,
  },
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string | string[] }>
}) {
  const { callbackUrl } = await searchParams
  const safeCallbackUrl = toSafeCallbackUrl(Array.isArray(callbackUrl) ? callbackUrl[0] : callbackUrl)
  const t = await getTranslations("auth");
  const tCommon = await getTranslations("common");
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Background Effects */}
      <div className="fixed inset-0 -z-10 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-background via-transparent to-background"></div>

      <Navbar />

      <div className="h-14" />

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm space-y-8 relative z-10">
          <div className="text-center space-y-2">
            <LogoMark className="inline-block h-12 w-12 mb-4" />
            <h1 className="text-2xl font-semibold tracking-tight">{t("signInTitle")}</h1>
            <p className="text-muted-foreground">
              {t("signInSubtitle")}
            </p>
          </div>

          <Card className="border-border/60 shadow-lg bg-card/80 backdrop-blur-sm">
            <CardContent className="pt-6">
              <LoginForm callbackUrl={safeCallbackUrl} />

              <div className="mt-6 text-center text-sm">
                <span className="text-muted-foreground">{t("noAccount")} </span>
                <Link href="/register" className="text-primary hover:underline font-medium">
                  {tCommon("signUp")}
                </Link>
              </div>

              <div className="mt-6 text-center">
                <p className="text-xs text-muted-foreground">
                  {t.rich("termsNotice", {
                    terms: (chunks) => <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">{chunks}</Link>,
                    privacy: (chunks) => <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">{chunks}</Link>,
                  })}
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="text-center">
            <Link
              href="/"
              className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              {t("backToHome")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
