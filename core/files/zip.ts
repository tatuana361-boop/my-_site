import { inflateRawSync } from "node:zlib";

/** Одна запись и весь архив вместе. Чат всё равно оставляет из текста 20 тысяч символов. */
const maxEntryBytes = 8 * 1024 * 1024;
const maxTotalBytes = 16 * 1024 * 1024;

export type ZipArchive = { names: string[]; has: (name: string) => boolean; text: (name: string) => string | null };

export function isZip(bytes: Buffer) {
  return bytes.length >= 4 && bytes.readUInt32LE(0) === 0x04034b50;
}

/** Минимальный ZIP-ридер по центральному каталогу: методы stored и deflate, без ZIP64 и шифрования. */
export function openZip(bytes: Buffer): ZipArchive | null {
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65_557); i--) {
    if (bytes.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) return null;

  const count = bytes.readUInt16LE(end + 10);
  let offset = bytes.readUInt32LE(end + 16);
  const entries = new Map<string, { method: number; flags: number; size: number; local: number }>();

  for (let i = 0; i < count; i++) {
    if (offset + 46 > bytes.length || bytes.readUInt32LE(offset) !== 0x02014b50) return null;
    const flags = bytes.readUInt16LE(offset + 8);
    const method = bytes.readUInt16LE(offset + 10);
    const size = bytes.readUInt32LE(offset + 20);
    const nameLength = bytes.readUInt16LE(offset + 28);
    const extraLength = bytes.readUInt16LE(offset + 30);
    const commentLength = bytes.readUInt16LE(offset + 32);
    const local = bytes.readUInt32LE(offset + 42);
    const name = bytes.toString("utf8", offset + 46, offset + 46 + nameLength);
    entries.set(name, { method, flags, size, local });
    offset += 46 + nameLength + extraLength + commentLength;
  }

  let unpacked = 0;

  function read(name: string): Buffer | null {
    const entry = entries.get(name);
    if (!entry) return null;
    if (entry.flags & 1) throw new Error(`Encrypted zip entry: ${name}`);
    if (entry.local + 30 > bytes.length || bytes.readUInt32LE(entry.local) !== 0x04034b50) {
      throw new Error(`Bad local header: ${name}`);
    }
    const start = entry.local + 30 + bytes.readUInt16LE(entry.local + 26) + bytes.readUInt16LE(entry.local + 28);
    const compressed = bytes.subarray(start, start + entry.size);
    const data =
      entry.method === 0
        ? compressed.subarray(0, maxEntryBytes)
        : entry.method === 8
          ? inflateRawSync(compressed, { maxOutputLength: maxEntryBytes })
          : null;
    if (!data) throw new Error(`Unsupported zip method ${entry.method}: ${name}`);
    unpacked += data.length;
    if (unpacked > maxTotalBytes) throw new Error(`Zip is too large: ${name}`);
    return data;
  }

  return {
    names: [...entries.keys()],
    has: (name) => entries.has(name),
    text: (name) => read(name)?.toString("utf8") ?? null,
  };
}
