"use client";

import {
  createContext,
  FormEvent,
  useCallback,
  useContext,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { localePath } from "@/content/locales";
import { formatPhone, identityErrors } from "@/core/validation";
import { leadToWhatsappText, whatsappHref } from "@/core/whatsapp";
import { CloseIcon, WhatsAppIcon } from "./Icons";
import { Popover } from "./Popover";
import { useLocale, useSite } from "./SiteProvider";
import { useDialog } from "./useDialog";

const WhatsAppGateContext = createContext<{ openWhatsapp: () => void }>({
  openWhatsapp: () => {},
});

export function useWhatsAppGate() {
  return useContext(WhatsAppGateContext);
}

export function WhatsAppGateProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const openWhatsapp = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);

  return (
    <WhatsAppGateContext.Provider value={{ openWhatsapp }}>
      {children}
      {open ? <WhatsAppGateDialog onClose={close} /> : null}
    </WhatsAppGateContext.Provider>
  );
}

export function WhatsAppGateButton({
  className,
  children,
  ariaLabel,
  onClick,
}: {
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
  onClick?: () => void;
}) {
  const { openWhatsapp } = useWhatsAppGate();
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={className}
      onClick={() => {
        onClick?.();
        openWhatsapp();
      }}
    >
      {children}
    </button>
  );
}

/** Анкета перед WhatsApp во всплывающем окне у кнопки — без затемнения и блокировки страницы. */
export function WhatsAppGatePopover({
  children,
  hover = true,
  className,
  buttonClassName,
  panelClassName,
}: {
  children: ReactNode;
  hover?: boolean;
  className?: string;
  buttonClassName: string;
  panelClassName: string;
}) {
  return (
    <Popover hover={hover} trigger={children} className={className} buttonClassName={buttonClassName} panelClassName={panelClassName}>
      {() => (
        <div className="rounded-2xl bg-white p-6 text-left text-base text-ink shadow-[0_20px_50px_rgba(11,30,53,0.22)] ring-1 ring-navy/5">
          <WhatsAppGateForm compact />
        </div>
      )}
    </Popover>
  );
}

function WhatsAppGateDialog({ onClose }: { onClose: () => void }) {
  const site = useSite();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useDialog<HTMLDivElement>(true, onClose, closeRef);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-3 sm:items-center sm:p-6">
      <button
        type="button"
        tabIndex={-1}
        aria-label={site.ui.close}
        className="absolute inset-0 bg-navy/70"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-md bg-white p-6 text-ink shadow-[0_24px_80px_rgba(11,30,53,0.28)] sm:p-8"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={site.ui.close}
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center text-navy hover:text-gold-ink"
        >
          <CloseIcon />
        </button>
        <WhatsAppGateForm titleId={titleId} />
      </div>
    </div>
  );
}

