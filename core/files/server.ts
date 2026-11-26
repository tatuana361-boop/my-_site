import { imageParser } from "./parsers/image";
import { legacyOfficeParser } from "./parsers/legacy";
import { officeParser } from "./parsers/office";
import { pdfParser } from "./parsers/pdf";
import { rtfParser } from "./parsers/rtf";
import { textParser } from "./parsers/text";
import { maxUploadBytes } from "./shared";
import { unreadable, type FileInput, type FileParser, type ParsedFile } from "./types";

export type { FileInput, FileParser, ParsedFile } from "./types";

/** Порядок важен: сначала форматы с сигнатурой, текстовый парсер — последним. */
const parsers: FileParser[] = [imageParser, pdfParser, officeParser, legacyOfficeParser, rtfParser, textParser];

/** Проверяет вложение из запроса; null — если это не файл в ожидаемом виде. */
export function readUpload(value: unknown): FileInput | null {
  if (!value || typeof value !== "object") return null;
  const { name, type, data } = value as Record<string, unknown>;
  if (typeof data !== "string" || data.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data)) return null;
  const bytes = Buffer.from(data, "base64");
  if (bytes.length === 0 || bytes.length > maxUploadBytes) return null;
  const clean = (text: unknown, max: number) =>
    typeof text === "string" ? text.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max) : "";
  return { name: clean(name, 120) || "file", type: clean(type, 100), bytes };
}

export function parseFile(file: FileInput): ParsedFile {
  for (const parser of parsers) {
    try {
      const parsed = parser.parse(file);
      if (parsed) return parsed;
    } catch (reason) {
      console.error(`File parser "${parser.id}" failed on ${file.name}`, reason);
      return unreadable(file, "файл повреждён или имеет неподдерживаемую структуру");
    }
  }
  if (file.type.startsWith("image/")) return unreadable(file, "этот формат изображения не поддерживается — нужен JPG, PNG или PDF");
  if (/^(audio|video)\//.test(file.type)) return unreadable(file, "аудио и видео консультант не воспринимает");
  return unreadable(file, "неизвестный двоичный формат");
}
