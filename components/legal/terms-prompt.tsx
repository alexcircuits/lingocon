"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useLayoutEffect, useState, useTransition } from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { acceptLegalTerms } from "@/app/actions/legal"
import { LEGAL_PATHS } from "@/lib/legal/config"
import { setTermsPromptOpen } from "@/lib/legal/prompt-state"

const linkClass = "text-primary underline underline-offset-4"

/**
 * Asks a signed-in user to accept the Terms of Use and Privacy Policy, once per version. It has
 * one button and only two links, to the documents. The word generator line is plain text on
 * purpose: its switch is on the Terms page (and in Settings). It steps aside on the legal pages
 * themselves so they can be read.
 */
export function TermsPrompt() {
  const t = useTranslations("legal.prompt")
  const pathname = usePathname()
  const [accepted, setAccepted] = useState(false)
  const [isPending, startTransition] = useTransition()

  const onLegalPage = LEGAL_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
  const open = !accepted && !onLegalPage

  // A layout effect: it runs before the page's own effects can open a tour on top of the prompt.
  useLayoutEffect(() => {
    setTermsPromptOpen(open)
    return () => setTermsPromptOpen(false)
  }, [open])

  const accept = () => {
    startTransition(async () => {
      const result = await acceptLegalTerms()
      if ("error" in result) {
        toast.error(t("error"))
        return
      }
      setAccepted(true)
    })
  }

  return (
    // No onOpenChange: Escape and outside clicks don't dismiss it; Accept does.
    <AlertDialog open={open}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("intro")}</AlertDialogDescription>
        </AlertDialogHeader>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>{t("pointOwnership")}</li>
          <li>{t("pointControl")}</li>
          <li>
            {t("pointGenerator")}
          </li>
        </ul>
        <p className="text-sm text-muted-foreground">
          {t.rich("readMore", {
            terms: (chunks) => <Link href="/terms" className={linkClass}>{chunks}</Link>,
            privacy: (chunks) => <Link href="/privacy" className={linkClass}>{chunks}</Link>,
          })}
        </p>
        <AlertDialogFooter>
          <Button onClick={accept} disabled={isPending} className="w-full sm:w-auto">
            {t("accept")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
