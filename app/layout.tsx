/**
 * Root layout for the entire App Router tree: global styles, theme + session providers, toast host,
 * achievement listener, and service worker registration (production only — dev unregisters SWs
 * to protect Fast Refresh).
 */
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getSiteUrl } from "@/lib/seo";
import { Toaster } from "@/components/ui/sonner";
import { AchievementListener } from "@/components/achievement-listener";
import { ChunkErrorListener } from "@/components/chunk-error-listener"
import { VisitStats } from "@/components/visit-stats";
import { CookieNotice } from "@/components/cookie-notice";
import { TermsPrompt } from "@/components/legal/terms-prompt";
import { needsLegalAcceptance } from "@/lib/legal/acceptance";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "@/components/theme-provider";
import { MotionConfigProvider } from "@/components/motion-config-provider";
import { Instrument_Serif, JetBrains_Mono, Noto_Sans, Plus_Jakarta_Sans } from "next/font/google";
import localFont from "next/font/local";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { auth } from "@/auth";
import { unstable_rethrow } from "next/navigation";

const instrumentSerif = Instrument_Serif({
  weight: ["400"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  display: "swap",
  // Accent face for a few headings: fetch it when used instead of preloading it
  // on every page.
  preload: false,
});

const jetBrainsMono = JetBrains_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

// Geometric sans used by the redesigned (Aurora) landing page. Scoped via CSS var;
// existing pages keep their system-ui body font.
const plusJakarta = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

// Noto Sans — loaded for its comprehensive Unicode/IPA coverage.
// Acts as a harmonious fallback for any character not in Plus Jakarta Sans
// or JetBrains Mono, preventing the OS from substituting a mismatched
// system font that renders IPA glyphs at incorrect weight or size.
const notoSans = Noto_Sans({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-noto",
  display: "swap",
  // Fallback for glyphs the primary faces lack; the browser fetches it only when
  // such a glyph is rendered.
  preload: false,
});

// Gilroy — locally-hosted display face used for the Cyrillic locales (Russian
// and Ukrainian; includes Cyrillic). Applied via the `html[lang="free-ru"]` and
// `html[lang="uk"]` selectors in globals.css; English keeps Jakarta untouched.
// Ships the weights the UI actually uses (light → extrabold); Noto Sans remains
// the fallback for any missing glyph.
const gilroy = localFont({
  src: [
    { path: "./fonts/Gilroy-Light.ttf", weight: "300", style: "normal" },
    { path: "./fonts/Gilroy-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Gilroy-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/Gilroy-Semibold.ttf", weight: "600", style: "normal" },
    { path: "./fonts/Gilroy-Bold.ttf", weight: "700", style: "normal" },
    { path: "./fonts/Gilroy-Extrabold.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-gilroy",
  display: "swap",
  // ~500 KB of TTF used only by the Russian/Ukrainian interface. Preloading made
  // every visitor download it on every cold load; CSS fetches it on demand.
  preload: false,
});


const siteUrl = getSiteUrl();

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("seo.root")
  return {
  metadataBase: new URL(siteUrl),
  title: {
    default: t("title"),
    template: "%s | LingoCon",
  },
  description: t("description"),
  keywords: [
    // Brand keywords — helps Google associate these terms with lingocon.com
    "LingoCon", "lingocon.com", "lingocon conlang",
    // Primary target keywords
    "conlang", "conlang tools", "conlang maker", "conlang builder", "conlang creator", "conlang platform", "conlang software",
    // Constructed language variants
    "constructed language", "constructed language maker", "constructed language builder", "constructed language tools", "invented language", "artificial language", "fictional language",
    // Action-oriented
    "create a conlang", "how to create a conlang", "language creation", "language design", "language invention", "make a language online",
    // Feature keywords
    "lexicon builder", "grammar documentation", "phonology builder", "morphology tables", "IPA dictionary", "conlang dictionary", "grammar wiki", "language family tree", "interlinear glossing",
    // Community & sharing
    "conlang community", "share conlang", "conlang documentation", "public conlang",
    // Adjacent use cases
    "worldbuilding language", "worldbuilding tools", "fictional language creator", "language inventor", "linguistics documentation", "tolkien style language", "elvish language creator",
    // Free / online
    "free conlang tool", "online conlang maker", "best conlang tool 2025",
  ],
  authors: [{ name: "LingoCon", url: siteUrl }, { name: "Alexander Chepkov", url: "https://github.com/alexcircuits" }],
  creator: "Alexander Chepkov",
  publisher: "LingoCon",
  category: "Language Tools",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "LingoCon",
    title: t("ogTitle"),
    description: t("ogDescription"),
    // Open Graph image is generated by app/opengraph-image.tsx (file convention).
  },
  twitter: {
    card: "summary_large_image",
    title: t("twitterTitle"),
    description: t("twitterDescription"),
    // Twitter image is generated by app/twitter-image.tsx (file convention).
  },
  // No site-wide canonical here: every page that inherits one would point
  // Google at the home page. Pages set their own (`alternates.canonical`).
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "LingoCon",
  },
  other: {
    "google-site-verification": process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
  },
  }
}

// viewportFit "cover" makes env(safe-area-inset-*) non-zero on notched phones, so the studio
// bottom nav and lesson footer can pad around the home indicator.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [locale, messages, common, session] = await Promise.all([
    getLocale(),
    getMessages(),
    getTranslations("common"),
    // A failed lookup (e.g. the database is down) must not take down every page: without an
    // initial session the provider fetches it itself.
    auth().catch((error: unknown) => {
      // Next's own signals (dynamic rendering, redirects) are not failures: let them through.
      unstable_rethrow(error);
      console.error("[layout] session lookup failed", error);
      return undefined;
    }),
  ]);
  const skipLabel = common("skipToContent");
  const showTermsPrompt = await needsLegalAcceptance(session);

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <meta name="theme-color" content="#7c5cff" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=localStorage.getItem('palette');if(p==='classic'){document.documentElement.setAttribute('data-palette','classic');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className={`${instrumentSerif.variable} ${jetBrainsMono.variable} ${plusJakarta.variable} ${notoSans.variable} ${gilroy.variable} min-h-screen antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {/* Seeded with the server session: without it the provider fetches the session on
              mount, and that early context update makes React client-render Suspense
              boundaries still waiting for their streamed reveal (duplicated content). */}
          <SessionProvider session={session}>
            <NextIntlClientProvider messages={messages}>
              <MotionConfigProvider>
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg focus:ring-2 focus:ring-ring"
              >
                {skipLabel}
              </a>
              {children}
              <AchievementListener />
                <ChunkErrorListener />
                <VisitStats />
                <CookieNotice />
                {showTermsPrompt && <TermsPrompt />}
              <Toaster
                position="bottom-right"
                toastOptions={{
                  className: "border-border/50 bg-card shadow-soft",
                }}
              />
              </MotionConfigProvider>
            </NextIntlClientProvider>
          </SessionProvider>
        </ThemeProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                if ('${process.env.NODE_ENV}' === 'production') {
                  window.addEventListener('load', () => {
                    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch((error) => console.warn('Service worker registration failed', error));
                  });
                } else {
                  // In development mode, unregister any existing service workers
                  // to prevent them from aggressively caching Webpack HMR chunks
                  // and causing "originalFactory is undefined" errors.
                  navigator.serviceWorker.getRegistrations().then(function(registrations) {
                    for(let registration of registrations) {
                      registration.unregister();
                    }
                  });
                }
              }
            `,
          }}
        />
      </body>
    </html>
  );
}

