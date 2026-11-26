import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale } from "@/content/locales";

// Русская версия живёт без префикса: "/privacy" внутри отдаётся как "/ru/privacy",
// а явный "/ru/..." перенаправляется на адрес без префикса, чтобы не было дублей.
// Случайный знак: внутренняя перезапись на /ru не должна снова попасть в редирект.
// Секрет известен только этому процессу, поэтому клиент не может подделать заголовок.
const rewriteMark = "x-fp-locale";
const rewriteSecret = crypto.randomUUID();

function rewriteToken(pathname: string) {
  return `${rewriteSecret}:${pathname}`;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (request.headers.get(rewriteMark) === rewriteToken(pathname)) return NextResponse.next();

  const first = pathname.split("/")[1];

  if (first === defaultLocale) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(defaultLocale.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  if (first === "kk" || first === "en") return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
  const headers = new Headers(request.headers);
  headers.set(rewriteMark, rewriteToken(url.pathname));
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = {
  matcher: [
    "/((?!(?:api|admin|_next|icon)(?:/|$)|robots\\.txt$|sitemap\\.xml$|(?:.*/)?opengraph-image(?:/|$)|.*\\..*).*)",
  ],
};
