import { extension, textResult, type FileParser } from "../types";
import { htmlText } from "../xml";

/** null — файл двоичный. UTF-8 и UTF-16 с BOM; если UTF-8 невалиден — cp1251, типичная для выгрузок из 1С и Excel. */
function decodeText(bytes: Buffer): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes.subarray(2));
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes.subarray(2));

  const sample = bytes.subarray(0, 8192);
  let control = 0;
  for (const byte of sample) {
    if (byte === 0) return null;
    if (byte < 0x09 || (byte > 0x0d && byte < 0x20)) control++;
  }
  if (control > sample.length * 0.1) return null;

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1251").decode(bytes);
  }
}

export const textParser: FileParser = {
  id: "text",
  parse(file) {
    const text = decodeText(file.bytes);
    if (text === null) return null;
    const ext = extension(file.name);
    const isHtml = ext === "html" || ext === "htm" || file.type === "text/html";
    return textResult(file, (ext || "txt").toUpperCase(), isHtml ? htmlText(text) : text);
  },
};
