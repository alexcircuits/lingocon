import type { Session } from "next-auth"
import { prisma } from "@/lib/prisma"
import { LEGAL_VERSION } from "./config"

/**
 * Whether the signed-in user still has to accept the current Terms of Use and Privacy Policy.
 *
 * The session usually answers: it carries the accepted version. A session issued before the
 * acceptance (another device, or before the field existed) is checked against the database, so
 * nobody is asked twice. On a failed lookup the prompt stays away rather than blocking the site.
 */
export async function needsLegalAcceptance(session: Session | null | undefined): Promise<boolean> {
  const userId = session?.user?.id
  if (!userId) return false
  if (session.user.termsVersion === LEGAL_VERSION) return false

  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { termsAcceptedVersion: true } })
    return !!user && user.termsAcceptedVersion !== LEGAL_VERSION
  } catch (error) {
    console.error("[legal] acceptance lookup failed", error)
    return false
  }
}
