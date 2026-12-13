import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { HttpError, assertCanView, mobileRoute, readJson } from "@/lib/mobile-api"
import * as grammarService from "@/lib/services/grammar-page"
import { createActivity } from "@/lib/utils/activity"
import { revalidateGrammarPaths } from "@/lib/utils/revalidate-grammar-paths"

export const dynamic = "force-dynamic"

/** GET /api/mobile/v1/languages/:languageId/grammar — page list (without content). */
export const GET = mobileRoute<{ languageId: string }>(async ({ userId, params }) => {
  await assertCanView(params.languageId, userId)
  const pages = await prisma.grammarPage.findMany({
    where: { languageId: params.languageId },
    select: { id: true, title: true, slug: true, order: true, updatedAt: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  })
  return NextResponse.json({ pages })
})

function slugify(title: string) {
  return (
    title
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "page"
  )
}

/**
 * POST /api/mobile/v1/languages/:languageId/grammar
 * Body: { title, content (TipTap JSON), slug? } — the slug is derived from the title when absent
 * and made unique with a numeric suffix.
 */
export const POST = mobileRoute<{ languageId: string }>(async ({ request, userId, params }) => {
  const body = await readJson(request)
  if (typeof body.title !== "string" || !body.title.trim()) throw new HttpError(400, "Title is required")

  let slug = typeof body.slug === "string" && body.slug ? body.slug : slugify(body.title)
  if (typeof body.slug !== "string") {
    const taken = new Set(
      (
        await prisma.grammarPage.findMany({
          where: { languageId: params.languageId, slug: { startsWith: slug } },
          select: { slug: true },
        })
      ).map((p) => p.slug)
    )
    const base = slug
    for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`
  }

  const last = await prisma.grammarPage.findFirst({
    where: { languageId: params.languageId },
    orderBy: { order: "desc" },
    select: { order: true },
  })

  const page = await grammarService.createPage(
    {
      title: body.title.trim(),
      slug,
      content: body.content ?? { type: "doc", content: [] },
      order: (last?.order ?? -1) + 1,
      languageId: params.languageId,
    },
    userId
  )

  await createActivity({
    type: "CREATED",
    entityType: "GRAMMAR_PAGE",
    entityId: page.id,
    languageId: page.languageId,
    userId,
    description: `Created grammar page "${page.title}" (mobile)`,
  })
  revalidateGrammarPaths(page.language.slug, page.slug)

  const { language: _language, ...rest } = page
  return NextResponse.json({ page: rest }, { status: 201 })
})
