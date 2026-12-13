import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { HttpError, assertCanView, canEdit, mobileRoute } from "@/lib/mobile-api"

export const dynamic = "force-dynamic"

/** GET /api/mobile/v1/languages/:languageId — overview of one language. */
export const GET = mobileRoute<{ languageId: string }>(async ({ userId, params }) => {
  await assertCanView(params.languageId, userId)
  const language = await prisma.language.findUnique({
    where: { id: params.languageId },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      visibility: true,
      flagUrl: true,
      fontUrl: true,
      fontFamily: true,
      fontScale: true,
      ownerId: true,
      updatedAt: true,
      _count: { select: { dictionaryEntries: true, grammarPages: true, scriptSymbols: true } },
    },
  })
  if (!language) throw new HttpError(404, "Language not found")
  const { _count, ownerId, ...rest } = language
  return NextResponse.json({
    language: {
      ...rest,
      isOwner: ownerId === userId,
      canEdit: await canEdit(language.id, userId),
      entryCount: _count.dictionaryEntries,
      grammarPageCount: _count.grammarPages,
      scriptSymbolCount: _count.scriptSymbols,
    },
  })
})
