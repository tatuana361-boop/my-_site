export type FileInput = { name: string; type: string; bytes: Buffer };

/** Результат разбора файла в виде, пригодном для передачи ИИ. */
export type ParsedFile =
  | { kind: "image"; name: string; dataUrl: string }
  | { kind: "pdf"; name: string; dataUrl: string }
  | { kind: "text"; name: string; format: string; text: string; truncated: boolean }
  | { kind: "unreadable"; name: string; type: string; size: number; reason: string };

/** Парсер возвращает null, если файл не его формата, — тогда пробуется следующий. */
export type FileParser = { id: string; parse: (file: FileInput) => ParsedFile | null };

export const maxTextChars = 20_000;

export function unreadable(file: FileInput, reason: string): ParsedFile {
  return { kind: "unreadable", name: file.name, type: file.type, size: file.bytes.length, reason };
}

export function textResult(file: FileInput, format: string, raw: string): ParsedFile {
  const text = raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/[ \u00a0]+/g, " ")
    .replace(/ +$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!text) return unreadable(file, "в файле не найден текст (если это скан, пришлите его как изображение или PDF)");
  const truncated = text.length > maxTextChars;
  return { kind: "text", name: file.name, format, text: truncated ? text.slice(0, maxTextChars) : text, truncated };
}

export function extension(name: string) {
  const match = /\.([a-z0-9]{1,8})$/i.exec(name);
  return match ? match[1].toLowerCase() : "";
}
