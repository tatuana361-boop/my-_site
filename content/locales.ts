export const locales = ["ru", "kk", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ru";

/** Подписи кнопок переключателя и атрибут lang для каждой версии. */
export const languages: Record<Locale, { short: string; name: string; htmlLang: string }> = {
  kk: { short: "ҚАЗ", name: "Қазақша", htmlLang: "kk" },
  ru: { short: "РУС", name: "Русский", htmlLang: "ru" },
  en: { short: "ENG", name: "English", htmlLang: "en" },
};
export const switcherOrder: Locale[] = ["kk", "ru", "en"];

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/** Адрес страницы на нужном языке: русский — без префикса, остальные — /kk, /en. */
export function localePath(locale: Locale, path = "/") {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (locale === defaultLocale) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

/** Убирает языковой префикс из адреса: /kk/privacy → /privacy. */
export function stripLocale(pathname: string) {
  const match = pathname.match(/^\/(kk|en|ru)(?=\/|$)/);
  const rest = match ? pathname.slice(match[0].length) : pathname;
  return rest || "/";
}
