import { join } from "node:path";
import { Font } from "@react-pdf/renderer";

let ready = false;

/** Noto Sans покрывает кириллицу, казахские буквы и знак тенге. Стандартные шрифты PDF — нет. */
export function registerPdfFonts() {
  if (ready) return;
  const dir = join(process.cwd(), "core", "pdf", "fonts");
  Font.register({
    family: "Noto Sans",
    fonts: [
      { src: join(dir, "NotoSans-Regular.ttf"), fontWeight: 400 },
      { src: join(dir, "NotoSans-Bold.ttf"), fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  ready = true;
}
