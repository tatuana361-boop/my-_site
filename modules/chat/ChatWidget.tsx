"use client";

import { ChangeEvent, FormEvent, useEffect, useId, useRef, useState } from "react";
import { prepareUpload, type PreparedUpload } from "@/core/files/client";
import { maxUploadsPayload, maxUploadsPerRequest } from "@/core/files/shared";
import { FileIcon, ImageIcon, PlusIcon, WhatsAppIcon } from "@/core/ui/Icons";
import { Popover } from "@/core/ui/Popover";
import { useLocale, useSite } from "@/core/ui/SiteProvider";
import { WhatsAppGateButton } from "@/core/ui/WhatsAppGate";

type ChatMessage = { role: "user" | "assistant"; content: string; attachment?: PreparedUpload };

/** Вложения уходят у последних сообщений, пока помещаются в лимит запроса; у остальных — только имя. */
function toPayload(history: ChatMessage[]) {
  let budget = maxUploadsPayload;
  let count = 0;
  return history
    .map(({ role, content, attachment }, index) => {
      const fresh = index >= history.length - 12;
      return { role, content, upload: fresh ? attachment?.upload : undefined, name: attachment?.upload.name };
    })
    .reverse()
    .map(({ role, content, upload, name }) => {
      if (upload && count < maxUploadsPerRequest && upload.data.length <= budget) {
        budget -= upload.data.length;
        count++;
        return { role, content, attachment: upload };
      }
      return { role, content: content || (name ? `[${name}]` : "") };
    })
    .reverse();
}

function AttachmentBadge({ attachment, onLoad }: { attachment: PreparedUpload; onLoad?: () => void }) {
  if (attachment.preview) {
    return <img src={attachment.preview} alt={attachment.upload.name} className="max-h-40 rounded-lg" onLoad={onLoad} />;
  }
  return (
    <span className="flex items-center gap-1.5 text-xs font-bold">
      <FileIcon className="h-5 w-5 shrink-0" />
      <span className="truncate">{attachment.upload.name}</span>
    </span>
  );
}

