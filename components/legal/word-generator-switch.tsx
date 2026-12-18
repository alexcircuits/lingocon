"use client"

import { useId, useState, useTransition } from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { setWordGeneratorAllowed } from "@/app/actions/legal"

/** The signed-in user's choice for the word generator (Terms of Use, "The word generator"). */
export function WordGeneratorSwitch({ initialAllowed }: { initialAllowed: boolean }) {
  const t = useTranslations("legal.wordGenerator")
  const [allowed, setAllowed] = useState(initialAllowed)
  const [isPending, startTransition] = useTransition()
  const id = useId()

  const onChange = (next: boolean) => {
    setAllowed(next)
    startTransition(async () => {
      const result = await setWordGeneratorAllowed(next)
      if ("error" in result) {
        setAllowed(!next)
        toast.error(t("error"))
        return
      }
      toast.success(next ? t("savedOn") : t("savedOff"))
    })
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-border/40 p-4">
      <div className="space-y-0.5">
        <Label htmlFor={id} className="text-base font-medium">{t("label")}</Label>
        <p className="text-sm text-muted-foreground">{t("hint")}</p>
      </div>
      <Switch id={id} checked={allowed} onCheckedChange={onChange} disabled={isPending} />
    </div>
  )
}
