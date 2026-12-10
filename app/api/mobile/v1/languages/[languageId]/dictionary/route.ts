import { NextResponse } from "next/server"
import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { HttpError, assertCanView, mobileRoute, pageParams, readJson } from "@/lib/mobile-api"
import * as dictionaryService from "@/lib/services/dictionary-entry"
import type { CreateDictionaryEntryInput } from "@/lib/validations/dictionary-entry"
import { createActivity } from "@/lib/utils/activity"
import { revalidateDictionary } from "@/lib/utils/revalidation"
import { entryFields, entrySelect, serializeEntry } from "./serialize"

export const dynamic = "force-dynamic"

/**
 * GET /api/mobile/v1/languages/:languageId/dictionary?q=&page=&pageSize=&since=
 * Entries sorted by lemma. `q` matches lemma, gloss or IPA; `since` (ISO 8601) returns only
 * entries changed after that moment, for incremental sync.
 */
export const GET = mobileRoute<{ languageId: string }>(async ({ request, userId, params }) => {
  await assertCanView(params.languageId, userId)
  const { page, size, skip } = pageParams(request, 100, 500)
  const q = request.nextUrl.searchParams.get("q")?.trim()
  const since = request.nextUrl.searchParams.get("since")
  if (since && Number.isNaN(Date.parse(since))) throw new HttpError(400, "since must be an ISO 8601 timestamp")

  const where: Prisma.DictionaryEntryWhereInput = {
    languageId: params.languageId,
    ...(since && { updatedAt: { gt: new Date(since) } }),
    ...(q && {
      OR: [
        { lemma: { contains: q, mode: "insensitive" } },
        { gloss: { contains: q, mode: "insensitive" } },
        { ipa: { contains: q, mode: "insensitive" } },
      ],
    }),
  }

  const [entries, total] = await Promise.all([
    prisma.dictionaryEntry.findMany({
      where,
      select: entrySelect,
      orderBy: [{ lemma: "asc" }, { id: "asc" }],
      skip,
      take: size,
    }),
    prisma.dictionaryEntry.count({ where }),
  ])

  return NextResponse.json({
    entries: entries.map(serializeEntry),
    page,
    pageSize: size,
    total,
    hasMore: skip + entries.length < total,
  })
})

/** POST /api/mobile/v1/languages/:languageId/dictionary — add a word. */
export const POST = mobileRoute<{ languageId: string }>(async ({ request, userId, params }) => {
  const body = await readJson(request)
  const input = { ...entryFields(body), languageId: params.languageId } as CreateDictionaryEntryInput
  const entry = await dictionaryService.createEntry(input, userId)

  await createActivity({
    type: "CREATED",
    entityType: "DICTIONARY_ENTRY",
    entityId: entry.id,
    languageId: entry.languageId,
    userId,
    description: `Added dictionary entry "${entry.lemma}" (mobile)`,
  })
  revalidateDictionary(entry.language.slug)

  const saved = await prisma.dictionaryEntry.findUniqueOrThrow({ where: { id: entry.id }, select: entrySelect })
  return NextResponse.json({ entry: serializeEntry(saved) }, { status: 201 })
})
