// @vitest-environment node
import { existsSync } from "node:fs"
import path from "node:path"
import { describe, expect, it, vi } from "vitest"

// lib/tokens and lib/stats/store pull in the database client; only their constants are read here.
vi.mock("@/lib/prisma", () => ({ prisma: {} }))

import { LEGAL_OPERATOR } from "../config"
import {
  getLegalDoc,
  keepLanguageInLinks,
  LEGAL_LANGUAGES,
  legalLanguageFor,
  parseLegalDoc,
  type LegalDocKind,
  type LegalLanguage,
} from "../docs"
import { PASSWORD_RESET_EXPIRY_HOURS, VERIFICATION_EXPIRY_HOURS } from "@/lib/tokens"
import { RAW_RETENTION_DAYS } from "@/lib/stats/store"

const kinds: LegalDocKind[] = ["terms", "privacy"]
/** Every document in every language: [kind, language]. */
const versions = kinds.flatMap((kind) => LEGAL_LANGUAGES.map((language) => [kind, language] as [LegalDocKind, LegalLanguage]))

/** Every Markdown link target in a document. */
function links(markdown: string): string[] {
  return [...markdown.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1])
}

function fullText(kind: LegalDocKind, language: LegalLanguage = "en"): string {
  const doc = getLegalDoc(kind, language)
  return [doc.title, doc.lead, ...doc.sections.map((s) => `${s.title}\n${s.body}`)].join("\n")
}

describe("the legal documents", () => {
  it.each(versions)("%s (%s) has a title, a lead and sections with unique ids", (kind, language) => {
    const doc = getLegalDoc(kind, language)
    expect(doc.title).not.toBe("")
    expect(doc.lead).not.toBe("")
    expect(doc.sections.length).toBeGreaterThan(5)
    const ids = doc.sections.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const section of doc.sections) expect(section.body).not.toBe("")
  })

  it.each(versions)("%s (%s) names the operator and contact address, with no placeholder left", (kind, language) => {
    const text = fullText(kind, language)
    expect(text).toContain(LEGAL_OPERATOR.name[language])
    expect(text).toContain(LEGAL_OPERATOR.email)
    expect(text).not.toMatch(/\{\{|\}\}/)
  })

  it.each(versions)("%s (%s) links only to pages and sections that exist", (kind, language) => {
    for (const target of links(fullText(kind, language))) {
      if (target.startsWith("mailto:")) {
        expect(target).toBe(`mailto:${LEGAL_OPERATOR.email}`)
        continue
      }
      const [route, anchor] = target.split("#")
      expect(route.startsWith("/"), target).toBe(true)
      expect(existsSync(path.join(process.cwd(), "app", route, "page.tsx")), `no page for ${target}`).toBe(true)
      if (anchor) {
        const linked = kinds.find((k) => `/${k}` === route)
        expect(linked, `anchor on a non-legal page: ${target}`).toBeDefined()
        expect(getLegalDoc(linked!, language).sections.map((s) => s.id)).toContain(anchor)
      }
    }
  })

  it("keeps the word generator section that the prompt and Settings link to", () => {
    const section = getLegalDoc("terms").sections.find((s) => s.id === "word-generator")
    expect(section).toBeDefined()
    // The promises the prompt summarises must stay in the binding text.
    expect(section!.body).toMatch(/on by default/i)
    expect(section!.body).toMatch(/switch it off at any time/i)
    expect(section!.body).toMatch(/private or unlisted languages/i)
    // Version 2026-12-18.2: the tools may learn from everything public, never from drafts or comments.
    expect(section!.body).toMatch(/everything that is public in public languages/)
    expect(section!.body).toMatch(/grammar pages, published articles and texts/)
    expect(section!.body).toMatch(/drafts, comments and your account details/)
    expect(section!.body).toMatch(/already learned|learned before that stays/)
  })

  it("states the real retention periods (Privacy Policy vs. code)", () => {
    const retention = getLegalDoc("privacy").sections.find((s) => s.id === "retention")!.body
    expect(retention).toContain(`${RAW_RETENTION_DAYS} days`)
    expect(retention).toContain(`${VERIFICATION_EXPIRY_HOURS} hours`)
    expect(retention).toContain(`${PASSWORD_RESET_EXPIRY_HOURS} hour`)
  })

  it.each(versions)("%s (%s) makes none of the promises the owner ruled out", (kind, language) => {
    // Owner's decision, 2026-12-18: these would be costly to take back later.
    const ruledOut = language === "en"
      ? /never sell|don't sell|not a chatbot|only inside LingoCon|other companies to train/i
      : /не продаємо|не продаватимемо|чат-бот|лише всередині LingoCon|іншим компаніям/i
    expect(fullText(kind, language)).not.toMatch(ruledOut)
  })
})

