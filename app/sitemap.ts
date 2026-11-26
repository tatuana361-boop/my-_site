import type { MetadataRoute } from "next";
import { localePath, locales } from "@/content";
import { isEnabled } from "@/core/module";
import { pageAlternates, siteUrl } from "@/core/seo";
import { serverModules } from "@/modules/server";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const absolute = (path: string) => `${base}${path === "/" ? "" : path}`;
  const pages = serverModules.filter(isEnabled).flatMap((module) => module.pages ?? []);

  return pages.flatMap((page) =>
    locales.map((locale) => ({
      url: absolute(localePath(locale, page.path)),
      changeFrequency: page.changeFrequency,
      priority: page.priority,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(pageAlternates(locale, page.path).languages).map(([key, path]) => [key, absolute(path)]),
        ),
      },
    })),
  );
}
