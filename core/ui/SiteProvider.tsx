"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Locale, Site } from "@/content";

const SiteContext = createContext<{ locale: Locale; site: Site } | null>(null);

export function SiteProvider({ locale, site, children }: { locale: Locale; site: Site; children: ReactNode }) {
  return <SiteContext.Provider value={{ locale, site }}>{children}</SiteContext.Provider>;
}

function useSiteContext() {
  const value = useContext(SiteContext);
  if (!value) throw new Error("SiteProvider is missing");
  return value;
}

export function useSite() {
  return useSiteContext().site;
}

export function useLocale() {
  return useSiteContext().locale;
}
