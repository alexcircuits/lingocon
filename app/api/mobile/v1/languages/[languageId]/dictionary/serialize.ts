import { Prisma } from "@prisma/client"

export const entrySelect = {
  id: true,
  lemma: true,
  gloss: true,
  ipa: true,
  partOfSpeech: true,
  etymology: true,
  notes: true,
  tags: true,
  relatedWords: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.DictionaryEntrySelect

type Entry = Prisma.DictionaryEntryGetPayload<{ select: typeof entrySelect }>

const stringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []

export function serializeEntry(entry: Entry) {
  return { ...entry, tags: stringArray(entry.tags), relatedWords: stringArray(entry.relatedWords) }
}

/** Fields the app may send when creating or updating an entry. */
export function entryFields(body: Record<string, unknown>) {
  const pick = <K extends string>(k: K) => (k in body ? { [k]: body[k] } : {})
  return {
    ...pick("lemma"),
    ...pick("gloss"),
    ...pick("ipa"),
    ...pick("partOfSpeech"),
    ...pick("etymology"),
    ...pick("notes"),
    ...pick("tags"),
  } as Record<string, unknown>
}
