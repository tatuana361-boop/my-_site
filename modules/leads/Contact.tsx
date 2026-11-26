"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { localePath } from "@/content/locales";
import { useLocale, useSite } from "@/core/ui/SiteProvider";
import { buttonClass, Container, NumberBadge } from "@/core/ui/ui";
import { formatPhone, leadErrors, type LeadFields } from "@/core/validation";
import { leadToWhatsappText, whatsappHref } from "@/core/whatsapp";

const initialFields: LeadFields = {
  name: "",
  phone: "",
  email: "",
  comment: "",
  consent: false,
};

export function Contact() {
  const site = useSite();
  const locale = useLocale();
  const contact = site.contact;
  const text = site.ui.form;
  const formId = useId();
  const successRef = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(Date.now());
  const requestId = useRef("");
  if (!requestId.current) requestId.current = crypto.randomUUID();
  const [fields, setFields] = useState<LeadFields>(initialFields);
  const [errors, setErrors] = useState<Partial<Record<keyof LeadFields, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [formError, setFormError] = useState("");
  const [fallbackUrl, setFallbackUrl] = useState("");

  useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  function update<K extends keyof LeadFields>(key: K, value: LeadFields[K]) {
    setFields((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = leadErrors(fields, text.errors);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setStatus("idle");
      return;
    }

    setStatus("sending");
    setFormError("");

    const payload = {
      name: fields.name.trim(),
      phone: fields.phone,
      email: fields.email.trim(),
      comment: fields.comment.trim(),
      consent: fields.consent,
      company_website: String(new FormData(event.currentTarget).get("company_website") || ""),
      startedAt: startedAt.current,
      requestId: requestId.current,
      locale,
    };

    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20000),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        accepted?: boolean;
        bot?: boolean;
        error?: string;
        errors?: Partial<Record<keyof LeadFields, string>>;
      };

      if (data.bot) {
        setStatus("success");
        return;
      }

      if (!response.ok || !data.ok || !data.accepted) {
        setStatus("error");
        setErrors((current) => ({ ...current, ...(data.errors ?? {}) }));
        setFormError(response.status === 429 ? text.tooMany : data.error || text.failed);
        setFallbackUrl(whatsappHref(leadToWhatsappText(payload, site.ui.whatsapp)));
        return;
      }

      setFallbackUrl("");
      setStatus("success");
    } catch {
      setStatus("error");
      setFormError(text.offline);
      setFallbackUrl(whatsappHref(leadToWhatsappText(payload, site.ui.whatsapp)));
    }
  }

  return (
    <section id={contact.id} className="navy-surface relative scroll-mt-24 overflow-hidden py-20 text-white md:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 -top-24 h-80 w-80 rounded-full border border-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-16 h-96 w-96 rounded-full border border-gold/20"
      />

      <Container className="relative grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">{contact.eyebrow}</p>
          <h2 className="mt-3 max-w-xl font-serif text-3xl leading-tight md:text-[2.6rem]">{contact.title}</h2>
          <div className="mt-5 h-px w-16 bg-gold" aria-hidden="true" />
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/80">{contact.subtitle}</p>
          <ol className="mt-8 space-y-5">
            {contact.steps.map((step, index) => (
              <li key={step} className="flex items-center gap-4">
                <NumberBadge value={String(index + 1).padStart(2, "0")} size="sm" />
                <span className="text-lg">{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="bg-white p-6 text-ink shadow-[0_20px_60px_rgba(0,0,0,0.18)] md:p-8">
          {status === "success" ? (
            <div>
              <h3 ref={successRef} tabIndex={-1} className="font-serif text-3xl text-ink outline-none">
                {contact.form.successTitle}
              </h3>
              <p className="mt-4 text-lg leading-relaxed text-muted">{contact.form.successText}</p>
              {fallbackUrl ? (
                <>
                  <p className="mt-4 text-sm leading-relaxed text-muted">{text.fallbackText}</p>
                  <a
                    href={fallbackUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${buttonClass("gold")} mt-4 w-full`}
                  >
                    {text.fallbackButton}
                  </a>
                </>
              ) : null}
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate>
              <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true" inert>
                <label htmlFor={`${formId}-website`}>Website</label>
                <input id={`${formId}-website`} name="company_website" type="text" tabIndex={-1} autoComplete="off" />
              </div>

              <Field
                id={`${formId}-name`}
                label={contact.form.name}
                required
                error={errors.name}
                value={fields.name}
                autoComplete="name"
                onChange={(value) => update("name", value)}
              />
              <Field
                id={`${formId}-phone`}
                label={contact.form.phone}
                required
                error={errors.phone}
                value={fields.phone}
                autoComplete="tel"
                inputMode="tel"
                placeholder="+7 (___) ___-__-__"
                onChange={(value) => update("phone", formatPhone(value))}
              />
              <Field
                id={`${formId}-email`}
                label={contact.form.email}
                hint={contact.form.emailHint}
                error={errors.email}
                value={fields.email}
                type="email"
                autoComplete="email"
                onChange={(value) => update("email", value)}
              />

              <div className="mt-4">
                <label htmlFor={`${formId}-comment`} className="text-sm font-bold text-ink">
                  {contact.form.comment}{" "}
                  <span className="font-normal text-muted">({contact.form.emailHint})</span>
                </label>
                <textarea
                  id={`${formId}-comment`}
                  value={fields.comment}
                  placeholder={contact.form.commentPlaceholder}
                  rows={4}
                  onChange={(event) => update("comment", event.target.value)}
                  aria-invalid={errors.comment ? true : undefined}
                  aria-describedby={errors.comment ? `${formId}-comment-error` : undefined}
                  className={fieldClass(Boolean(errors.comment))}
                />
                {errors.comment ? (
                  <p id={`${formId}-comment-error`} className="mt-1 text-sm text-red-800">
                    {errors.comment}
                  </p>
                ) : null}
              </div>

              <div className="mt-5">
                <label className="flex items-start gap-3 text-sm leading-relaxed">
                  <input
                    type="checkbox"
                    checked={fields.consent}
                    onChange={(event) => update("consent", event.target.checked)}
                    className="mt-1 h-4 w-4 accent-navy"
                    aria-invalid={errors.consent ? true : undefined}
                    aria-describedby={errors.consent ? `${formId}-consent-error` : undefined}
                  />
                  <span>
                    {contact.form.consent}{" "}
                    <a href={localePath(locale, "/privacy")} className="font-bold text-gold-ink underline-offset-4 hover:underline">
                      {contact.form.privacy}
                    </a>
                  </span>
                </label>
                {errors.consent ? (
                  <p id={`${formId}-consent-error`} className="mt-1 text-sm text-red-800">
                    {errors.consent}
                  </p>
                ) : null}
              </div>

              {formError ? (
                <p className="mt-4 text-sm text-red-800" role="alert">
                  {formError}
                </p>
              ) : null}
              {status === "error" && fallbackUrl ? (
                <a href={fallbackUrl} target="_blank" rel="noopener noreferrer" className={`${buttonClass("gold")} mt-4 w-full`}>
                  {text.fallbackButton}
                </a>
              ) : null}

              <button type="submit" className={`${buttonClass("gold")} mt-6 w-full`} disabled={status === "sending"}>
                {status === "sending" ? contact.form.sending : contact.form.submit}
              </button>

              <noscript>
                <p className="mt-4 text-sm text-muted">{text.noscript}</p>
              </noscript>
            </form>
          )}
        </div>
      </Container>
    </section>
  );
}

function fieldClass(invalid: boolean) {
  return `mt-2 w-full border bg-white px-4 py-3 text-ink outline-none ${invalid ? "border-red-800" : "border-navy/15 focus:border-gold"}`;
}

function Field({
  id,
  label,
  value,
  onChange,
  error,
  required,
  hint,
  type = "text",
  autoComplete,
  inputMode,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  hint?: string;
  type?: string;
  autoComplete?: string;
  inputMode?: "tel" | "email" | "text";
  placeholder?: string;
}) {
  return (
    <div className="mt-4 first:mt-0">
      <label htmlFor={id} className="text-sm font-bold text-ink">
        {label}
        {required ? <span className="text-gold-ink"> *</span> : null}
        {hint ? <span className="font-normal text-muted"> ({hint})</span> : null}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-required={required || undefined}
        className={fieldClass(Boolean(error))}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-800">
          {error}
        </p>
      ) : null}
    </div>
  );
}
