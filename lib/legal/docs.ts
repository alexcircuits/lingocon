import { LEGAL_OPERATOR } from "./config"
import termsEn from "./content/terms.en"
import privacyEn from "./content/privacy.en"
import termsUk from "./content/terms.uk"
import privacyUk from "./content/privacy.uk"

export type LegalDocKind = "terms" | "privacy"

/**
 * The languages the documents exist in. Ukrainian is required by Ukrainian language law
 * (No. 2704-VIII, art. 27: a state-language version no smaller than the others); every other
 * interface shows the English text.
 */
export const LEGAL_LANGUAGES = ["en", "uk"] as const
export type LegalLanguage = (typeof LEGAL_LANGUAGES)[number]

export function isLegalLanguage(value: unknown): value is LegalLanguage {
  return typeof value === "string" && (LEGAL_LANGUAGES as readonly string[]).includes(value)
}

/** The document language for an interface locale: Ukrainian for the Ukrainian interface. */
export function legalLanguageFor(locale: string): LegalLanguage {
  return locale === "uk" ? "uk" : "en"
}

/**
 * When the reader picked a version other than their interface's default (`?lang=`), links between
 * the documents keep that version: `/terms#x` → `/terms?lang=uk#x`.
 */
export function keepLanguageInLinks(markdown: string, language: LegalLanguage, defaultLanguage: LegalLanguage): string {
  if (language === defaultLanguage) return markdown
  return markdown.replace(/\]\(\/(terms|privacy)(?=[#)])/g, `](/$1?lang=${language}`)
}

export interface LegalSection {
  /** Stable anchor that links depend on (e.g. `word-generator`). */
  id: string
  title: string
  /** Markdown body of the section, without its heading. */
  body: string
}

export interface LegalDoc {
  title: string
  /** Markdown before the first section. */
  lead: string
  sections: LegalSection[]
}

export const LEGAL_SOURCES: Record<LegalLanguage, Record<LegalDocKind, string>> = {
  en: { terms: termsEn, privacy: privacyEn },
  uk: { terms: termsUk, privacy: privacyUk },
}

const SECTION_HEADING = /^##\s+(.+?)\s*\{#([a-z0-9-]+)\}\s*$/

/** Fills `{{operatorName}}` and `{{email}}`, so the operator's details live in one place. */
export function fillPlaceholders(text: string, language: LegalLanguage = "en"): string {
  return text
    .replaceAll("{{operatorName}}", LEGAL_OPERATOR.name[language])
    .replaceAll("{{email}}", LEGAL_OPERATOR.email)
}

/**
 * Splits a document into its title, lead and `## Heading {#id}` sections. Throws on a section
 * heading without an id: links such as /terms#word-generator must never silently break.
 */
export function parseLegalDoc(source: string, language: LegalLanguage = "en"): LegalDoc {
  const lines = fillPlaceholders(source, language).replace(/\r\n/g, "\n").trim().split("\n")
  const first = lines.shift() ?? ""
  if (!first.startsWith("# ")) throw new Error("A legal document must start with a `# ` title")
  const title = first.slice(2).trim()

  const lead: string[] = []
  const sections: LegalSection[] = []
  for (const line of lines) {
    if (line.startsWith("## ")) {
      const match = SECTION_HEADING.exec(line)
      if (!match) throw new Error(`Legal section heading without an {#id}: ${line}`)
      sections.push({ id: match[2], title: match[1], body: "" })
    } else if (sections.length === 0) {
      lead.push(line)
    } else {
      sections[sections.length - 1].body += `${line}\n`
    }
  }
  return {
    title,
    lead: lead.join("\n").trim(),
    sections: sections.map((s) => ({ ...s, body: s.body.trim() })),
  }
}

export function getLegalDoc(kind: LegalDocKind, language: LegalLanguage = "en"): LegalDoc {
  return parseLegalDoc(LEGAL_SOURCES[language][kind], language)
}
