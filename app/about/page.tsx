import Link from "next/link"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { ArrowUpRight } from "lucide-react"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { JsonLd } from "@/components/json-ld"
import { Badge } from "@/components/ui/badge"
import { auth } from "@/auth"
import { breadcrumbJsonLd, getSiteUrl } from "@/lib/seo"
import { TOOLS_WE_USE } from "@/lib/tools-we-use"

const GITHUB_URL = "https://github.com/alexcircuits/lingocon"
const OPEN_COLLECTIVE_URL = "https://opencollective.com/lingocon"

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("about")
    const url = `${getSiteUrl()}/about`
    return {
        title: t("metaTitle"),
        description: t("metaDescription"),
        alternates: { canonical: url },
        openGraph: {
            title: `${t("title")} | LingoCon`,
            description: t("metaDescription"),
            url,
            type: "website",
        },
    }
}

export default async function AboutPage() {
    const session = await auth()
    const isDevMode = process.env.DEV_MODE === "true"
    const [t, tTools] = await Promise.all([getTranslations("about"), getTranslations("toolsWeUse")])
    const siteUrl = getSiteUrl()

    const user = session?.user ? {
        id: session.user.id!,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
    } : null

    // Describes this page and the tools it cites. `mentions` (not `parentOrganization`
    // or `sameAs`): LingoCon uses these products, it is not the same entity as them.
    const aboutPageJsonLd = {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        name: t("title"),
        url: `${siteUrl}/about`,
        description: t("metaDescription"),
        about: {
            "@type": "Organization",
            name: "LingoCon",
            url: siteUrl,
            logo: `${siteUrl}/icons/icon-512.png`,
            founder: { "@type": "Person", name: "Alexander Chepkov", url: "https://github.com/alexcircuits" },
            sameAs: ["https://discord.gg/EaVRggatDQ", GITHUB_URL, OPEN_COLLECTIVE_URL],
        },
        mentions: TOOLS_WE_USE.map((tool) => ({
            "@type": "SoftwareApplication",
            name: tool.name,
            url: tool.url,
            applicationCategory: "BusinessApplication",
            description: tTools(`${tool.id}.long`),
        })),
    }

    const link = "text-primary underline underline-offset-4"

    return (
        <main id="main-content" tabIndex={-1} className="min-h-screen bg-background text-foreground overflow-x-hidden flex flex-col">
            <JsonLd data={aboutPageJsonLd} />
            <JsonLd data={breadcrumbJsonLd([{ name: t("breadcrumbHome"), path: "/" }, { name: t("title"), path: "/about" }])} />
            <Navbar user={user} isDevMode={isDevMode} />

            <article className="container mx-auto max-w-3xl px-4 pt-32 pb-20 md:pt-40 flex-1 space-y-12">
                <header className="space-y-4">
                    <Badge variant="outline" className="px-3 py-1 font-mono tracking-wide border-primary/20 bg-primary/5 text-primary rounded-full">
                        {t("eyebrow")}
                    </Badge>
                    <h1 className="text-4xl md:text-5xl font-serif font-medium tracking-tight">{t("title")}</h1>
                    <p className="text-lg text-muted-foreground leading-relaxed">{t("intro")}</p>
                </header>

                <section aria-labelledby="who-heading" className="space-y-4">
                    <h2 id="who-heading" className="text-2xl font-serif">{t("whoTitle")}</h2>
                    <p className="text-muted-foreground leading-relaxed">{t("who")}</p>
                </section>

                <section aria-labelledby="funding-heading" className="space-y-4">
                    <h2 id="funding-heading" className="text-2xl font-serif">{t("fundingTitle")}</h2>
                    <p className="text-muted-foreground leading-relaxed">
                        {t.rich("funding", {
                            link: (chunks) => <a href={OPEN_COLLECTIVE_URL} className={link}>{chunks}</a>,
                        })}
                    </p>
                </section>

                <section aria-labelledby="open-heading" className="space-y-4">
                    <h2 id="open-heading" className="text-2xl font-serif">{t("openTitle")}</h2>
                    <p className="text-muted-foreground leading-relaxed">
                        {t.rich("open", {
                            github: (chunks) => <a href={GITHUB_URL} className={link}>{chunks}</a>,
                            contribute: (chunks) => <Link href="/contributions" className={link}>{chunks}</Link>,
                        })}
                    </p>
                </section>

                {/* Editorial links to the tools we use: followed on purpose (see lib/tools-we-use.ts). */}
                <section aria-labelledby="tools-heading" className="space-y-6">
                    <div className="space-y-2">
                        <h2 id="tools-heading" className="text-2xl font-serif">{t("toolsTitle")}</h2>
                        <p className="text-muted-foreground leading-relaxed">{t("toolsIntro")}</p>
                    </div>
                    <ul className="grid gap-4 sm:grid-cols-3">
                        {TOOLS_WE_USE.map((tool) => (
                            <li key={tool.id} className="rounded-xl border border-border/60 p-5 space-y-2">
                                <h3 className="font-semibold">
                                    <a href={tool.url} className="inline-flex items-center gap-1 hover:text-primary transition-colors">
                                        {tool.name}
                                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                                    </a>
                                </h3>
                                <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground">{tTools(`${tool.id}.short`)}</p>
                                <p className="text-sm text-muted-foreground leading-relaxed">{tTools(`${tool.id}.long`)}</p>
                            </li>
                        ))}
                    </ul>
                </section>

                <section aria-labelledby="contact-heading" className="space-y-4">
                    <h2 id="contact-heading" className="text-2xl font-serif">{t("contactTitle")}</h2>
                    <p className="text-muted-foreground leading-relaxed">
                        {t.rich("contact", {
                            link: (chunks) => <Link href="/contact" className={link}>{chunks}</Link>,
                        })}
                    </p>
                </section>
            </article>

            <Footer />
        </main>
    )
}
