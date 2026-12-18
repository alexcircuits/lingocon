import Link from "next/link"
import { getFormatter, getLocale, getTranslations } from "next-intl/server"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Badge } from "@/components/ui/badge"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { LEGAL_UPDATED } from "@/lib/legal/config"
import { cn } from "@/lib/utils"
import {
  getLegalDoc,
  isLegalLanguage,
  LEGAL_LANGUAGES,
  legalLanguageFor,
  keepLanguageInLinks,
  type LegalDocKind,
  type LegalLanguage,
} from "@/lib/legal/docs"
import { LegalMarkdown } from "./legal-markdown"
import { WordGeneratorSwitch } from "./word-generator-switch"

/** The section of the Terms that holds the word generator switch. */
export const WORD_GENERATOR_SECTION = "word-generator"

/** Each document language, named in that language, for the version links. */
const LANGUAGE_NAMES: Record<LegalLanguage, string> = { en: "English", uk: "Українська" }

/** The current user's word generator choice; null when signed out (or the lookup fails). */
async function wordGeneratorChoice(userId: string | undefined): Promise<boolean | null> {
  if (!userId) return null
  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { wordGeneratorOptOut: true } })
    return user ? !user.wordGeneratorOptOut : null
  } catch (error) {
    console.error("[legal] word generator choice lookup failed", error)
    return null
  }
}

export async function LegalDocumentPage({
  kind,
  requestedLanguage,
}: {
  kind: LegalDocKind
  /** `?lang=` from the URL: lets anyone read the other version, whatever their interface. */
  requestedLanguage?: string | string[]
}) {
  const session = await auth()
  const isDevMode = process.env.DEV_MODE === "true"
  const [t, format, locale] = await Promise.all([getTranslations("legal"), getFormatter(), getLocale()])
  const defaultLanguage = legalLanguageFor(locale)
  const language = isLegalLanguage(requestedLanguage) ? requestedLanguage : defaultLanguage
  const doc = getLegalDoc(kind, language)
  const markdown = (text: string) => keepLanguageInLinks(text, language, defaultLanguage)
  const userId = session?.user?.id
  const allowWordGenerator = kind === "terms" ? await wordGeneratorChoice(userId) : null

  const user = session?.user ? {
    id: session.user.id!,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image,
  } : null

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-background text-foreground overflow-x-hidden flex flex-col">
      <Navbar user={user} isDevMode={isDevMode} />

      <article className="container mx-auto max-w-3xl px-4 pt-32 pb-20 md:pt-40 flex-1 space-y-12">
        {/* The document text can differ from the interface language: lang keeps screen readers right. */}
        <header className="space-y-4">
          <Badge variant="outline" className="px-3 py-1 font-mono tracking-wide border-primary/20 bg-primary/5 text-primary rounded-full">
            {t("eyebrow")}
          </Badge>
          <h1 lang={language} className="text-4xl md:text-5xl font-serif font-medium tracking-tight">{doc.title}</h1>
          <div lang={language} className="text-lg [&_p]:text-lg">
            <LegalMarkdown content={markdown(doc.lead)} />
          </div>
          <p className="text-sm text-muted-foreground">
            {t("updated", { date: format.dateTime(LEGAL_UPDATED, { dateStyle: "long", timeZone: "UTC" }) })}
          </p>
          <nav aria-label={t("versions")} className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {LEGAL_LANGUAGES.map((code) => (
              <a
                key={code}
                href={`?lang=${code}`}
                lang={code}
                hrefLang={code}
                aria-current={code === language ? "page" : undefined}
                className={cn(
                  "underline-offset-4",
                  code === language ? "font-medium text-foreground" : "text-primary underline hover:no-underline"
                )}
              >
                {LANGUAGE_NAMES[code]}
              </a>
            ))}
          </nav>
          {!isLegalLanguage(locale) && <p className="text-sm text-muted-foreground">{t("languagesNote")}</p>}
        </header>

        <nav aria-labelledby="legal-toc-heading" className="rounded-xl border border-border/60 p-5">
          <h2 id="legal-toc-heading" className="text-sm font-medium text-muted-foreground mb-3">{t("onThisPage")}</h2>
          <ol lang={language} className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            {doc.sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="hover:text-primary hover:underline underline-offset-4">{section.title}</a>
              </li>
            ))}
          </ol>
        </nav>

        {doc.sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`${section.id}-heading`} className="space-y-4 scroll-mt-28">
            <h2 lang={language} id={`${section.id}-heading`} className="text-2xl font-serif">{section.title}</h2>
            <div lang={language}><LegalMarkdown content={markdown(section.body)} /></div>
            {kind === "terms" && section.id === WORD_GENERATOR_SECTION && (
              allowWordGenerator === null ? (
                <p className="text-sm text-muted-foreground">
                  {t.rich("wordGenerator.signIn", {
                    link: (chunks) => (
                      <Link href={`/login?callbackUrl=${encodeURIComponent(`/terms#${WORD_GENERATOR_SECTION}`)}`} className="text-primary underline underline-offset-4">
                        {chunks}
                      </Link>
                    ),
                  })}
                </p>
              ) : (
                <WordGeneratorSwitch initialAllowed={allowWordGenerator} />
              )
            )}
          </section>
        ))}
      </article>

      <Footer />
    </main>
  )
}
