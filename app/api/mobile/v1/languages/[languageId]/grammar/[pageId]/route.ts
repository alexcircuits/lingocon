import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { HttpError, assertCanView, mobileRoute, readJson } from "@/lib/mobile-api"
import * as grammarService from "@/lib/services/grammar-page"
import { createActivity } from "@/lib/utils/activity"
import { revalidateGrammarPaths } from "@/lib/utils/revalidate-grammar-paths"

export const dynamic = "force-dynamic"

type Params = { languageId: string; pageId: string }

const pageSelect = { id: true, title: true, slug: true, order: true, content: true, updatedAt: true } as const

/** GET /api/mobile/v1/languages/:languageId/grammar/:pageId — page with TipTap JSON content. */
export const GET = mobileRoute<Params>(async ({ userId, params }) => {
  await assertCanView(params.languageId, userId)
  const page = await prisma.grammarPage.findFirst({
    where: { id: params.pageId, languageId: params.languageId },
    select: pageSelect,
  })
  if (!page) throw new HttpError(404, "Grammar page not found")
  return NextResponse.json({ page })
})

/**
 * PATCH /api/mobile/v1/languages/:languageId/grammar/:pageId
 * Body: { title?, content?, expectedUpdatedAt? } — send the `updatedAt` you loaded as
 * `expectedUpdatedAt`; a 409 STALE_REVISION means someone saved in between.
 */
export const PATCH = mobileRoute<Params>(async ({ request, userId, params }) => {
  const body = await readJson(request)
  const { page, previousSlug } = await grammarService.updatePage(
    {
      id: params.pageId,
      languageId: params.languageId,
      ...(typeof body.title === "string" && { title: body.title }),
      ...(body.content !== undefined && { content: body.content }),
      ...(typeof body.expectedUpdatedAt === "string" && { expectedUpdatedAt: body.expectedUpdatedAt }),
    },
    userId
  )

  await createActivity({
    type: "UPDATED",
    entityType: "GRAMMAR_PAGE",
    entityId: page.id,
    languageId: page.languageId,
    userId,
    description: `Updated grammar page "${page.title}" (mobile)`,
  })
  revalidateGrammarPaths(page.language.slug, page.slug, previousSlug)

  const saved = await prisma.grammarPage.findUniqueOrThrow({ where: { id: page.id }, select: pageSelect })
  return NextResponse.json({ page: saved })
})

/** DELETE /api/mobile/v1/languages/:languageId/grammar/:pageId */
export const DELETE = mobileRoute<Params>(async ({ userId, params }) => {
  const page = await grammarService.deletePage(params.pageId, params.languageId, userId)
  await createActivity({
    type: "DELETED",
    entityType: "GRAMMAR_PAGE",
    entityId: params.pageId,
    languageId: page.languageId,
    userId,
    description: `Deleted grammar page "${page.title}" (mobile)`,
  })
  revalidateGrammarPaths(page.language.slug, page.slug)
  return NextResponse.json({ success: true })
})
