import { DOM_GUARD_SCRIPT } from "@/lib/dom-guard";
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import { siteConfig } from "@/lib/config";
import { WebsiteJsonLd, OrganizationJsonLd } from "@/components/json-ld";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Analytics } from "@vercel/analytics/next";
import { Clarity } from "@/components/clarity";
import { IsYourTrafficReal } from "@/components/is-your-traffic-real";
import { Pulse } from "@/components/pulse";

/**
 * Brand wordmark typeface (Space Grotesk 700, latin subset, SIL OFL — license in
 * app/fonts). Self-hosted via next/font/local: no render-blocking request to
 * Google Fonts (which delayed every page's first paint), the file is preloaded,
 * and a size-matched fallback means the logo doesn't jump when it swaps in.
 */
const wordmark = localFont({
  src: "./fonts/space-grotesk-latin-700.woff2",
  weight: "700",
  style: "normal",
  display: "swap",
  variable: "--font-wordmark",
  adjustFontFallback: "Arial",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — The Organic Traffic Leaderboard`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "organic traffic leaderboard",
    "website traffic ranking",
    "SEO leaderboard",
    "organic clicks",
    "Google Search Console ranking",
    "fastest growing websites",
  ],
  applicationName: siteConfig.name,
  alternates: { canonical: "/" },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo.svg", type: "image/svg+xml" },
      { url: "/logo-120.png", type: "image/png", sizes: "120x120" },
    ],
    shortcut: "/favicon.ico",
    apple: "/logo-120.png",
  },
  openGraph: {
    type: "website",
    url: siteConfig.url,
    title: `${siteConfig.name} — The Organic Traffic Leaderboard`,
    description: siteConfig.description,
    siteName: siteConfig.name,
    // Image comes from app/opengraph-image.tsx (generated) — no static file needed.
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — The Organic Traffic Leaderboard`,
    description: siteConfig.description,
    creator: siteConfig.twitter,
    // Image comes from app/twitter-image.tsx (generated).
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  // Renders <meta name="google-site-verification"> only when a token is set
  // (via lib/config or the GOOGLE_SITE_VERIFICATION env var).
  ...(siteConfig.googleSiteVerification
    ? { verification: { google: siteConfig.googleSiteVerification } }
    : {}),
};

// clicks.page privacy analytics. Public site key (like a Plausible data-domain),
// overridable via env so it can be swapped or disabled without a code change.
const CLICKS_SITE = process.env.NEXT_PUBLIC_CLICKS_SITE || "582t4f0n6t4m";
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID?.trim() || "";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} ${wordmark.variable}`}
    >
      <head>
        {/* Google Tag Manager — off unless NEXT_PUBLIC_GTM_ID is set (e.g.
            GTM-K8FPL73Q). The container had nothing published, so it cost a
            script on every page and sent nothing; set the variable once GA4 is
            published in it. Google's snippet, verbatim, loads async. */}
        {GTM_ID && (
          <>
            <script async src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());`,
              }}
            />
          </>
        )}
        {/* clicks.page analytics — parser-inserted in <head> so its t.js reads
            data-site reliably. Loads deferred, so it never blocks rendering. */}
        {CLICKS_SITE && (
          // eslint-disable-next-line @next/next/no-sync-scripts
          <script defer src="https://clicks.page/t.js" data-site={CLICKS_SITE} />
        )}
        {/* Before React hydrates: tolerate pages edited by translate tools or
            extensions instead of crashing (see lib/dom-guard.ts). */}
        <script dangerouslySetInnerHTML={{ __html: DOM_GUARD_SCRIPT }} />
        {/* Set theme before paint to avoid a flash. Follows the visitor's saved
            choice, else their system preference (dark is the design default). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;var c=document.documentElement.classList;c.toggle('dark',d);c.toggle('light',!d);}catch(e){document.documentElement.classList.add('dark');}})();`,
          }}
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <WebsiteJsonLd />
        <OrganizationJsonLd />
        <div className="flex min-h-screen flex-col">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </div>
        <Analytics />
        {/* Ahrefs Web Analytics — lazyOnload: fetched once the page is idle, so
            it never competes with the visitor's first interactions (INP). The
            data-key is a public site key, not a secret. */}
        <Script
          id="ahrefs-analytics"
          src="https://analytics.ahrefs.com/analytics.js"
          data-key="nR8nEsmmrgMXGaUAuNEBUw"
          strategy="lazyOnload"
        />
        <Clarity />
        <IsYourTrafficReal />
        <Pulse />
      </body>
    </html>
  );
}
