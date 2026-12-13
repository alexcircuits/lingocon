import { revalidatePath } from "next/cache"

/** Same paths the studio's grammar actions revalidate after a change. */
export function revalidateGrammarPaths(langSlug: string, ...pageSlugs: (string | undefined)[]) {
  revalidatePath(`/studio/lang/${langSlug}/grammar`)
  revalidatePath(`/lang/${langSlug}/grammar`)
  for (const pageSlug of pageSlugs) {
    if (!pageSlug) continue
    revalidatePath(`/studio/lang/${langSlug}/grammar/${pageSlug}`)
    revalidatePath(`/lang/${langSlug}/grammar/${pageSlug}`)
  }
}
