const named: Record<string, string> = {
  lt: "<", gt: ">", amp: "&", quot: '"', apos: "'", nbsp: "\u00a0",
  laquo: "«", raquo: "»", bdquo: "„", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’",
  ndash: "–", mdash: "—", hellip: "…", bull: "•", middot: "·", times: "×", divide: "÷",
  deg: "°", plusmn: "±", sect: "§", para: "¶", copy: "©", reg: "®", trade: "™", euro: "€",
};

export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, body: string) => {
    if (body[0] !== "#") return named[body.toLowerCase()] ?? entity;
    const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : Number(body.slice(1));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });
}

/** <w:t>, <a:t>, <x:si> → <t>, <t>, <si>: дальше разбор не зависит от префиксов пространств имён. */
export function stripPrefixes(xml: string) {
  return xml.replace(/<(\/?)[A-Za-z][\w.-]*:/g, "<$1");
}

export function attribute(tag: string, name: string) {
  const match = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return match ? decodeEntities(match[1]) : undefined;
}

/** Текст из WordprocessingML и DrawingML (DOCX, PPTX): абзацы — переводы строк, ячейки — табуляция. */
export function ooxmlText(xml: string) {
  const clean = stripPrefixes(xml).replace(/<(Fallback|delText|instrText|pPr|rPr)\b(?:[^>]*\/>|[^>]*>[\s\S]*?<\/\1>)/g, "");
  let out = "";
  for (const match of clean.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>|<(tab|br|cr)\b[^>]*>|<\/(p|tr|tc)>/g)) {
    if (match[1] !== undefined) out += decodeEntities(match[1]);
    else if (match[2] === "tab" || match[3] === "tc") out += "\t";
    else out += "\n";
  }
  return joinCells(out);
}

/** Абзац в конце ячейки не должен разрывать строку таблицы. */
function joinCells(text: string) {
  return text.replace(/\n\t/g, "\t").replace(/\t+\n/g, "\n");
}

/** Текст из OpenDocument (ODT, ODS, ODP). */
export function odfText(xml: string) {
  return joinCells(
    decodeEntities(
      stripPrefixes(xml)
        .replace(/<(annotation|tracked-changes)\b(?:[^>]*\/>|[^>]*>[\s\S]*?<\/\1>)/g, "")
        .replace(/<s\b[^>]*\/>/g, " ")
        .replace(/<tab\b[^>]*\/>/g, "\t")
        .replace(/<line-break\b[^>]*\/>/g, "\n")
        .replace(/<\/(p|h|table-row)>/g, "\n")
        .replace(/<\/table-cell>/g, "\t")
        .replace(/<[^>]+>/g, ""),
    ),
  );
}

export function htmlText(html: string) {
  return joinCells(
    decodeEntities(
      html
        .replace(/<(script|style|head|template)\b[\s\S]*?<\/\1>/gi, "")
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<br\b[^>]*>/gi, "\n")
        .replace(/<\/(p|div|tr|li|h[1-6]|section|article|table)>/gi, "\n")
        .replace(/<\/t[dh]>/gi, "\t")
        .replace(/<[^>]+>/g, ""),
    ),
  );
}
