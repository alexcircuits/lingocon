import { getTranslations } from "next-intl/server"
import { getSiteUrl } from "@/lib/seo"
import { LegalDocumentPage } from "@/components/legal/legal-document-page"

export async function generateMetadata() {
  const t = await getTranslations("legal")
  return {
    title: t("termsMetaTitle"),
    description: t("termsMetaDescription"),
    alternates: { canonical: `${getSiteUrl()}/terms` },
  }
}

export default async function TermsPage({ searchParams }: { searchParams: Promise<{ lang?: string | string[] }> }) {
  const { lang } = await searchParams
  return <LegalDocumentPage kind="terms" requestedLanguage={lang} />
}
