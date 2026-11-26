import { brand, contacts } from "@/content/shared";
import type { RegistryRequest } from "@/modules/crm/export";
import type { ThreadDetail, ThreadSource, ThreadStatus, ThreadSummary } from "@/modules/crm/types";
import { renderPdf } from "./render";
import type { PdfModel } from "./types";

const timeZone = "Asia/Almaty";

const statusLabel: Record<ThreadStatus, string> = {
  new: "Новое",
  in_progress: "В работе",
  done: "Закрыто",
};

const sourceLabel: Record<ThreadSource, string> = {
  chat: "Чат",
  lead: "Заявка",
};

const filterLabel = {
  all: "Все",
  new: "Новые",
  chat: "Чаты",
  lead: "Заявки",
} as const;

function fileDay(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function formatStamp(date: Date) {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatWhen(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return formatStamp(date);
}

function formatDay(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ru-RU", { timeZone, day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

function pdfText(value: string, max = 4000) {
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\u00a0/g, " ").trim();
  const limited = cleaned.length > max ? `${cleaned.slice(0, max - 1)}…` : cleaned;
  const wrapped = limited.replace(/(\S{24})(?=\S)/g, "$1\u200b");
  return wrapped || "—";
}

function sellerLines() {
  return [brand.name, brand.legalName, `БИН/ИИН: ${brand.bin}`, brand.address, contacts.phoneDisplay, contacts.email, "Астана, Казахстан"];
}

export function registryFilename(date = new Date()) {
  return `catalog-appeals-${fileDay(date)}.pdf`;
}

export function appealFilename(id: string) {
  return `appeal-${id.slice(0, 8).toLowerCase()}.pdf`;
}

export function registryModel(threads: ThreadSummary[], request: RegistryRequest, generatedAt = new Date()): PdfModel {
  const query = request.query ? `«${pdfText(request.query, 200)}»` : "не задан";
  const meta = [
    { label: "Фильтр", value: filterLabel[request.filter] },
    { label: "Поиск", value: query },
    { label: "Записей", value: String(threads.length) },
  ];
  if (request.total > threads.length) {
    meta.push({ label: "Ограничение", value: `В файл вошли первые ${threads.length} из ${request.total}. Сузьте поиск, чтобы выгрузить остальные.` });
  }

  return {
    title: "Реестр обращений",
    subtitle: "CRM · заявки и чаты с сайта",
    generatedAt: formatStamp(generatedAt),
    meta,
    summary: [
      { label: "В файле", value: String(threads.length) },
      { label: "Новых", value: String(threads.filter((item) => item.status === "new").length) },
      { label: "Чатов", value: String(threads.filter((item) => item.source === "chat").length) },
      { label: "Заявок", value: String(threads.filter((item) => item.source === "lead").length) },
    ],
    columns: [
      { header: "Обновлено", width: "14%" },
      { header: "Клиент", width: "16%" },
      { header: "Телефон", width: "18%" },
      { header: "Email", width: "18%" },
      { header: "Источник", width: "10%" },
      { header: "Статус", width: "10%" },
      { header: "Сообщение", width: "14%" },
    ],
    rows: threads.map((item) => [
      formatWhen(item.updatedAt),
      pdfText(item.name, 120),
      pdfText(item.phone, 40),
      pdfText(item.email, 80),
      sourceLabel[item.source],
      statusLabel[item.status],
      pdfText(item.lastMessage, 180),
    ]),
    disclaimer: "Внутренний документ CRM. Не является счётом-фактурой и не подтверждает оплату.",
  };
}

export function appealModel(thread: ThreadDetail, generatedAt = new Date()): PdfModel {
  const number = thread.id.slice(0, 8).toUpperCase();
  return {
    title: "Карточка обращения",
    subtitle: `№ ${number}`,
    generatedAt: formatStamp(generatedAt),
    meta: [
      { label: "Дата обращения", value: formatDay(thread.createdAt) },
      { label: "Обновлено", value: formatWhen(thread.updatedAt) },
      { label: "Источник", value: sourceLabel[thread.source] },
      { label: "Статус", value: statusLabel[thread.status] },
    ],
    parties: [
      { title: "Платформа", lines: sellerLines().map((line) => pdfText(line, 200)) },
      {
        title: "Клиент",
        lines: [pdfText(thread.name, 200), pdfText(thread.phone, 40), thread.email ? pdfText(thread.email, 120) : "Email не указан"],
      },
    ],
    columns: [
      { header: "Время", width: "18%" },
      { header: "Сторона", width: "22%" },
      { header: "Текст", width: "60%" },
    ],
    rows: thread.messages.map((message) => [
      formatWhen(message.createdAt),
      message.role === "assistant" ? "Консультант" : pdfText(thread.name, 80),
      pdfText(message.content, 4000),
    ]),
    splitRows: true,
    totals: [{ label: "К оплате", value: "Сумма не рассчитывается: в обращении нет цен и налогов." }],
    notes: [{ label: "Заметка", value: thread.note ? pdfText(thread.note, 2000) : "Заметка не заполнена" }],
    disclaimer: "Внутренний документ CRM. Не является счётом-фактурой и не подтверждает оплату.",
  };
}

export async function renderRegistryPdf(threads: ThreadSummary[], request: RegistryRequest) {
  return renderPdf(registryModel(threads, request));
}

export async function renderAppealPdf(thread: ThreadDetail) {
  return renderPdf(appealModel(thread));
}
