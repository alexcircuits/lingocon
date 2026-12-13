"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Github, Mail, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import Link from "next/link"

// SVG for Google Icon
const GoogleIcon = () => (
    <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
        <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
    </svg>
)

export function LoginForm({ callbackUrl = "/dashboard" }: { callbackUrl?: string }) {
    const t = useTranslations("auth")
    const [isLoading, setIsLoading] = useState(false)
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const router = useRouter()

    const handleCredentialsLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)

        try {
            const result = await signIn("credentials", {
                email,
                password,
                redirect: false,
            })

            if (result?.error) {
                if (result.code === "email_not_verified") {
                    toast.error(t("verifyEmailFirst"))
                    router.push("/verify-email")
                } else {
                    toast.error(t("invalidCredentials"))
                }
            } else {
                toast.success(t("loggedIn"))
                router.push(callbackUrl)
                router.refresh()
            }
        } catch (error) {
            toast.error(t("somethingWrong"))
        } finally {
            setIsLoading(false)
        }
    }

    const handleSocialLogin = (provider: "github" | "google") => {
        setIsLoading(true)
        signIn(provider, { callbackUrl })
    }

    return (
        <div className="space-y-6">
            <form onSubmit={handleCredentialsLogin} className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="email">{t("emailLabel")}</Label>
                    <Input
                        id="email"
                        type="email"
                        placeholder={t("emailPlaceholder")}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled={isLoading}
                    />
                </div>
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="password">{t("passwordLabel")}</Label>
                        <Link href="/forgot-password" className="text-xs text-muted-foreground hover:text-primary transition-colors">
                            {t("forgotPassword")}
                        </Link>
                    </div>
                    <Input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={isLoading}
                    />
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
                    {t("signInWithEmail")}
                </Button>
            </form>

            <div className="relative">
                <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">{t("orContinueWith")}</span>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <Button variant="outline" onClick={() => handleSocialLogin("github")} disabled={isLoading}>
                    <Github className="mr-2 h-4 w-4" />
                    GitHub
                </Button>
                <Button variant="outline" onClick={() => handleSocialLogin("google")} disabled={isLoading}>
                    <GoogleIcon />
                    Google
                </Button>
            </div>
        </div>
    )
}
