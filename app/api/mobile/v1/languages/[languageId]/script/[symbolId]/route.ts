import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { HttpError, mobileRoute, readJson } from "@/lib/mobile-api"
import * as scriptService from "@/lib/services/script-symbol"
import { revalidateAlphabet } from "@/lib/utils/revalidation"
import { symbolSelect } from "../select"

export const dynamic = "force-dynamic"

type Params = { languageId: string; symbolId: string }

const optional = (value: unknown, fallback: string | null) =>
  value === null ? undefined : typeof value === "string" ? value : fallback ?? undefined

/** PATCH /api/mobile/v1/languages/:languageId/script/:symbolId — change fields that are sent. */
export const PATCH = mobileRoute<Params>(async ({ request, userId, params }) => {
  const body = await readJson(request)
  const existing = await prisma.scriptSymbol.findFirst({
    where: { id: params.symbolId, languageId: params.languageId },
    select: symbolSelect,
  })
  if (!existing) throw new HttpError(404, "Symbol not found")

  const updated = await scriptService.updateSymbol(
    {
      id: existing.id,
      languageId: params.languageId,
      symbol: typeof body.symbol === "string" ? body.symbol : existing.symbol,
      capitalSymbol: "capitalSymbol" in body ? (body.capitalSymbol as string | null) : existing.capitalSymbol,
      ipa: "ipa" in body ? optional(body.ipa, null) : existing.ipa ?? undefined,
      latin: "latin" in body ? optional(body.latin, null) : existing.latin ?? undefined,
      name: "name" in body ? optional(body.name, null) : existing.name ?? undefined,
      order: typeof body.order === "number" ? body.order : existing.order,
    },
    userId
  )
  revalidateAlphabet(updated.language.slug)
  const symbol = await prisma.scriptSymbol.findUniqueOrThrow({ where: { id: updated.id }, select: symbolSelect })
  return NextResponse.json({ symbol })
})

/** DELETE /api/mobile/v1/languages/:languageId/script/:symbolId */
export const DELETE = mobileRoute<Params>(async ({ userId, params }) => {
  const deleted = await scriptService.deleteSymbol(params.symbolId, params.languageId, userId)
  revalidateAlphabet(deleted.language.slug)
  return NextResponse.json({ success: true })
})
