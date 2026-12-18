"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getWordGeneratorAllowed } from "@/app/actions/legal"
import { WordGeneratorSwitch } from "./word-generator-switch"

/** Settings → Account: the same word generator switch as on the Terms of Use page. */
export function WordGeneratorSettingsCard() {
  const t = useTranslations("legal.wordGenerator")
  // undefined while loading; null when it could not be read (the card then hides the switch).
  const [allowed, setAllowed] = useState<boolean | null | undefined>(undefined)

  useEffect(() => {
    let cancelled = false
    getWordGeneratorAllowed()
      .then((value) => { if (!cancelled) setAllowed(value) })
      .catch(() => { if (!cancelled) setAllowed(null) })
    return () => { cancelled = true }
  }, [])

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>
          {t.rich("more", {
            link: (chunks) => <Link href="/terms#word-generator" className="text-primary underline underline-offset-4">{chunks}</Link>,
          })}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {allowed === undefined ? (
          <Skeleton className="h-20 w-full" />
        ) : allowed === null ? (
          <p className="text-sm text-muted-foreground">{t("error")}</p>
        ) : (
          <WordGeneratorSwitch initialAllowed={allowed} />
        )}
      </CardContent>
    </Card>
  )
}
