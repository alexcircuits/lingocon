import { getTranslations } from "next-intl/server"
import { getSiteUrl } from "@/lib/seo"
import { LegalDocumentPage } from "@/components/legal/legal-document-page"

export async function generateMetadata() {
  const t = await getTranslations("legal")
  return {
    title: t("privacyMetaTitle"),
    description: t("privacyMetaDescription"),
    alternates: { canonical: `${getSiteUrl()}/privacy` },
  }
}

export default async function PrivacyPage({ searchParams }: { searchParams: Promise<{ lang?: string | string[] }> }) {
  const { lang } = await searchParams
  return <LegalDocumentPage kind="privacy" requestedLanguage={lang} />
}
