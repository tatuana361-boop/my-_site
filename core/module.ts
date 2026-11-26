import type { ComponentType } from "react";
import type { MetadataRoute } from "next";
import type { Locale, Site } from "@/content";

export type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

export type RouteContext = {
  request: Request;
  params: Record<string, string>;
};

export type RateLimitRule = {
  limit: number;
  windowMs: number;
  /** "ip" — отдельный счётчик на каждый IP, "all" — общий на всех посетителей. */
  scope: "ip" | "all";
  /**
   * Не применять к адресу прокси, docker-NAT или localhost.
   * Иначе все посетители за одним адресом делят маленький лимит одного человека.
   */
  publicOnly?: boolean;
};

export type Route = {
  method: HttpMethod;
  /** Путь без префикса /api, параметры через двоеточие: "/admin/threads/:id". */
  path: string;
  auth?: "admin";
  rateLimit?: { rules: RateLimitRule[]; message: string };
  handler: (context: RouteContext) => Response | Promise<Response>;
};

export type SitemapPage = {
  path: string;
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;
  priority: number;
};

export type ServerModule = {
  id: string;
  /** Выключенный модуль не отвечает на свои роуты и не попадает в sitemap. */
  enabled?: () => boolean;
  /** SQL с CREATE ... IF NOT EXISTS: выполняется при первом открытии базы. */
  schema?: string;
  routes?: Route[];
  pages?: SitemapPage[];
};

export type SectionProps = { site: Site; locale: Locale };

export type UiModule = {
  id: string;
  /** Секции главной страницы, выводятся по возрастанию order. */
  sections?: { id: string; order: number; Component: ComponentType<SectionProps> }[];
  /** Плавающие элементы поверх всех страниц сайта (чат и т. п.). */
  widgets?: ComponentType[];
};

export function defineServerModule(module: ServerModule) {
  return module;
}

export function defineUiModule(module: UiModule) {
  return module;
}

export function isEnabled(module: ServerModule) {
  return module.enabled ? module.enabled() : true;
}
