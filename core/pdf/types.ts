export type PdfColumn = {
  header: string;
  width: string;
  align?: "left" | "right" | "center";
};

export type PdfPair = { label: string; value: string };

export type PdfParty = { title: string; lines: string[] };

export type PdfModel = {
  title: string;
  subtitle?: string;
  generatedAt: string;
  meta: PdfPair[];
  parties?: PdfParty[];
  summary?: PdfPair[];
  columns: PdfColumn[];
  rows: string[][];
  /** Длинные строки карточки можно переносить на следующую страницу. Строки реестра держатся целиком. */
  splitRows?: boolean;
  totals?: PdfPair[];
  notes?: PdfPair[];
  disclaimer?: string;
};
