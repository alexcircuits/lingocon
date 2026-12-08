import { describe, expect, it } from "vitest"

import { createGrammarPageSchema, updateGrammarPageSchema } from "../grammar-page"

const create = { title: "Sounds", slug: "sounds", languageId: "lang-1", content: { type: "doc", content: [] } }
const update = { id: "page-1", languageId: "lang-1" }

describe("grammar page cover image", () => {
  it("accepts a cover uploaded to this server (a relative /uploads path)", () => {
    const imageUrl = "/uploads/images/1733400000000-3f6c2a1e-0b7d-4a8e-9c1f-2d5e8b7a9c10.webp"
    expect(createGrammarPageSchema.safeParse({ ...create, imageUrl }).success).toBe(true)
    expect(updateGrammarPageSchema.safeParse({ ...update, imageUrl }).success).toBe(true)
  })

  it("still accepts an external http(s) image and no image", () => {
    expect(updateGrammarPageSchema.safeParse({ ...update, imageUrl: "https://example.com/cover.png" }).success).toBe(true)
    expect(updateGrammarPageSchema.safeParse({ ...update, imageUrl: null }).success).toBe(true)
    expect(updateGrammarPageSchema.safeParse({ ...update }).success).toBe(true)
  })

  it("rejects anything that is neither", () => {
    expect(updateGrammarPageSchema.safeParse({ ...update, imageUrl: "javascript:alert(1)" }).success).toBe(false)
    expect(updateGrammarPageSchema.safeParse({ ...update, imageUrl: "/etc/passwd" }).success).toBe(false)
  })
})
