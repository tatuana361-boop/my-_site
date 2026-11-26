type Bucket = { count: number; reset: number };

const maxKeys = 2000;

export function createLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, Bucket>();

  function prune(now: number) {
    for (const [item, value] of hits) if (now > value.reset) hits.delete(item);
  }

  function current(key: string, now: number) {
    if (hits.size > 500) prune(now);
    const entry = hits.get(key);
    return entry && now <= entry.reset ? entry : undefined;
  }

  return {
    /** Засчитывает попытку и возвращает true, если лимит превышен. */
    hit(key: string) {
      const now = Date.now();
      const entry = current(key, now);
      if (!entry) {
        if (hits.size >= maxKeys) prune(now);
        if (hits.size >= maxKeys) return true;
        hits.set(key, { count: 1, reset: now + windowMs });
        return limit < 1;
      }
      entry.count += 1;
      return entry.count > limit;
    },
    /** Проверяет лимит, не засчитывая попытку. */
    blocked(key: string) {
      const entry = current(key, Date.now());
      return Boolean(entry && entry.count >= limit);
    },
  };
}

function normalizeIp(value: string) {
  let ip = value.trim();
  if (ip.startsWith("[") && ip.endsWith("]")) ip = ip.slice(1, -1);
  const mapped = ip.toLowerCase().startsWith("::ffff:") ? ip.slice(7) : ip;
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(mapped)) {
    return mapped.split(".").every((part) => Number(part) <= 255) ? mapped : "";
  }
  if (/^[0-9a-f:]{2,39}$/i.test(ip) && ip.includes(":")) return ip.toLowerCase();
  return "";
}

/**
 * Последний адрес в X-Forwarded-For. Без TRUST_PROXY клиентский заголовок снимает
 * core/trust-proxy.cjs, и Next подставляет адрес сокета. С TRUST_PROXY=1 последнее
 * значение должен дописывать свой прокси — это и есть посетитель.
 */
export function clientIp(request: Request) {
  const last = request.headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .at(-1);
  return (last && normalizeIp(last)) || "local";
}

/** Адрес прокси, docker-NAT или localhost: за ним сидит не один посетитель. */
export function isSharedAddress(ip: string) {
  if (ip === "local" || ip === "127.0.0.1" || ip === "::1") return true;
  const parts = ip.split(".");
  if (parts.length === 4) {
    const a = Number(parts[0]);
    const b = Number(parts[1]);
    if (a === 10 || a === 127) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  return ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:");
}
