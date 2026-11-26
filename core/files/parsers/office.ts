import { maxTextChars, textResult, unreadable, type FileParser } from "../types";
import { attribute, decodeEntities, odfText, ooxmlText, stripPrefixes } from "../xml";
import { isZip, openZip, type ZipArchive } from "../zip";

function byNumber(pattern: RegExp) {
  return (a: string, b: string) => Number(pattern.exec(a)?.[1]) - Number(pattern.exec(b)?.[1]);
}

function docxText(zip: ZipArchive) {
  return ooxmlText(zip.text("word/document.xml") ?? "");
}

function pptxText(zip: ZipArchive) {
  const slide = /^ppt\/slides\/slide(\d+)\.xml$/;
  const names = zip.names.filter((name) => slide.test(name)).sort(byNumber(slide));
  const parts: string[] = [];
  let length = 0;
  for (const [index, name] of names.entries()) {
    const part = `Слайд ${index + 1}:\n${ooxmlText(zip.text(name) ?? "")}`;
    parts.push(part);
    length += part.length;
    if (length > maxTextChars) break;
  }
  return parts.join("\n\n");
}

function runsText(xml: string) {
  return [...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)]
    .map((match) => decodeEntities(match[1]))
    .join("");
}

/** Колонка по ссылке вида "AB12"; больше, чем позволяет Excel (XFD), не бывает. */
function columnIndex(reference: string | undefined, fallback: number) {
  const letters = reference ? /^[A-Z]{1,3}(?=\d)/.exec(reference)?.[0] : undefined;
  if (!letters) return fallback;
  const index = [...letters].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;
  return index >= 0 && index < 16_384 ? index : fallback;
}

const maxCellsPerRow = 128;
const maxColumnGap = 8;

/** Пустые колонки между ячейками — табы, но дыра не разворачивается в десятки тысяч пустых клеток. */
function rowText(cells: { at: number; text: string }[]) {
  cells.sort((a, b) => a.at - b.at);
  let cursor = 0;
  let out = "";
  for (const cell of cells) {
    const at = Math.max(cell.at, cursor);
    const tabs = Math.min(maxColumnGap, at - cursor + (out ? 1 : 0));
    out += "\t".repeat(tabs) + cell.text;
    cursor = at + 1;
    if (out.length > 4000) break;
  }
  return out.trimEnd();
}

function xlsxText(zip: ZipArchive) {
  const shared = [...stripPrefixes(zip.text("xl/sharedStrings.xml") ?? "").matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(
    (match) => runsText(match[1]),
  );
  const targets = new Map(
    [...(zip.text("xl/_rels/workbook.xml.rels") ?? "").matchAll(/<Relationship\b[^>]*>/g)].map((match) => [
      attribute(match[0], "Id"),
      attribute(match[0], "Target"),
    ]),
  );
  const sheets = [...stripPrefixes(zip.text("xl/workbook.xml") ?? "").matchAll(/<sheet\b[^>]*>/g)].map((match) => {
    const target = targets.get(attribute(match[0], "r:id")) ?? "";
    return { name: attribute(match[0], "name") ?? "", path: target.startsWith("/") ? target.slice(1) : `xl/${target}` };
  });

  const parts: string[] = [];
  let length = 0;
  for (const sheet of sheets) {
    const xml = stripPrefixes(zip.text(sheet.path) ?? "");
    const rows: string[] = [];
    let rowLength = 0;
    for (const row of xml.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const cells: { at: number; text: string }[] = [];
      for (const cell of (row[1] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        if (cells.length >= maxCellsPerRow) break;
        const attributes = ` ${cell[1]}`;
        const inner = cell[2] ?? "";
        const value = decodeEntities(/<v>([^<]*)<\/v>/.exec(inner)?.[1] ?? "");
        const type = attribute(attributes, "t");
        const text =
          type === "s"
            ? shared[Number(value)] ?? ""
            : type === "inlineStr"
              ? runsText(inner)
              : type === "b"
                ? value === "1"
                  ? "TRUE"
                  : "FALSE"
                : value;
        cells.push({ at: columnIndex(attribute(attributes, "r"), cells.length), text });
      }
      const line = rowText(cells);
      if (!line) continue;
      rows.push(line);
      rowLength += line.length + 1;
      if (rowLength > maxTextChars) break;
    }
    const part = `Лист «${sheet.name}»:\n${rows.join("\n")}`;
    parts.push(part);
    length += part.length;
    if (length > maxTextChars) break;
  }
  return parts.join("\n\n");
}

/** Офисные форматы на основе ZIP: DOCX, XLSX, PPTX, OpenDocument; прочие ZIP — список файлов. */
export const officeParser: FileParser = {
  id: "office",
  parse(file) {
    if (!isZip(file.bytes)) return null;
    const zip = openZip(file.bytes);
    if (!zip) return unreadable(file, "архив повреждён");
    if (zip.has("word/document.xml")) return textResult(file, "DOCX", docxText(zip));
    if (zip.has("xl/workbook.xml")) return textResult(file, "XLSX", xlsxText(zip));
    if (zip.has("ppt/presentation.xml")) return textResult(file, "PPTX", pptxText(zip));
    if (zip.has("content.xml") && zip.has("mimetype")) return textResult(file, "OpenDocument", odfText(zip.text("content.xml") ?? ""));
    const files = zip.names.filter((name) => !name.endsWith("/"));
    return textResult(file, "ZIP", `Архив не распаковывается, известен только список файлов (${files.length}):\n${files.slice(0, 200).join("\n")}`);
  },
};
