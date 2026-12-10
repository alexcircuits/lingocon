import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { mobileRoute } from "@/lib/mobile-api"

export const dynamic = "force-dynamic"

const languageSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  visibility: true,
  flagUrl: true,
  ownerId: true,
  updatedAt: true,
  _count: { select: { dictionaryEntries: true, grammarPages: true, scriptSymbols: true } },
} as const

/** GET /api/mobile/v1/languages — languages the user owns or collaborates on. */
export const GET = mobileRoute(async ({ userId }) => {
  const languages = await prisma.language.findMany({
    where: { OR: [{ ownerId: userId }, { collaborators: { some: { userId } } }] },
    select: languageSelect,
    orderBy: { updatedAt: "desc" },
  })
  return NextResponse.json({
    languages: languages.map(({ _count, ownerId, ...l }) => ({
      ...l,
      isOwner: ownerId === userId,
      entryCount: _count.dictionaryEntries,
      grammarPageCount: _count.grammarPages,
      scriptSymbolCount: _count.scriptSymbols,
    })),
  })
})
