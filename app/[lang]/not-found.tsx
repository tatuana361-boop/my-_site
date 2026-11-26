"use client";

import { useLocale, useSite } from "@/core/ui/SiteProvider";
import { buttonClass, Container } from "@/core/ui/ui";
import { localePath } from "@/content/locales";

export default function NotFound() {
  const text = useSite().ui.notFound;
  const locale = useLocale();

  return (
    <Container className="py-24">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-ink">404</p>
      <h1 className="mt-3 font-serif text-4xl text-ink">{text.title}</h1>
      <p className="mt-4 max-w-xl text-lg text-muted">{text.text}</p>
      <a href={localePath(locale, "/")} className={`${buttonClass("navy")} mt-8`}>
        {text.home}
      </a>
    </Container>
  );
}
