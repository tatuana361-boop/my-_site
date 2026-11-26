import { isLocale } from "@/content";
import { config } from "@/core/config";
import { parseFile, readUpload } from "@/core/files/server";
import { maxRequestBytes, maxUploadsPerRequest } from "@/core/files/shared";
import { fail, ok, readJsonObject } from "@/core/http";
import { defineServerModule } from "@/core/module";
import { complete, type ChatMessage } from "./openai";
import { systemPrompt } from "./prompt";

type RawMessage = { role: "user" | "assistant"; content: string; attachment?: unknown };

function isMessage(item: unknown): item is RawMessage {
  if (!item || typeof item !== "object") return false;
  const { role, content, attachment } = item as Record<string, unknown>;
  return (
    (role === "user" || role === "assistant") &&
    typeof content === "string" &&
    (content.trim() !== "" || (role === "user" && attachment != null))
  );
}

/**
 * Последние 12 сообщений; файлы разбираются у последних трёх сообщений с вложениями,
 * у более ранних остаётся только имя. null — вложение пришло в неожиданном виде.
 */
function cleanHistory(value: unknown): ChatMessage[] | null {
  if (!Array.isArray(value)) return [];
  const recent = value.filter(isMessage).slice(-12);
  const history: ChatMessage[] = [];
  let files = 0;

  for (let i = recent.length - 1; i >= 0; i--) {
    const { role, content, attachment } = recent[i];
    const text = content.trim().slice(0, 1500);
    if (role !== "user" || attachment == null) {
      history.unshift({ role, content: text });
      continue;
    }
    const upload = readUpload(attachment);
    if (!upload) return null;
    if (files < maxUploadsPerRequest) {
      files++;
      history.unshift({ role, content: text, file: parseFile(upload) });
    } else {
      history.unshift({ role, content: text || `[${upload.name}]` });
    }
  }
  return history;
}

const failures: Record<"network" | "http" | "empty", { status: number; error: string }> = {
  network: { status: 504, error: "Консультант сейчас недоступен. Напишите нам в WhatsApp." },
  http: { status: 502, error: "Не удалось получить ответ. Напишите нам в WhatsApp." },
  empty: { status: 502, error: "Пустой ответ. Попробуйте ещё раз." },
};

export const chat = defineServerModule({
  id: "chat",
  routes: [
    {
      method: "POST",
      path: "/chat",
      rateLimit: {
        rules: [
          { limit: 30, windowMs: 10 * 60 * 1000, scope: "ip", publicOnly: true },
          { limit: 300, windowMs: 10 * 60 * 1000, scope: "all" },
        ],
        message: "Слишком много сообщений. Напишите нам в WhatsApp.",
      },
      handler: async ({ request }) => {
        if (!config.openai.apiKey) return fail(503, "Чат пока не настроен.");

        const body = await readJsonObject(request, maxRequestBytes);
        if (!body) return fail(400, "Некорректный запрос.");

        const history = cleanHistory(body.messages);
        if (!history) return fail(400, "Не удалось прочитать файл. Попробуйте другой.");
        if (history.at(-1)?.role !== "user") return fail(400, "Пустое сообщение.");

        const result = await complete(systemPrompt(isLocale(body.locale) ? body.locale : "ru"), history, request.signal);
        if (result.ok) return ok({ reply: result.reply });
        const { status, error } = failures[result.reason];
        return fail(status, error);
      },
    },
  ],
});
