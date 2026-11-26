import type { FileParser } from "../types";

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Форматы, которые ИИ принимает как изображения; тип определяется по содержимому, а не по имени. */
const formats: { mime: string; test: (bytes: Buffer) => boolean }[] = [
  { mime: "image/jpeg", test: (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  { mime: "image/png", test: (bytes) => bytes.subarray(0, 8).equals(png) },
  { mime: "image/webp", test: (bytes) => bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP" },
  { mime: "image/gif", test: (bytes) => /^GIF8[79]a$/.test(bytes.toString("latin1", 0, 6)) },
];

export const imageParser: FileParser = {
  id: "image",
  parse(file) {
    const format = formats.find(({ test }) => test(file.bytes));
    if (!format) return null;
    return { kind: "image", name: file.name, dataUrl: `data:${format.mime};base64,${file.bytes.toString("base64")}` };
  },
};
