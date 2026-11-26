import { isAdmin, unauthorized } from "@/core/auth";
import { fail } from "@/core/http";
import { isEnabled, type RateLimitRule, type Route } from "@/core/module";
import { clientIp, createLimiter, isSharedAddress } from "@/core/rate-limit";
import { serverModules } from "@/modules/server";

type Limiter = ReturnType<typeof createLimiter>;

const limiters = new WeakMap<RateLimitRule, Limiter>();

function limiterFor(rule: RateLimitRule) {
  let limiter = limiters.get(rule);
  if (!limiter) {
    limiter = createLimiter(rule.limit, rule.windowMs);
    limiters.set(rule, limiter);
  }
  return limiter;
}

function matchPath(pattern: string, segments: string[]) {
  const parts = pattern.split("/").filter(Boolean);
  if (parts.length !== segments.length) return null;

  const params: Record<string, string> = {};
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index];
    if (part.startsWith(":")) params[part.slice(1)] = segments[index];
    else if (part !== segments[index]) return null;
  }
  return params;
}

function apiSegments(request: Request) {
  const { pathname } = new URL(request.url);
  return pathname
    .replace(/^\/api(?=\/|$)/, "")
    .split("/")
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));
}

function findRoute(request: Request) {
  let segments: string[];
  try {
    segments = apiSegments(request);
  } catch {
    return { route: null, params: {}, pathExists: false };
  }

  let pathExists = false;
  for (const module of serverModules) {
    if (!isEnabled(module)) continue;
    for (const route of module.routes ?? []) {
      const params = matchPath(route.path, segments);
      if (!params) continue;
      pathExists = true;
      if (route.method === request.method) return { route, params, pathExists };
    }
  }
  return { route: null, params: {}, pathExists };
}

function rateLimited(route: Route, request: Request) {
  if (!route.rateLimit) return false;
  const ip = clientIp(request);
  const shared = isSharedAddress(ip);
  const rules = route.rateLimit.rules.filter((rule) => !(rule.publicOnly && shared));
  const globalRule = rules.find((rule) => rule.scope === "all");
  if (globalRule && limiterFor(globalRule).blocked("all")) return true;
  for (const rule of rules) {
    if (limiterFor(rule).hit(rule.scope === "ip" ? ip : "all")) return true;
  }
  return false;
}

export async function handle(request: Request) {
  const { route, params, pathExists } = findRoute(request);
  if (!route) {
    return pathExists ? fail(405, "Метод не поддерживается.") : fail(404, "Не найдено.");
  }

  if (route.auth === "admin" && !(await isAdmin())) return unauthorized();
  if (rateLimited(route, request)) return fail(429, route.rateLimit!.message);

  return route.handler({ request, params });
}
