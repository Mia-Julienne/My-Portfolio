import type { Metadata, Viewport } from "next";
import { AccessibilityControl } from "@/components/accessibility-control";
import { BackgroundAtmosphere } from "@/components/background-atmosphere";
import { LanguageProvider } from "@/components/language-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ScrollRevealObserver } from "@/components/scroll-reveal-observer";
import { ThemeProvider } from "@/components/theme-provider";
import { StructuredData } from "@/components/structured-data";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { ScrollToTop } from "@/components/scroll-to-top";
import { preferenceBootstrapScript } from "@/lib/preference-bootstrap";
import { getSiteOrigin } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { createSiteStructuredData } from "@/lib/structured-data";
import "./globals.css";

const siteOrigin = getSiteOrigin();

export const metadata: Metadata = {
  ...(siteOrigin ? { metadataBase: new URL(siteOrigin) } : {}),
  title: {
    default: siteConfig.metadata.title,
    template: `%s | ${siteConfig.brand.name}`,
  },
  description: siteConfig.metadata.description,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [{ url: "/brand/mias-services-icon.png", type: "image/png" }],
    apple: [{ url: "/brand/mias-services-icon.png", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#15121A" },
    { media: "(prefers-color-scheme: light)", color: "#F7F2ED" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <StructuredData data={createSiteStructuredData()} />
        <script
          id="portfolio-preference-bootstrap"
          dangerouslySetInnerHTML={{ __html: preferenceBootstrapScript }}
        />
      </head>
      <body>
        <BackgroundAtmosphere />
        <LanguageProvider>
          <ThemeProvider>
            <ScrollRevealObserver />
            <SiteHeader />
            <main className="site-main" id="main-content" tabIndex={-1}>
              {children}
            </main>
            <SiteFooter />
            <WhatsAppButton />
            <ScrollToTop />
            <AccessibilityControl />
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
