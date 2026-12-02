import type React from "react"
import type { Metadata } from "next"
import { Fraunces, Source_Sans_3 } from "next/font/google"
import { Analytics } from "@/components/analytics"
import { Suspense } from "react"
import { headers } from "next/headers"
import { ThemeProvider } from "@/components/theme-provider"
import { SiteFooter } from "@/components/site-footer"
import { PreferencesSync } from "@/components/preferences-sync"
import { PREFERENCES_BOOT_SCRIPT } from "@/lib/preferences"
import { LanguageProvider } from "@/components/language-provider"
import { getSiteLanguage } from "@/lib/i18n/server"
import { t } from "@/lib/i18n"
import "./globals.css"

// Variable fonts, self-hosted by next/font (no third-party request at
// runtime), latin subset only, swap so text is readable before they load.
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" })
const sourceSans = Source_Sans_3({ subsets: ["latin"], variable: "--font-source-sans", display: "swap" })

export const metadata: Metadata = {
  title: "African Neurodiversity Alliance (ANDA)",
  description:
    "Empowering neurodivergent individuals across Africa through awareness, education, and inclusive support systems.",
  keywords: "neurodiversity, autism, ADHD, dyslexia, Africa, support, education, awareness",
  authors: [{ name: "African Neurodiversity Alliance" }],
  openGraph: {
    title: "African Neurodiversity Alliance (ANDA)",
    description:
      "Empowering neurodivergent individuals across Africa through awareness, education, and inclusive support systems.",
    type: "website",
    siteName: "African Neurodiversity Alliance",
    images: [{ url: "/apple-icon.png", width: 180, height: 180, alt: "African Neurodiversity Alliance" }],
  },
  twitter: {
    card: "summary",
    title: "African Neurodiversity Alliance (ANDA)",
    description:
      "Empowering neurodivergent individuals across Africa through awareness, education, and inclusive support systems.",
    images: ["/apple-icon.png"],
  },
  generator: "v0.app",
}

export default async function RootLayout(
  {
    children,
  }: Readonly<{
    children: React.ReactNode
  }>
) {
  // Per-request CSP nonce from middleware.ts. Reading headers() also makes
  // every page render per request, which nonces require.
  const nonce = (await headers()).get("x-nonce") ?? undefined
  const lang = await getSiteLanguage()
  return (
    <html lang={lang} className={`${fraunces.variable} ${sourceSans.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies saved display preferences before first paint (no flash). */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: PREFERENCES_BOOT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:outline focus:outline-2 focus:outline-primary"
        >
          {t("nav.skip", {}, lang)}
        </a>
        <PreferencesSync />
        {/* System preference by default; the header toggle persists light/dark/system. */}
        <ThemeProvider nonce={nonce} attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <LanguageProvider lang={lang}>
            <Suspense fallback={null}>{children}</Suspense>
            <SiteFooter lang={lang} />
          </LanguageProvider>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  )
}
