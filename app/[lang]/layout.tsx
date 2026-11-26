import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { getSite, isLocale, languages, locales } from "@/content";
import { ptSans, robotoSlab } from "@/core/fonts";
import { openGraph, pageAlternates, siteUrl } from "@/core/seo";
import { Analytics } from "@/core/ui/Analytics";
import { SiteProvider } from "@/core/ui/SiteProvider";
import { SiteShell } from "@/core/ui/SiteShell";
import "../globals.css";

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> };

// dynamicParams не отключаем: иначе любой путь с точкой (/wp-login.php, /apple-touch-icon.png)
// пишет в лог NoFallbackError. Неизвестный язык отсекается через notFound() ниже.
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  themeColor: "#0B1E35",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return { metadataBase: new URL(siteUrl()) };
  const site = getSite(lang);
  const title = `${site.seo.title} | ${site.brand.name}`;

  return {
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: `%s | ${site.brand.name}` },
    description: site.seo.description,
    applicationName: site.brand.name,
    alternates: pageAlternates(lang, "/"),
    openGraph: openGraph(lang, "/", title, site.seo.description),
    twitter: {
      card: "summary_large_image",
      title,
      description: site.seo.description,
    },
    robots: { index: true, follow: true },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const site = getSite(lang);

  return (
    <html lang={languages[lang].htmlLang} className={`${ptSans.variable} ${robotoSlab.variable}`}>
      <body className="font-sans antialiased">
        <a href="#content" className="skip-link">
          {site.ui.skipLink}
        </a>
        <SiteProvider locale={lang} site={site}>
          <SiteShell>{children}</SiteShell>
        </SiteProvider>
        <Analytics />
      </body>
    </html>
  );
}
