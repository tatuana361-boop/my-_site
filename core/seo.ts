import { defaultLocale, getSite, localePath, locales, type Locale, type Site } from "@/content";

export function siteUrl() {
  const url = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  return url || "http://localhost:3000";
}

/** canonical и hreflang-ссылки на все языковые версии страницы. */
export function pageAlternates(locale: Locale, path: string) {
  const languages: Record<string, string> = Object.fromEntries(
    locales.map((item) => [item, localePath(item, path)]),
  );
  languages["x-default"] = localePath(defaultLocale, path);
  return { canonical: localePath(locale, path), languages };
}

/**
 * Картинка из app/[lang]/opengraph-image.tsx. Next подставляет её сам, но только пока страница
 * не задаёт свой openGraph. Русская версия тоже лежит под /ru: middleware этот путь не трогает.
 */
export function ogImage(locale: Locale) {
  return { url: `/${locale}/opengraph-image`, width: 1200, height: 630, alt: "FORENSIC PARTNER — Forensic & Anti-Fraud Advisory" };
}

/** Open Graph страницы. Next не объединяет openGraph родителя и страницы, поэтому собираем целиком. */
export function openGraph(locale: Locale, path: string, title: string, description: string) {
  const site = getSite(locale);
  return {
    type: "website" as const,
    locale: site.seo.ogLocale,
    alternateLocale: locales.filter((item) => item !== locale).map((item) => getSite(item).seo.ogLocale),
    siteName: site.brand.name,
    title,
    description,
    url: pageAlternates(locale, path).canonical,
  };
}

export function jsonLd(site: Site, locale: Locale) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: site.brand.name,
    description: site.seo.description,
    inLanguage: locale,
    areaServed: {
      "@type": "Country",
      name: "Kazakhstan",
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: site.seo.locality,
      addressCountry: "KZ",
    },
    url: `${siteUrl()}${localePath(locale, "/") === "/" ? "" : localePath(locale, "/")}`,
    founder: {
      "@type": "Person",
      name: site.specialist.name,
      jobTitle: "Forensic Manager",
    },
  };

  if (!site.contacts.phoneDisplay.includes("[")) {
    data.telephone = `+${site.contacts.phoneDigits}`;
  }
  if (site.contacts.email.includes("@")) {
    data.email = site.contacts.email;
  }

  return data;
}
