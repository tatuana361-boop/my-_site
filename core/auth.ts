import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "@/core/db";
import { passwordStamp } from "@/core/password";

export const ADMIN_COOKIE = "fp_admin";
export { MIN_ADMIN_PASSWORD, adminPasswordConfigured, passwordMatches } from "@/core/password";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createAdminSession() {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + SESSION_MS;
  const db = getDb();
  db.prepare(`DELETE FROM sessions WHERE expires_at < ?`).run(Date.now());
  db.prepare(`INSERT INTO sessions (token_hash, expires_at, auth_stamp) VALUES (?, ?, ?)`).run(
    hashToken(token),
    expiresAt,
    passwordStamp(),
  );
  return { token, maxAge: Math.floor(SESSION_MS / 1000) };
}

export function readAdminSession(token: string | undefined) {
  if (!token) return null;

  const tokenHash = hashToken(token);
  const row = getDb().prepare(`SELECT expires_at, auth_stamp FROM sessions WHERE token_hash = ?`).get(tokenHash) as
    | { expires_at: number; auth_stamp: string }
    | undefined;

  if (!row || row.expires_at < Date.now() || row.auth_stamp !== passwordStamp()) {
    if (row) getDb().prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
    return null;
  }

  return { expiresAt: row.expires_at };
}

export function destroyAdminSession(token: string | undefined) {
  if (!token) return;
  getDb().prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(hashToken(token));
}

// Secure ставим по протоколу самого запроса. X-Forwarded-Proto учитывается только
// если TRUST_PROXY=1, и тогда берётся последнее значение — его выставляет свой прокси.
function isHttps(request: Request) {
  if (process.env.TRUST_PROXY === "1") {
    const forwarded = request.headers
      .get("x-forwarded-proto")
      ?.split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .at(-1);
    if (forwarded) return forwarded === "https";
  }
  return new URL(request.url).protocol === "https:";
}

export function applyAdminCookie(request: Request, response: NextResponse, token: string, maxAge: number) {
  response.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps(request),
    path: "/",
    maxAge,
  });
}

export function clearAdminCookie(request: Request, response: NextResponse) {
  response.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps(request),
    path: "/",
    maxAge: 0,
  });
}

export async function isAdmin() {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  return Boolean(readAdminSession(token));
}

export async function adminToken() {
  return (await cookies()).get(ADMIN_COOKIE)?.value;
}

export function unauthorized() {
  return NextResponse.json({ ok: false, error: "Нужно войти." }, { status: 401 });
}
