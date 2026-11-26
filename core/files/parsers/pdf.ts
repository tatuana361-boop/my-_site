import type { FileParser } from "../types";

export const pdfParser: FileParser = {
  id: "pdf",
  parse(file) {
    if (!file.bytes.subarray(0, 1024).includes("%PDF-")) return null;
    const name = /\.pdf$/i.test(file.name) ? file.name : `${file.name}.pdf`;
    return { kind: "pdf", name, dataUrl: `data:application/pdf;base64,${file.bytes.toString("base64")}` };
  },
};
