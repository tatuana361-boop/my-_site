import { en } from "./en";
import { kk } from "./kk";
import type { Locale } from "./locales";
import { privacyEn } from "./privacy/en";
import { privacyKk } from "./privacy/kk";
import { privacyRu } from "./privacy/ru";
import { ru } from "./ru";

export * from "./locales";
export { brand, contacts } from "./shared";
export type { ServiceItem, Site } from "./ru";
export type { PrivacyDocument } from "./privacy/types";

const sites = { ru, kk, en };
const privacy = { ru: privacyRu, kk: privacyKk, en: privacyEn };

export function getSite(locale: Locale) {
  return sites[locale];
}

export function getPrivacy(locale: Locale) {
  return privacy[locale];
}
