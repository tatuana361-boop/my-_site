"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { brand } from "@/content/shared";
import { phoneDigits } from "@/core/validation";
import type { ThreadDetail, ThreadSource, ThreadStatus, ThreadSummary } from "./types";

const statusLabel: Record<ThreadStatus, string> = {
  new: "Новое",
  in_progress: "В работе",
  done: "Закрыто",
};

const sourceLabel: Record<ThreadSource, string> = {
  chat: "Чат",
  lead: "Заявка",
};

type Filter = "all" | "new" | "chat" | "lead";

function formatWhen(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Asia/Almaty",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function AdminDesk({ threads, truncated = false }: { threads: ThreadSummary[]; truncated?: boolean }) {
  const [items, setItems] = useState(threads);
  const [listStale, setListStale] = useState(false);
  const [listTruncated, setListTruncated] = useState(truncated);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showListOnMobile, setShowListOnMobile] = useState(true);
  const [detail, setDetail] = useState<ThreadDetail | null>(null);
  const [detailError, setDetailError] = useState("");
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [exporting, setExporting] = useState<"list" | "card" | null>(null);
  const [exportScope, setExportScope] = useState<"list" | "card" | null>(null);
  const [exportError, setExportError] = useState("");
  const [canShareFile, setCanShareFile] = useState(false);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "new" && item.status !== "new") return false;
      if (filter === "chat" && item.source !== "chat") return false;
      if (filter === "lead" && item.source !== "lead") return false;
      if (!needle) return true;
      return [item.name, item.phone, item.email, item.lastMessage].join(" ").toLowerCase().includes(needle);
    });
  }, [items, filter, query]);

  const newCount = items.filter((item) => item.status === "new").length;

  useEffect(() => {
    const probe = new File([new Blob(["%PDF-1.4"], { type: "application/pdf" })], "probe.pdf", { type: "application/pdf" });
    setCanShareFile(Boolean(navigator.canShare?.({ files: [probe] })));
  }, []);

  async function downloadPdf(scope: "list" | "card", mode: "download" | "share") {
    if (exporting) return;
    if (scope === "list" && visible.length === 0) return;
    if (scope === "card" && !detail) return;

    setExporting(scope);
    setExportScope(scope);
    setExportError("");

    try {
      const response =
        scope === "list"
          ? await fetch("/api/admin/exports/appeals", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                filter,
                query: query.trim(),
                ids: visible.slice(0, 500).map((item) => item.id),
                total: visible.length,
              }),
            })
          : await fetch(`/api/admin/exports/appeals/${detail!.id}`);

      if (response.status === 401) {
        window.location.assign("/admin");
        return;
      }

      const type = response.headers.get("Content-Type") ?? "";
      if (!response.ok || !type.includes("application/pdf")) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Не удалось сформировать PDF.");
      }

      const blob = await response.blob();
      const fallback = scope === "list" ? "catalog-appeals.pdf" : `appeal-${detail!.id.slice(0, 8)}.pdf`;
      const match = /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "");
      const filename = match?.[1] || fallback;
      const file = new File([blob], filename, { type: "application/pdf" });

      if (mode === "share" && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: filename });
          return;
        } catch (reason) {
          if (reason instanceof DOMException && reason.name === "AbortError") return;
          throw reason;
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (reason) {
      setExportError(reason instanceof Error ? reason.message : "Не удалось сформировать PDF.");
    } finally {
      setExporting(null);
    }
  }

  useEffect(() => {
    let stopped = false;

    async function refresh() {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/admin/threads", { cache: "no-store" });
        if (response.status === 401) {
          window.location.assign("/admin");
          return;
        }
        const data = (await response.json()) as { ok?: boolean; threads?: ThreadSummary[]; truncated?: boolean };
        if (!stopped && response.ok && data.threads) {
          setItems(data.threads);
          setListStale(false);
          setListTruncated(Boolean(data.truncated));
        } else if (!stopped && !response.ok && response.status !== 401) {
          setListStale(true);
        }
      } catch {
        if (!stopped) setListStale(true);
      }
    }

    const timer = window.setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const selectedIdRef = useRef(selectedId);

  useEffect(() => {
    selectedIdRef.current = selectedId;
    if (!selectedId) {
      setDetail(null);
      return;
    }

    const controller = new AbortController();
    setDetail(null);
    setLoadingDetail(true);
    setDetailError("");

    fetch(`/api/admin/threads/${selectedId}`, { signal: controller.signal })
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as { ok?: boolean; thread?: ThreadDetail; error?: string };
        if (!response.ok || !data.thread) throw new Error(data.error || "Не удалось открыть обращение.");
        setDetail(data.thread);
        setNote(data.thread.note);
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setDetail(null);
        setDetailError(reason instanceof Error ? reason.message : "Не удалось открыть обращение.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingDetail(false);
      });

    return () => controller.abort();
  }, [selectedId]);

  function selectThread(id: string) {
    setSelectedId(id);
    setShowListOnMobile(false);
  }

  function applyThread(thread: ThreadDetail) {
    setDetail((current) => (current?.id === thread.id ? thread : current));
    if (thread.id === selectedIdRef.current) setNote(thread.note);
    setItems((current) => current.map((item) => (item.id === thread.id ? { ...item, ...thread, lastMessage: item.lastMessage } : item)));
  }

  async function patch(body: { status?: ThreadStatus; note?: string }) {
    if (!detail) return;
    setSaving(true);
    setDetailError("");
    try {
      const response = await fetch(`/api/admin/threads/${detail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; thread?: ThreadDetail; error?: string };
      if (!response.ok || !data.thread) throw new Error(data.error || "Не удалось сохранить.");
      applyThread(data.thread);
    } catch (reason) {
      setDetailError(reason instanceof Error ? reason.message : "Не удалось сохранить.");
    } finally {
      setSaving(false);
    }
  }

  async function removeThread() {
    if (!detail || saving) return;
    if (!window.confirm("Удалить это обращение? Контакт удалится, если других заявок с этим телефоном нет.")) return;
    setSaving(true);
    setDetailError("");
    try {
      const response = await fetch(`/api/admin/threads/${detail.id}`, { method: "DELETE" });
      if (response.status === 401) {
        window.location.assign("/admin");
        return;
      }
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error || "Не удалось удалить.");
      const removed = detail.id;
      setItems((current) => current.filter((item) => item.id !== removed));
      setSelectedId(null);
      setDetail(null);
    } catch (reason) {
      setDetailError(reason instanceof Error ? reason.message : "Не удалось удалить.");
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    setLoggingOut(true);
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    window.location.assign("/admin");
  }

  const digits = detail ? phoneDigits(detail.phone) : "";

  return (
    <div className="flex h-dvh flex-col bg-mist text-ink">
      <header className="flex items-center justify-between gap-4 bg-navy px-5 py-4 text-white md:px-8">
        <div>
          <p className="font-serif text-xl text-gold">{brand.name}</p>
          <p className="text-sm text-white/70">CRM · обращения с сайта</p>
        </div>
        <div className="flex items-center gap-4">
          <p className="hidden text-sm text-white/80 sm:block">
            Новых: <span className="font-bold text-gold">{newCount}</span>
          </p>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            className="border border-white/30 px-4 py-2 text-sm font-bold hover:border-gold hover:text-gold disabled:opacity-60"
          >
            Выйти
          </button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <aside className={`${showListOnMobile ? "flex" : "hidden"} min-h-0 flex-col border-r border-line bg-white lg:flex`}>
          <div className="space-y-3 border-b border-line p-4">
            <label className="sr-only" htmlFor="crm-search">
              Поиск
            </label>
            <input
              id="crm-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Имя, телефон или текст"
              className="w-full border border-navy/15 px-3 py-2 text-sm outline-none focus:border-gold"
            />
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", "Все"],
                  ["new", "Новые"],
                  ["chat", "Чаты"],
                  ["lead", "Заявки"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    filter === value ? "bg-navy text-white" : "bg-mist text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void downloadPdf("list", "download")}
                disabled={exporting !== null || visible.length === 0}
                className="flex-1 border border-navy/15 bg-white px-3 py-2 text-sm font-bold text-navy hover:border-gold disabled:opacity-50"
              >
                {exporting === "list" ? "Готовим PDF…" : visible.length ? `Скачать PDF (${Math.min(visible.length, 500)})` : "Скачать PDF"}
              </button>
              {canShareFile ? (
                <button
                  type="button"
                  onClick={() => void downloadPdf("list", "share")}
                  disabled={exporting !== null || visible.length === 0}
                  className="border border-navy/15 bg-white px-3 py-2 text-sm font-bold text-navy hover:border-gold disabled:opacity-50"
                >
                  Отправить
                </button>
              ) : null}
            </div>
            {listStale ? <p className="text-sm text-red-800">Список не обновился. Показаны последние загруженные заявки.</p> : null}
            {listTruncated ? <p className="text-xs leading-relaxed text-muted">Показаны последние 2000 обращений.</p> : null}
            {filter === "chat" ? (
              <p className="text-xs leading-relaxed text-muted">Новые диалоги чата в CRM не сохраняются. Здесь только уже записанные обращения.</p>
            ) : null}
            {visible.length > 500 ? <p className="text-xs leading-relaxed text-muted">В файл войдут первые 500 из {visible.length}.</p> : null}
            {exportScope === "list" && exportError ? <p className="text-sm text-red-800">{exportError}</p> : null}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {visible.length === 0 ? (
              <p className="p-5 text-sm leading-relaxed text-muted">
                {items.length === 0
                  ? "Пока заявок нет. Заявки с формы и из окна перед WhatsApp появятся здесь."
                  : "Ничего не найдено."}
              </p>
            ) : (
              <ul>
                {visible.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => selectThread(item.id)}
                      className={`block w-full border-b border-line px-4 py-3 text-left hover:bg-mist ${
                        selectedId === item.id ? "border-l-4 border-l-gold bg-mist" : "border-l-4 border-l-transparent"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold">{item.name}</span>
                        <span className="shrink-0 text-xs text-muted" suppressHydrationWarning>
                          {formatWhen(item.updatedAt)}
                        </span>
                      </span>
                      <span className="mt-1 block truncate text-sm text-muted">{item.phone}</span>
                      <span className="mt-2 flex items-center gap-2 text-xs">
                        <span className="font-bold text-gold-ink">{sourceLabel[item.source]}</span>
                        <span className={item.status === "new" ? "font-bold text-navy" : "text-muted"}>{statusLabel[item.status]}</span>
                      </span>
                      {item.lastMessage ? <span className="mt-2 line-clamp-2 block text-sm text-ink/80">{item.lastMessage}</span> : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        <section className={`${showListOnMobile ? "hidden" : "flex"} min-h-0 flex-col bg-mist lg:flex`}>
          {!selectedId ? (
            <p className="m-auto max-w-sm px-6 text-center text-muted">Выберите обращение слева — здесь будут контакт и переписка.</p>
          ) : loadingDetail && !detail ? (
            <p className="m-auto text-muted">Открываем…</p>
          ) : detail ? (
            <>
              <div className="border-b border-line bg-white px-5 py-4 md:px-8">
                <button type="button" className="mb-3 text-sm font-bold text-gold-ink lg:hidden" onClick={() => setShowListOnMobile(true)}>
                  ← К списку
                </button>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h1 className="font-serif text-3xl">{detail.name}</h1>
                    <p className="mt-1 text-sm text-muted">
                      {sourceLabel[detail.source]} · {formatWhen(detail.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(statusLabel) as ThreadStatus[]).map((status) => (
                      <button
                        key={status}
                        type="button"
                        disabled={saving}
                        onClick={() => patch({ status })}
                        className={`px-3 py-1.5 text-xs font-bold ${
                          detail.status === status ? "bg-navy text-white" : "border border-line bg-white text-muted hover:text-ink"
                        }`}
                      >
                        {statusLabel[status]}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void removeThread()}
                      className="border border-red-800/30 bg-white px-3 py-1.5 text-xs font-bold text-red-800 hover:border-red-800 disabled:opacity-50"
                    >
                      Удалить
                    </button>
                    <button
                      type="button"
                      disabled={exporting !== null}
                      onClick={() => void downloadPdf("card", "download")}
                      className="border border-line bg-white px-3 py-1.5 text-xs font-bold text-navy hover:border-gold disabled:opacity-50"
                    >
                      {exporting === "card" ? "Готовим PDF…" : "Скачать карточку"}
                    </button>
                    {canShareFile ? (
                      <button
                        type="button"
                        disabled={exporting !== null}
                        onClick={() => void downloadPdf("card", "share")}
                        className="border border-line bg-white px-3 py-1.5 text-xs font-bold text-navy hover:border-gold disabled:opacity-50"
                      >
                        Отправить
                      </button>
                    ) : null}
                  </div>
                </div>
                <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wide text-muted">Телефон</dt>
                    <dd className="mt-1">
                      {digits ? (
                        <a className="font-bold text-navy hover:underline" href={`tel:+${digits}`}>
                          {detail.phone}
                        </a>
                      ) : (
                        detail.phone
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wide text-muted">Email</dt>
                    <dd className="mt-1">
                      {detail.email ? (
                        <a className="font-bold text-navy hover:underline" href={`mailto:${detail.email}`}>
                          {detail.email}
                        </a>
                      ) : (
                        <span className="text-muted">не указан</span>
                      )}
                    </dd>
                  </div>
                </dl>
                {digits ? (
                  <a
                    href={`https://wa.me/${digits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex bg-gold px-4 py-2 text-sm font-bold text-navy hover:bg-gold-dark"
                  >
                    Написать в WhatsApp
                  </a>
                ) : null}
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-5 md:px-8">
                {detail.messages.map((message) => (
                  <article
                    key={message.id}
                    className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                      message.role === "assistant" ? "bg-white text-ink" : "ml-auto bg-navy text-white"
                    }`}
                  >
                    <p className={`text-xs font-bold ${message.role === "assistant" ? "text-gold-ink" : "text-gold"}`}>
                      {message.role === "assistant" ? "Консультант" : detail.name}
                      <span className={`ml-2 font-normal ${message.role === "assistant" ? "text-muted" : "text-white/70"}`}>
                        {formatWhen(message.createdAt)}
                      </span>
                    </p>
                    <p className="mt-1 whitespace-pre-wrap">{message.content}</p>
                  </article>
                ))}
                {detailError ? <p className="text-sm text-red-800">{detailError}</p> : null}
                {exportScope === "card" && exportError ? <p className="text-sm text-red-800">{exportError}</p> : null}
              </div>

              <form
                className="border-t border-line bg-white px-5 py-4 md:px-8"
                onSubmit={(event) => {
                  event.preventDefault();
                  void patch({ note });
                }}
              >
                <label htmlFor="crm-note" className="text-sm font-bold">
                  Заметка
                </label>
                <textarea
                  id="crm-note"
                  value={note}
                  rows={2}
                  maxLength={2000}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Например: перезвонить после 15:00"
                  className="mt-2 w-full border border-navy/15 px-3 py-2 text-sm outline-none focus:border-gold"
                />
                <button
                  type="submit"
                  disabled={saving || note.trim() === detail.note}
                  className="mt-3 bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:opacity-50"
                >
                  {saving ? "Сохраняем…" : "Сохранить заметку"}
                </button>
              </form>
            </>
          ) : (
            <p className="m-auto text-sm text-red-800">{detailError || "Обращение не найдено."}</p>
          )}
        </section>
      </div>
    </div>
  );
}
