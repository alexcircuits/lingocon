"use server"

import { unstable_update } from "@/auth"
import { getUserId } from "@/lib/auth-helpers"
import { LEGAL_VERSION } from "@/lib/legal/config"
import { prisma } from "@/lib/prisma"

type Result = { success: true } | { error: string }

/**
 * Records that the signed-in user accepted the current Terms of Use and Privacy Policy, then
 * re-issues their session so the prompt stays away on the next page load.
 */
export async function acceptLegalTerms(): Promise<Result> {
  const userId = await getUserId()
  if (!userId) return { error: "Unauthorized" }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { termsAcceptedVersion: LEGAL_VERSION, termsAcceptedAt: new Date() },
    })
  } catch (error) {
    console.error("[acceptLegalTerms]", error)
    return { error: "Failed to save" }
  }
  // Best effort: the layout falls back to the database when the session is stale.
  try {
    await unstable_update({})
  } catch (error) {
    console.error("[acceptLegalTerms] session refresh failed", error)
  }
  return { success: true }
}

/**
 * Whether the word generator may learn from the signed-in user's public languages
 * (Terms of Use, "The word generator"). It covers every language the user owns.
 */
export async function setWordGeneratorAllowed(allowed: unknown): Promise<Result> {
  if (typeof allowed !== "boolean") return { error: "Invalid input" }
  const userId = await getUserId()
  if (!userId) return { error: "Unauthorized" }

  try {
    await prisma.user.update({ where: { id: userId }, data: { wordGeneratorOptOut: !allowed } })
    return { success: true }
  } catch (error) {
    console.error("[setWordGeneratorAllowed]", error)
    return { error: "Failed to save" }
  }
}

/** The signed-in user's word generator choice, for Settings; null when signed out or on error. */
export async function getWordGeneratorAllowed(): Promise<boolean | null> {
  const userId = await getUserId()
  if (!userId) return null
  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { wordGeneratorOptOut: true } })
    return user ? !user.wordGeneratorOptOut : null
  } catch (error) {
    console.error("[getWordGeneratorAllowed]", error)
    return null
  }
}
