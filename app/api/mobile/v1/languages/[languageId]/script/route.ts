import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { HttpError, assertCanView, mobileRoute, readJson } from "@/lib/mobile-api"
import * as scriptService from "@/lib/services/script-symbol"
import { revalidateAlphabet } from "@/lib/utils/revalidation"
import { symbolSelect } from "./select"

export const dynamic = "force-dynamic"


/** GET /api/mobile/v1/languages/:languageId/script — the alphabet in order. */
export const GET = mobileRoute<{ languageId: string }>(async ({ userId, params }) => {
  await assertCanView(params.languageId, userId)
  const symbols = await prisma.scriptSymbol.findMany({
    where: { languageId: params.languageId },
    select: symbolSelect,
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  })
  return NextResponse.json({ symbols })
})

/** POST /api/mobile/v1/languages/:languageId/script — append a letter. */
export const POST = mobileRoute<{ languageId: string }>(async ({ request, userId, params }) => {
  const body = await readJson(request)
  if (typeof body.symbol !== "string") throw new HttpError(400, "Symbol is required")
  const last = await prisma.scriptSymbol.findFirst({
    where: { languageId: params.languageId },
    orderBy: { order: "desc" },
    select: { order: true },
  })
  const created = await scriptService.createSymbol(
    {
      symbol: body.symbol,
      capitalSymbol: typeof body.capitalSymbol === "string" ? body.capitalSymbol : null,
      ipa: typeof body.ipa === "string" ? body.ipa : undefined,
      latin: typeof body.latin === "string" ? body.latin : undefined,
      name: typeof body.name === "string" ? body.name : undefined,
      order: (last?.order ?? -1) + 1,
      languageId: params.languageId,
    },
    userId
  )
  revalidateAlphabet(created.language.slug)
  const symbol = await prisma.scriptSymbol.findUniqueOrThrow({ where: { id: created.id }, select: symbolSelect })
  return NextResponse.json({ symbol }, { status: 201 })
})
