import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { HttpError, assertCanView, mobileRoute, readJson } from "@/lib/mobile-api"
import * as dictionaryService from "@/lib/services/dictionary-entry"
import type { UpdateDictionaryEntryInput } from "@/lib/validations/dictionary-entry"
import { createActivity } from "@/lib/utils/activity"
import { revalidateDictionary } from "@/lib/utils/revalidation"
import { entryFields, entrySelect, serializeEntry } from "../serialize"

export const dynamic = "force-dynamic"

type Params = { languageId: string; entryId: string }

/** GET /api/mobile/v1/languages/:languageId/dictionary/:entryId — one entry with its examples. */
export const GET = mobileRoute<Params>(async ({ userId, params }) => {
  await assertCanView(params.languageId, userId)
  const entry = await prisma.dictionaryEntry.findFirst({
    where: { id: params.entryId, languageId: params.languageId },
    select: {
      ...entrySelect,
      exampleSentences: {
        select: { id: true, sentence: true, gloss: true, translation: true },
        orderBy: { order: "asc" },
      },
    },
  })
  if (!entry) throw new HttpError(404, "Entry not found")
  const { exampleSentences, ...rest } = entry
  return NextResponse.json({ entry: { ...serializeEntry(rest), examples: exampleSentences } })
})

/** PATCH /api/mobile/v1/languages/:languageId/dictionary/:entryId — change fields that are sent. */
export const PATCH = mobileRoute<Params>(async ({ request, userId, params }) => {
  const body = await readJson(request)
  const input = {
    ...entryFields(body),
    id: params.entryId,
    languageId: params.languageId,
  } as UpdateDictionaryEntryInput
  const entry = await dictionaryService.updateEntry(input, userId)

  await createActivity({
    type: "UPDATED",
    entityType: "DICTIONARY_ENTRY",
    entityId: entry.id,
    languageId: entry.languageId,
    userId,
    description: `Updated dictionary entry "${entry.lemma}" (mobile)`,
  })
  revalidateDictionary(entry.language.slug)

  const saved = await prisma.dictionaryEntry.findUniqueOrThrow({ where: { id: entry.id }, select: entrySelect })
  return NextResponse.json({ entry: serializeEntry(saved) })
})

/** DELETE /api/mobile/v1/languages/:languageId/dictionary/:entryId */
export const DELETE = mobileRoute<Params>(async ({ userId, params }) => {
  const entry = await dictionaryService.deleteEntry(params.entryId, params.languageId, userId)

  await createActivity({
    type: "DELETED",
    entityType: "DICTIONARY_ENTRY",
    entityId: params.entryId,
    languageId: entry.languageId,
    userId,
    description: `Deleted dictionary entry "${entry.lemma}" (mobile)`,
  })
  revalidateDictionary(entry.language.slug)

  return NextResponse.json({ success: true })
})