describe("the Ukrainian versions (language law No. 2704-VIII, art. 27)", () => {
  it.each(kinds)("%s has the same sections, in the same order, and the same links as the English one", (kind) => {
    const en = getLegalDoc(kind, "en")
    const uk = getLegalDoc(kind, "uk")
    expect(uk.sections.map((s) => s.id)).toEqual(en.sections.map((s) => s.id))
    expect(links(fullText(kind, "uk")).sort()).toEqual(links(fullText(kind, "en")).sort())
    // Same paragraphs and list items per section: a skipped sentence block shows up here.
    for (const [i, section] of uk.sections.entries()) {
      const blocks = (body: string) => body.split("\n").filter((line) => line.trim() !== "").length
      expect(blocks(section.body), `section ${section.id}`).toBe(blocks(en.sections[i].body))
    }
  })

  it.each(kinds)("%s says which version applies in both languages", (kind) => {
    expect(fullText(kind, "en")).toMatch(/the Ukrainian version applies to users in Ukraine/)
    expect(fullText(kind, "uk")).toMatch(/для користувачів в Україні діє українська версія/)
  })

  it("keeps the word generator promises", () => {
    const section = getLegalDoc("terms", "uk").sections.find((s) => s.id === "word-generator")!.body
    expect(section).toMatch(/увімкнено за замовчуванням/)
    expect(section).toMatch(/будь-коли можете це вимкнути/)
    expect(section).toMatch(/приватні мови та мови за посиланням/)
    expect(section).toMatch(/усе, що є публічним у публічних мовах/)
    expect(section).toMatch(/сторінки граматики, опубліковані статті й тексти/)
    expect(section).toMatch(/чернетки, коментарі й дані вашого облікового запису/)
    expect(section).toMatch(/навчилися раніше, у них залишається/)
  })

  it("states the real retention periods", () => {
    const retention = getLegalDoc("privacy", "uk").sections.find((s) => s.id === "retention")!.body
    expect(retention).toContain(`${RAW_RETENTION_DAYS} днів`)
    expect(retention).toContain(`${VERIFICATION_EXPIRY_HOURS} годин`)
    expect(retention).toContain(`${PASSWORD_RESET_EXPIRY_HOURS} годин`)
  })

  it("is the version the Ukrainian interface gets; every other interface gets English", () => {
    expect(legalLanguageFor("uk")).toBe("uk")
    for (const locale of ["en", "ru", "fr", "br"]) expect(legalLanguageFor(locale)).toBe("en")
  })

  it("keeps a chosen version in links between the documents", () => {
    const text = "[a](/terms) [b](/terms#word-generator) [c](/privacy) [d](/settings) [e](/cookies)"
    expect(keepLanguageInLinks(text, "uk", "en")).toBe(
      "[a](/terms?lang=uk) [b](/terms?lang=uk#word-generator) [c](/privacy?lang=uk) [d](/settings) [e](/cookies)"
    )
    expect(keepLanguageInLinks(text, "uk", "uk")).toBe(text)
  })
})

describe("parseLegalDoc", () => {
  it("splits the title, lead and sections", () => {
    const doc = parseLegalDoc("# Title\n\nLead text.\n\n## One {#one}\n\nBody one.\n\n## Two {#two}\n\n- a\n- b\n")
    expect(doc).toEqual({
      title: "Title",
      lead: "Lead text.",
      sections: [
        { id: "one", title: "One", body: "Body one." },
        { id: "two", title: "Two", body: "- a\n- b" },
      ],
    })
  })

  it("refuses a section heading without an id, so anchors cannot silently break", () => {
    expect(() => parseLegalDoc("# T\n\n## No id\n\nText")).toThrow(/without an \{#id\}/)
  })

  it("refuses a document without a title", () => {
    expect(() => parseLegalDoc("Just text")).toThrow(/title/)
  })
})