export function ChatWidget() {
  const site = useSite();
  const locale = useLocale();
  const text = site.ui.chat;
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: "assistant", content: text.greeting }]);
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<PreparedUpload | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [failed, setFailed] = useState<ChatMessage[] | null>(null);
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const sending = useRef(false);
  const opened = useRef(false);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus({ preventScroll: true });
      opened.current = true;
      return;
    }
    if (opened.current) launcherRef.current?.focus({ preventScroll: true });
    opened.current = false;
  }, [open]);

  useEffect(() => {
    const root = rootRef.current;
    if (!open || !root) return;
    const viewport = window.visualViewport;
    if (!viewport) return;
    const lift = () => {
      const overlap = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      root.style.setProperty("--chat-keyboard", `${overlap}px`);
    };
    lift();
    viewport.addEventListener("resize", lift);
    viewport.addEventListener("scroll", lift);
    return () => {
      viewport.removeEventListener("resize", lift);
      viewport.removeEventListener("scroll", lift);
      root.style.removeProperty("--chat-keyboard");
    };
  }, [open]);

  function scrollDown() {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }

  useEffect(scrollDown, [messages, loading, open]);

  function pick(mode: "image" | "file") {
    return async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      setPreparing(true);
      const result = await prepareUpload(file, mode);
      setPreparing(false);
      if (typeof result === "string") {
        setFailed(null);
        setError(result === "size" ? text.errors.fileSize : result === "image" ? text.errors.imageRead : text.errors.fileRead);
        return;
      }
      setAttachment(result);
      setError("");
      inputRef.current?.focus({ preventScroll: true });
    };
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const question = draft.trim();
    if ((!question && !attachment) || loading || preparing || sending.current) return;

    const next: ChatMessage[] = [...messages, { role: "user", content: question, ...(attachment ? { attachment } : {}) }];
    setMessages(next);
    setDraft("");
    setAttachment(null);
    await request(next);
  }

  /** Неудачную отправку можно повторить той же историей — вместе с вложением, без повторного выбора файла. */
  async function request(history: ChatMessage[]) {
    if (sending.current) return;
    sending.current = true;
    setError("");
    setFailed(null);
    setLoading(true);
    try {
      const problem = await ask(history);
      if (!problem) return;
      setError(problem.message);
      if (problem.retry) setFailed(history);
    } finally {
      sending.current = false;
      setLoading(false);
    }
  }

  async function ask(history: ChatMessage[]): Promise<{ message: string; retry: boolean } | null> {
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: toPayload(history.slice(1)), locale }),
        signal: AbortSignal.timeout(60000),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.ok) {
        setMessages([...history, { role: "assistant", content: data.reply }]);
        return null;
      }
      if (response.status === 429) return { message: text.errors.busy, retry: false };
      if (response.status === 503) return { message: text.errors.unavailable, retry: false };
      if (response.status === 504) return { message: text.errors.unavailable, retry: true };
      if (response.status === 400) {
        return { message: history.at(-1)?.attachment ? text.errors.fileRead : text.errors.failed, retry: false };
      }
      return { message: text.errors.failed, retry: true };
    } catch (reason) {
      const timedOut = reason instanceof DOMException && reason.name === "TimeoutError";
      return { message: timedOut ? text.errors.timeout : text.errors.offline, retry: true };
    }
  }

  const menuItem = "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-mist focus-visible:bg-mist focus-visible:outline-none";

  return (
    <div
      ref={rootRef}
      className="fixed right-[max(1.25rem,env(safe-area-inset-right))] bottom-[calc(1.25rem+env(safe-area-inset-bottom)+var(--chat-keyboard,0px))] z-[60] flex flex-col items-end gap-3"
    >
      {open ? (
        <section
          className="flex max-h-[min(34rem,calc(100dvh-7rem-env(safe-area-inset-bottom)-var(--chat-keyboard,0px)))] w-[min(22rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_50px_rgba(11,30,53,0.22)]"
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
        >
          <div className="flex items-start justify-between gap-3 bg-navy px-4 py-3 text-white">
            <div>
              <p id={titleId} className="font-serif text-base text-gold">
                {site.brand.name}
              </p>
              <p className="mt-0.5 text-xs text-white/70">{text.subtitle}</p>
            </div>
            <button
              type="button"
              className="px-1 text-lg leading-none text-white/70 hover:text-white"
              onClick={() => setOpen(false)}
              aria-label={text.close}
            >
              ×
            </button>
          </div>

          <div ref={listRef} className="flex-1 space-y-2 overflow-y-auto bg-mist px-4 py-4" aria-live="polite">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`max-w-[85%] wrap-anywhere whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm ${
                  message.role === "user" ? "ml-auto rounded-tr-sm bg-navy text-white" : "rounded-tl-sm bg-white text-ink"
                }`}
              >
                {message.attachment ? (
                  <div className={message.content ? "mb-1.5" : ""}>
                    <AttachmentBadge attachment={message.attachment} onLoad={scrollDown} />
                  </div>
                ) : null}
                {message.content}
              </div>
            ))}
            {loading ? (
              <p className="w-fit rounded-2xl rounded-tl-sm bg-white px-3 py-2 text-sm text-muted shadow-sm">{text.typing}</p>
            ) : null}
            {error ? (
              <div className="space-y-2">
                <p className="text-xs text-red-700">{error}</p>
                {failed && !loading ? (
                  <button
                    type="button"
                    className="rounded-full border border-line bg-white px-3 py-1 text-xs font-bold text-navy shadow-sm hover:bg-mist"
                    onClick={() => request(failed)}
                  >
                    {text.retry}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {attachment ? (
            <div className="flex items-center gap-2 border-t border-line px-3 pt-2 text-ink">
              {attachment.preview ? (
                <img src={attachment.preview} alt="" className="h-10 w-10 shrink-0 rounded object-cover" />
              ) : (
                <FileIcon className="h-8 w-8 shrink-0 text-navy" />
              )}
              <span className="min-w-0 flex-1 truncate text-xs">{attachment.upload.name}</span>
              <button
                type="button"
                className="px-1 text-lg leading-none text-muted hover:text-ink"
                onClick={() => setAttachment(null)}
                aria-label={text.removeAttachment}
              >
                ×
              </button>
            </div>
          ) : null}

          <form className={`flex gap-2 p-3 ${attachment ? "" : "border-t border-line"}`} onSubmit={send} aria-busy={loading || preparing}>
            <input ref={imageRef} type="file" accept="image/*" className="hidden" tabIndex={-1} onChange={pick("image")} />
            <input ref={fileRef} type="file" className="hidden" tabIndex={-1} onChange={pick("file")} />
            <Popover
              className="shrink-0 self-center"
              label={text.attach}
              trigger={<PlusIcon />}
              disabled={loading || preparing}
              buttonClassName="flex h-9 w-9 items-center justify-center rounded-full border border-line text-navy hover:bg-mist disabled:opacity-50 aria-expanded:bg-mist"
              panelClassName="absolute bottom-full left-0 z-10 mb-2 w-60 rounded-xl border border-line bg-white p-1.5 shadow-[0_12px_32px_rgba(11,30,53,0.18)]"
            >
              {(close) => (
                <>
                  <button
                    type="button"
                    className={menuItem}
                    onClick={() => {
                      close();
                      imageRef.current?.click();
                    }}
                  >
                    <ImageIcon className="h-5 w-5 shrink-0 text-navy" />
                    {text.attachImage}
                  </button>
                  <button
                    type="button"
                    className={menuItem}
                    onClick={() => {
                      close();
                      fileRef.current?.click();
                    }}
                  >
                    <FileIcon className="h-5 w-5 shrink-0 text-navy" />
                    {text.attachFile}
                  </button>
                  <p className="px-3 pb-1 pt-1.5 text-xs text-muted">{text.attachHint}</p>
                </>
              )}
            </Popover>
            <label className="sr-only" htmlFor="chat-message">
              {text.messageLabel}
            </label>
            <input
              id="chat-message"
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={text.placeholder}
              maxLength={1500}
              autoComplete="off"
              className="min-w-0 flex-1 rounded-full border border-line bg-white px-4 py-2 text-sm text-ink outline-none placeholder:text-muted"
            />
            <button
              type="submit"
              disabled={loading || preparing || (!draft.trim() && !attachment)}
              className="rounded-full bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-navy-mid disabled:opacity-50"
            >
              {text.send}
            </button>
          </form>
          <WhatsAppGateButton
            className="flex w-full items-center justify-center gap-2 border-t border-line py-2 text-xs font-bold text-gold-ink hover:bg-mist"
            onClick={() => setOpen(false)}
          >
            <WhatsAppIcon className="h-4 w-4" />
            {text.whatsapp}
          </WhatsAppGateButton>
        </section>
      ) : null}

      <button
        ref={launcherRef}
        type="button"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-navy text-gold shadow-[0_10px_24px_rgba(11,30,53,0.28)] ring-1 ring-gold/40 hover:bg-navy-mid"
        aria-expanded={open}
        aria-label={open ? text.close : text.open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? (
          <span className="text-2xl leading-none">×</span>
        ) : (
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>
    </div>
  );
}
