"use client"

import { useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { UserPlus, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { registerUser } from "@/app/actions/user-auth"

export function RegisterForm() {
    const t = useTranslations("auth")
    const tLegal = useTranslations("legal")
    const [isLoading, setIsLoading] = useState(false)
    const router = useRouter()

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setIsLoading(true)

        const formData = new FormData(e.currentTarget)

        try {
            const result = await registerUser(formData)

            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success(t("accountCreated"))
                router.push("/verify-email")
            }
        } catch (error) {
            toast.error(t("somethingWrong"))
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="name">{t("nameLabel")}</Label>
                <Input
                    id="name"
                    name="name"
                    placeholder={t("namePlaceholder")}
                    required
                    disabled={isLoading}
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="email">{t("emailLabel")}</Label>
                <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder={t("emailPlaceholder")}
                    required
                    disabled={isLoading}
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="password">{t("passwordLabel")}</Label>
                <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    disabled={isLoading}
                    placeholder={t("passwordMinPlaceholder")}
                />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <UserPlus className="mr-2 h-4 w-4" />
                )}
                {t("createAccountButton")}
            </Button>
            <p className="text-xs text-muted-foreground text-center leading-relaxed">
                {tLegal.rich("registerNotice", {
                    terms: (chunks) => <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">{chunks}</Link>,
                    privacy: (chunks) => <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">{chunks}</Link>,
                })}
            </p>
        </form>
    )
}
