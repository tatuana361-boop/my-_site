import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { registerPdfFonts } from "./fonts";
import type { PdfColumn, PdfModel } from "./types";

const ink = "#1f2733";
const muted = "#4a5563";
const navy = "#0b1e35";
const gold = "#c9a15a";
const goldInk = "#6e4e1c";
const mist = "#f4f6f9";
const line = "#e3e8ef";

const styles = StyleSheet.create({
  page: {
    paddingTop: 52,
    paddingBottom: 52,
    paddingHorizontal: 36,
    fontFamily: "Noto Sans",
    fontSize: 9,
    color: ink,
    lineHeight: 1.35,
  },
  runningHeader: {
    position: "absolute",
    top: 16,
    left: 36,
    right: 36,
  },
  runningRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  brand: { fontSize: 9, fontWeight: 700, color: navy },
  docKind: { fontSize: 8, color: muted },
  goldLine: { marginTop: 5, height: 2, backgroundColor: gold },
  footerLeft: { position: "absolute", bottom: 20, left: 36, width: 250, fontSize: 8, color: muted },
  footerRule: { position: "absolute", bottom: 34, left: 36, right: 36, height: 0.6, backgroundColor: line },
  title: { fontSize: 16, fontWeight: 700, color: navy },
  subtitle: { marginTop: 3, fontSize: 11, color: muted },
  meta: { marginTop: 10 },
  metaLine: { marginBottom: 2, fontSize: 9 },
  section: { marginTop: 12, flexDirection: "row" },
  party: { width: "50%", paddingRight: 10 },
  partyTitle: { marginBottom: 3, fontSize: 8, fontWeight: 700, color: goldInk },
  partyLine: { marginBottom: 1, fontSize: 9 },
  summary: { marginTop: 12, flexDirection: "row" },
  summaryCard: { flexGrow: 1, flexBasis: 0, marginRight: 6, backgroundColor: mist, paddingVertical: 6, paddingHorizontal: 8 },
  summaryLabel: { fontSize: 7.5, color: muted },
  summaryValue: { marginTop: 2, fontSize: 12, fontWeight: 700, color: navy },
  table: { marginTop: 12, borderTopWidth: 0.6, borderTopColor: line },
  row: { flexDirection: "row", borderBottomWidth: 0.4, borderBottomColor: line },
  headerCell: { backgroundColor: mist, paddingVertical: 4, paddingHorizontal: 3 },
  headerText: { fontSize: 7.5, fontWeight: 700, color: muted },
  cell: { paddingVertical: 4, paddingHorizontal: 3 },
  cellText: { fontSize: 8 },
  zebra: { backgroundColor: "#f8fafc" },
  empty: { marginTop: 8, fontSize: 9, color: muted },
  total: { marginTop: 10, paddingTop: 6, borderTopWidth: 0.8, borderTopColor: navy },
  totalLine: { marginBottom: 2, fontSize: 9 },
  note: { marginTop: 10, backgroundColor: mist, paddingVertical: 7, paddingHorizontal: 8 },
  noteLabel: { marginBottom: 2, fontSize: 8, fontWeight: 700, color: navy },
  disclaimer: { marginTop: 10, fontSize: 8, color: muted },
});

function cellWidth(column: PdfColumn) {
  return { width: column.width };
}

function Sheet({ model }: { model: PdfModel }) {
  return (
    <Document title={model.title} author="FORENSIC PARTNER" language="ru">
      <Page size="A4" style={styles.page}>
        <View style={styles.runningHeader} fixed>
          <View style={styles.runningRow}>
            <Text style={styles.brand}>FORENSIC PARTNER</Text>
            <Text style={styles.docKind}>{model.title}</Text>
          </View>
          <View style={styles.goldLine} />
        </View>

        <View style={styles.footerRule} fixed />
        <Text style={styles.footerLeft} fixed>
          {`Сформировано ${model.generatedAt}, Астана`}
        </Text>

        <Text style={styles.title}>{model.title}</Text>
        {model.subtitle ? <Text style={styles.subtitle}>{model.subtitle}</Text> : null}

        <View style={styles.meta}>
          {model.meta.map((item) => (
            <Text key={item.label} style={styles.metaLine}>
              <Text style={{ fontWeight: 700 }}>{item.label}: </Text>
              {item.value}
            </Text>
          ))}
        </View>

        {model.parties && model.parties.length > 0 ? (
          <View style={styles.section}>
            {model.parties.map((party) => (
              <View key={party.title} style={styles.party}>
                <Text style={styles.partyTitle}>{party.title}</Text>
                {party.lines.map((line, index) => (
                  <Text key={`${party.title}-${index}`} style={styles.partyLine}>
                    {line}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        ) : null}

        {model.summary && model.summary.length > 0 ? (
          <View style={styles.summary}>
            {model.summary.map((item) => (
              <View key={item.label} style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>{item.label}</Text>
                <Text style={styles.summaryValue}>{item.value}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {model.rows.length === 0 ? (
          <Text style={styles.empty}>Нет строк для таблицы.</Text>
        ) : (
          <View style={styles.table}>
            <View style={styles.row} fixed>
              {model.columns.map((column) => (
                <View key={column.header} style={[styles.headerCell, cellWidth(column)]}>
                  <Text style={styles.headerText}>{column.header}</Text>
                </View>
              ))}
            </View>
            {model.rows.map((row, rowIndex) => (
              <View key={rowIndex} style={[styles.row, rowIndex % 2 === 1 ? styles.zebra : {}]} wrap={model.splitRows ? undefined : false}>
                {row.map((cell, cellIndex) => (
                  <View key={cellIndex} style={[styles.cell, cellWidth(model.columns[cellIndex])]}>
                    <Text style={[styles.cellText, { textAlign: model.columns[cellIndex]?.align ?? "left" }]}>{cell}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        {model.totals?.map((item) => (
          <View key={item.label} style={styles.total}>
            <Text style={styles.totalLine}>
              <Text style={{ fontWeight: 700 }}>{item.label}: </Text>
              {item.value}
            </Text>
          </View>
        ))}

        {model.notes?.map((item) => (
          <View key={item.label} style={styles.note}>
            <Text style={styles.noteLabel}>{item.label}</Text>
            <Text>{item.value}</Text>
          </View>
        ))}

        {model.disclaimer ? <Text style={styles.disclaimer}>{model.disclaimer}</Text> : null}
      </Page>
    </Document>
  );
}

const mutedRgb = rgb(74 / 255, 85 / 255, 99 / 255);

/** react-pdf не рисует номер страницы из render-пропса, поэтому дописываем его отдельно. */
async function addPageNumbers(bytes: Buffer) {
  const doc = await PDFDocument.load(bytes);
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(readFileSync(join(process.cwd(), "core", "pdf", "fonts", "NotoSans-Regular.ttf")));
  const pages = doc.getPages();
  pages.forEach((page, index) => {
    const text = `Стр. ${index + 1} из ${pages.length}`;
    const size = 8;
    // Ширина кириллицы в pdf-lib занижена примерно вдвое, иначе строка уезжает за край листа.
    const width = font.widthOfTextAtSize(text, size) * 2.15;
    page.drawText(text, { x: page.getWidth() - 36 - width, y: 22, size, font, color: mutedRgb });
  });
  return Buffer.from(await doc.save());
}

export async function renderPdf(model: PdfModel) {
  registerPdfFonts();
  return addPageNumbers(await renderToBuffer(<Sheet model={model} />));
}
