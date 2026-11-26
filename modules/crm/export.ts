const filters = ["all", "new", "chat", "lead"] as const;
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type RegistryFilter = (typeof filters)[number];

export type RegistryRequest = {
  filter: RegistryFilter;
  query: string;
  ids: string[];
  total: number;
};

export function parseRegistryRequest(body: Record<string, unknown> | null): RegistryRequest | string {
  if (!body) return "Некорректный запрос.";
  if (typeof body.filter !== "string" || !filters.includes(body.filter as RegistryFilter)) return "Некорректный запрос.";
  if (typeof body.query !== "string" || !Array.isArray(body.ids)) return "Некорректный запрос.";
  if (body.ids.length === 0) return "Нет записей для выгрузки.";
  if (body.ids.length > 500) return "Слишком много записей. Сузьте поиск: за один раз не больше 500.";

  const ids: string[] = [];
  const seen = new Set<string>();
  for (const id of body.ids) {
    if (typeof id !== "string" || !idPattern.test(id)) return "Некорректный запрос.";
    const key = id.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    ids.push(key);
  }
  if (ids.length === 0) return "Нет записей для выгрузки.";

  const query = body.query.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 200);
  let total = ids.length;
  if (typeof body.total === "number" && Number.isInteger(body.total) && body.total >= ids.length && body.total <= 10000) {
    total = body.total;
  }

  return { filter: body.filter as RegistryFilter, query, ids, total };
}

export function pdfAttachment(bytes: Uint8Array, filename: string) {
  const body = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(body).set(bytes);
  return new Response(body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