function WhatsAppGateForm({ titleId, compact = false }: { titleId?: string; compact?: boolean }) {
  const site = useSite();
  const locale = useLocale();
  const text = site.ui.gate;
  const formId = useId();
  const startedAt = useRef(Date.now());
  const requestId = useRef("");
  if (!requestId.current) requestId.current = crypto.randomUUID();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<"name" | "phone" | "consent", string>>>({});
  const [sending, setSending] = useState(false);
  const [chatUrl, setChatUrl] = useState("");
  const [stored, setStored] = useState(false);
  const titleClass = compact ? "mt-2 font-serif text-2xl" : "mt-3 pr-8 font-serif text-3xl";
  const fieldClass = compact ? "rounded-xl px-3.5 py-2.5 transition-colors" : "px-4 py-3";
  const actionClass = compact ? "rounded-xl transition-colors" : "";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = identityErrors({ name, phone, consent }, site.ui.form.errors);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSending(true);
    const lead = { name: name.trim(), phone };

    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...lead,
          email: "",
          comment: "Перешёл в WhatsApp с сайта.",
          consent,
          company_website: String(new FormData(event.currentTarget).get("company_website") || ""),
          startedAt: startedAt.current,
          requestId: requestId.current,
          locale,
        }),
        signal: AbortSignal.timeout(15000),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; accepted?: boolean };
      setStored(response.ok && Boolean(data.ok && data.accepted));
    } catch {
      setStored(false);
    }

    const url = whatsappHref(leadToWhatsappText(lead, site.ui.whatsapp));
    const chat = window.open(url, "_blank");
    if (chat) chat.opener = null;
    setChatUrl(url);
    setSending(false);
  }

  if (chatUrl) {
    return (
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-ink">{site.brand.name}</p>
        <h2 id={titleId} className={titleClass}>
          {stored ? text.doneTitle : text.missedTitle}
        </h2>
        <p className={`${compact ? "mt-3 text-sm" : "mt-4"} leading-relaxed text-muted`}>{stored ? text.doneText : text.notStored}</p>
        <a
          href={chatUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${compact ? "mt-5" : "mt-6"} ${actionClass} flex w-full items-center justify-center gap-2 bg-gold px-6 py-3.5 text-sm font-bold text-navy hover:bg-gold-dark`}
        >
          <WhatsAppIcon className="h-5 w-5" />
          {text.open}
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-ink">{text.eyebrow}</p>
      <h2 id={titleId} className={titleClass}>
        {text.title}
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">{text.text}</p>

      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true" inert>
        <label htmlFor={`${formId}-website`}>Website</label>
        <input id={`${formId}-website`} name="company_website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className={compact ? "mt-5" : "mt-6"}>
        <label htmlFor={`${formId}-name`} className="text-sm font-bold">
          {site.contact.form.name} <span className="text-gold-ink">*</span>
        </label>
        <input
          id={`${formId}-name`}
          value={name}
          autoComplete="name"
          maxLength={80}
          onChange={(event) => {
            setName(event.target.value);
            setErrors((current) => ({ ...current, name: undefined }));
          }}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? `${formId}-name-error` : undefined}
          className={`mt-2 w-full border bg-white ${fieldClass} outline-none ${errors.name ? "border-red-800" : "border-navy/15 focus:border-gold"}`}
        />
        {errors.name ? (
          <p id={`${formId}-name-error`} className="mt-1 text-sm text-red-800">
            {errors.name}
          </p>
        ) : null}
      </div>

      <div className="mt-4">
        <label htmlFor={`${formId}-phone`} className="text-sm font-bold">
          {site.contact.form.phone} <span className="text-gold-ink">*</span>
        </label>
        <input
          id={`${formId}-phone`}
          value={phone}
          autoComplete="tel"
          inputMode="tel"
          placeholder="+7 (___) ___-__-__"
          onChange={(event) => {
            setPhone(formatPhone(event.target.value));
            setErrors((current) => ({ ...current, phone: undefined }));
          }}
          aria-invalid={errors.phone ? true : undefined}
          aria-describedby={errors.phone ? `${formId}-phone-error` : undefined}
          className={`mt-2 w-full border bg-white ${fieldClass} outline-none ${errors.phone ? "border-red-800" : "border-navy/15 focus:border-gold"}`}
        />
        {errors.phone ? (
          <p id={`${formId}-phone-error`} className="mt-1 text-sm text-red-800">
            {errors.phone}
          </p>
        ) : null}
      </div>

      <div className={compact ? "mt-4" : "mt-5"}>
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => {
              setConsent(event.target.checked);
              setErrors((current) => ({ ...current, consent: undefined }));
            }}
            className="mt-1 h-4 w-4 accent-navy"
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? `${formId}-consent-error` : undefined}
          />
          <span>
            {site.contact.form.consent}{" "}
            <a href={localePath(locale, "/privacy")} className="font-bold text-gold-ink underline-offset-4 hover:underline">
              {site.contact.form.privacy}
            </a>
          </span>
        </label>
        {errors.consent ? (
          <p id={`${formId}-consent-error`} className="mt-1 text-sm text-red-800">
            {errors.consent}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={sending}
        className={`${compact ? "mt-5" : "mt-6"} ${actionClass} flex w-full items-center justify-center gap-2 bg-gold px-6 py-3.5 text-sm font-bold text-navy hover:bg-gold-dark disabled:opacity-60`}
      >
        <WhatsAppIcon className="h-5 w-5" />
        {sending ? text.sending : text.submit}
      </button>
    </form>
  );
}
