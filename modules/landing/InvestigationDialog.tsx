"use client";

import { useCallback, useId, useRef, useState } from "react";
import type { ServiceItem } from "@/content";
import { CloseIcon } from "@/core/ui/Icons";
import { useSite } from "@/core/ui/SiteProvider";
import { buttonClass, NumberBadge } from "@/core/ui/ui";
import { useDialog } from "@/core/ui/useDialog";

export function InvestigationDialog({ service }: { service: ServiceItem }) {
  const ui = useSite().ui;
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const close = useCallback(() => setOpen(false), []);
  const panelRef = useDialog<HTMLDivElement>(open, close, closeRef);

  function apply() {
    setOpen(false);
    window.setTimeout(() => {
      const contact = document.getElementById("contact");
      contact?.querySelector<HTMLInputElement>('input[autocomplete="name"]')?.focus({ preventScroll: true });
      contact?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex h-full flex-col border-l-[3px] border-gold bg-white p-6 text-left shadow-[0_10px_30px_rgba(11,30,53,0.05)] transition hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(11,30,53,0.08)]"
      >
        <NumberBadge value={service.id} />
        <h3 className="mt-5 font-serif text-2xl leading-snug text-ink">{service.title}</h3>
        <p className="mt-3 flex-1 leading-relaxed text-muted">{service.summary}</p>
        <span className="mt-6 text-sm font-bold text-gold-ink">{ui.service.more}</span>
      </button>

      {open ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center p-3 sm:items-center sm:p-6">
          <button
            type="button"
            tabIndex={-1}
            aria-label={ui.close}
            className="absolute inset-0 bg-navy/70"
            onClick={close}
          />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="relative max-h-[min(90vh,52rem)] w-full max-w-3xl overflow-y-auto bg-white p-6 shadow-[0_24px_80px_rgba(11,30,53,0.28)] sm:p-8"
          >
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label={ui.close}
              className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center text-navy hover:text-gold-ink"
            >
              <CloseIcon />
            </button>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-ink">{ui.service.label} {service.id}</p>
            <div className="mt-4 flex items-start gap-4 pr-10">
              <NumberBadge value={service.id} size="lg" />
              <h2 id={titleId} className="font-serif text-3xl leading-tight text-ink">
                {service.detailTitle}
              </h2>
            </div>
            <div className="mt-5 h-px w-16 bg-gold" aria-hidden="true" />
            <p className="mt-6 text-lg leading-relaxed text-muted">{service.description}</p>
            <blockquote className="mt-8 border-l-[3px] border-gold bg-mist p-6">
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-gold-ink">{ui.service.example}</h3>
              <p className="mt-4 font-serif text-xl italic leading-relaxed text-ink">{service.example}</p>
            </blockquote>
            <div className="mt-6 border border-line bg-mist p-6">
              <h3 className="font-serif text-2xl text-ink">{ui.service.howWeWork}</h3>
              <ol className="mt-5 space-y-4">
                {service.steps.map((step, stepIndex) => (
                  <li key={step} className="flex gap-4 leading-relaxed">
                    <span className="font-serif text-gold-ink">{String(stepIndex + 1).padStart(2, "0")}</span>
                    <span className="text-ink">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
            <button
              type="button"
              className={`${buttonClass("gold")} mt-8 w-full sm:w-auto`}
              onClick={apply}
            >
              {ui.service.apply}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
