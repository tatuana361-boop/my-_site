import { textResult, type FileParser } from "../types";

const skipped = new Set([
  "fonttbl", "colortbl", "stylesheet", "info", "pict", "object", "themedata", "colorschememapping",
  "latentstyles", "datastore", "xmlnstbl", "listtable", "listoverridetable", "rsidtbl", "generator",
  "filetbl", "revtbl", "header", "footer", "headerl", "headerr", "footerl", "footerr",
]);

/** Текст из RTF: служебные группы пропускаются, \'xx читается как cp1251, \uN — как Unicode. */
function rtfText(rtf: string) {
  const cp1251 = new TextDecoder("windows-1251");
  const control = /([a-z]+)(-?\d+)? ?/iy;
  const groups: boolean[] = [];
  let skip = false;
  let fallback = 0;
  let uc = 1;
  let out = "";

  for (let i = 0; i < rtf.length; i++) {
    const char = rtf[i];
    if (char === "{") {
      groups.push(skip);
      continue;
    }
    if (char === "}") {
      skip = groups.pop() ?? false;
      continue;
    }
    if (char === "\r" || char === "\n") continue;
    if (char !== "\\") {
      if (fallback > 0) fallback--;
      else if (!skip) out += char;
      continue;
    }

    const next = rtf[i + 1];
    if (next === "'") {
      const byte = parseInt(rtf.slice(i + 2, i + 4), 16);
      i += 3;
      if (fallback > 0) fallback--;
      else if (!skip && !Number.isNaN(byte)) out += cp1251.decode(Uint8Array.of(byte));
      continue;
    }
    if (next === "*") {
      skip = true;
      i++;
      continue;
    }
    if (next === "\\" || next === "{" || next === "}") {
      if (!skip) out += next;
      i++;
      continue;
    }
    control.lastIndex = i + 1;
    const match = control.exec(rtf);
    if (!match) {
      i++;
      continue;
    }
    i += match[0].length;
    const [, word, param] = match;
    if (skipped.has(word)) skip = true;
    else if (word === "uc" && param) uc = Number(param);
    else if (!skip) {
      if (word === "par" || word === "line" || word === "row") out += "\n";
      else if (word === "tab" || word === "cell") out += "\t";
      else if (word === "u" && param) {
        out += String.fromCharCode((Number(param) + 65_536) % 65_536);
        fallback = uc;
      }
    }
  }
  return out;
}

export const rtfParser: FileParser = {
  id: "rtf",
  parse(file) {
    if (file.bytes.toString("latin1", 0, 5) !== "{\\rtf") return null;
    return textResult(file, "RTF", rtfText(file.bytes.toString("latin1")));
  },
};
