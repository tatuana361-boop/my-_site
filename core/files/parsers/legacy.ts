import { unreadable, type FileParser } from "../types";

const ole = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

/** Контейнер OLE: DOC/XLS/PPT старого формата или офисный файл, защищённый паролем. */
export const legacyOfficeParser: FileParser = {
  id: "legacy-office",
  parse(file) {
    if (!file.bytes.subarray(0, 8).equals(ole)) return null;
    return unreadable(
      file,
      "это старый формат Microsoft Office (DOC, XLS, PPT) или файл защищён паролем — его нужно пересохранить в DOCX, XLSX или PDF",
    );
  },
};
