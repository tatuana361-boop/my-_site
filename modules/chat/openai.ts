import { config } from "@/core/config";
import { logEvent } from "@/core/log";
import type { ParsedFile } from "@/core/files/server";

export type ChatMessage = { role: "user" | "assistant"; content: string; file?: ParsedFile };

export type CompletionResult =
  | { ok: true; reply: string }
  | { ok: false; reason: "network" | "http" | "empty" };

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} КБ` : `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
}

function filePart(file: ParsedFile) {
  switch (file.kind) {
    case "image":
      return { type: "image_url", image_url: { url: file.dataUrl } };
    case "pdf":
      return { type: "file", file: { filename: file.name, file_data: file.dataUrl } };
    case "text":
      return {
        type: "text",
        text: [
          `[Вложение «${file.name}», ${file.format}: файл успешно прочитан, ниже его текст${file.truncated ? " (только начало — файл длинный)" : ""}.]`,
          '"""',
          file.text,
          '"""',
        ].join("\n"),
      };
    case "unreadable":
      return {
        type: "text",
        text: `[Вложение «${file.name}» (${file.type || "тип неизвестен"}, ${formatSize(file.size)}): ФАЙЛ НЕ ПРОЧИТАН — ${file.reason}.]`,
      };
  }
}

function toOpenAi({ role, content, file }: ChatMessage) {
  if (!file) return { role, content };
  return { role, content: [{ type: "text", text: content || `Файл: ${file.name}` }, filePart(file)] };
}

export async function complete(systemPrompt: string, history: ChatMessage[], signal?: AbortSignal): Promise<CompletionResult> {
  const { apiKey, model } = config.openai;

  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: systemPrompt }, ...history.map(toOpenAi)],
        max_tokens: 400,
        temperature: 0.4,
      }),
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(45000)]) : AbortSignal.timeout(45000),
    });
  } catch (reason) {
    if (!(reason instanceof Error) || reason.name !== "AbortError") logEvent("openai_failed", { reason: "network" });
    return { ok: false, reason: "network" };
  }

  if (!response.ok) {
    logEvent("openai_failed", { reason: "http", status: response.status });
    await response.body?.cancel().catch(() => undefined);
    return { ok: false, reason: "http" };
  }

  let data: { choices?: Array<{ message?: { content?: string } }> };
  try {
    data = await response.json();
  } catch {
    logEvent("openai_failed", { reason: "json" });
    return { ok: false, reason: "empty" };
  }
  const reply = data.choices?.[0]?.message?.content?.trim();
  return reply ? { ok: true, reply } : { ok: false, reason: "empty" };
}
