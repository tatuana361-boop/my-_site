"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { languages, localePath, stripLocale, switcherOrder } from "@/content/locales";
import { CloseIcon, MarkIcon, MenuIcon } from "./Icons";
import { useLocale, useSite } from "./SiteProvider";
import { buttonClass } from "./ui";
import { WhatsAppGatePopover } from "./WhatsAppGate";

export function Header() {
  const site = useSite();
  const locale = useLocale();
  const home = localePath(locale, "/");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const toggleRef = useRef<HTMLButtonElement>(null);

  function closeAndScroll(hash: string) {
    setOpen(false);
    if (window.location.pathname !== home) return;
    const id = hash.replace("#", "");
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    // На ширине xl меню и его кнопка скрыты, поэтому открытое меню нужно закрыть,
    // иначе прокрутка страницы останется заблокированной.
    const desktop = window.matchMedia("(min-width: 1280px)");
    const onDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onDesktop);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onDesktop);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    const elements = site.nav
      .map((item) => item.href.slice(1))
      .filter((id) => id !== "contact")
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.2, 0.5] },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [site.nav]);

  return (
    <header className="sticky top-0 z-50">
      <div className="h-0.5 bg-gold" />
      <div className="border-b border-white/10 bg-navy/95 text-white backdrop-blur">
        <div className="mx-auto flex h-[4.5rem] w-full max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-5 md:px-8">
          <a href={`${home}#top`} className="flex shrink-0 items-center gap-2 sm:gap-3">
            <MarkIcon />
            <span className="leading-tight">
              <span className="block font-serif text-sm tracking-[0.14em]">FORENSIC</span>
              <span className="block text-[0.68rem] font-bold tracking-[0.28em] text-gold">PARTNER</span>
            </span>
          </a>

          <nav className="hidden items-center gap-6 xl:flex" aria-label={site.ui.mainMenu}>
            {site.nav.map((item) => {
              if (item.href === "#contact") {
                return (
                  <WhatsAppGatePopover
                    key={item.href}
                    buttonClassName="text-sm text-white/85 transition-colors hover:text-gold aria-expanded:text-gold"
                    panelClassName="absolute left-1/2 top-full z-10 w-[22rem] -translate-x-1/2 pt-[2.125rem]"
                  >
                    {item.label}
                  </WhatsAppGatePopover>
                );
              }
              const current = active === item.href.slice(1);
              return (
                <a
                  key={item.href}
                  href={`${home}${item.href}`}
                  aria-current={current ? "true" : undefined}
                  className={`text-sm transition-colors hover:text-gold ${current ? "text-gold" : "text-white/85"}`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <LanguageSwitcher />
            <a href={`${home}${site.cta.href}`} className={`${buttonClass("gold")} max-md:hidden`}>
              {site.cta.label}
            </a>
            <button
              ref={toggleRef}
              type="button"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-white/25 xl:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? site.ui.closeMenu : site.ui.openMenu}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </div>

      {open ? (
        <nav
          id="mobile-menu"
          className="max-h-[calc(100dvh-4.625rem)] overflow-y-auto border-b border-white/10 bg-navy px-5 py-4 text-white xl:hidden"
          aria-label={site.ui.mobileMenu}
        >
          <ul className="space-y-1">
            {site.nav.map((item) => (
              <li key={item.href}>
                {item.href === "#contact" ? (
                  <WhatsAppGatePopover
                    hover={false}
                    buttonClassName="block w-full py-3 text-left text-lg aria-expanded:text-gold"
                    panelClassName="pb-3"
                  >
                    {item.label}
                  </WhatsAppGatePopover>
                ) : (
                  <a href={`${home}${item.href}`} className="block py-3 text-lg" onClick={() => closeAndScroll(item.href)}>
                    {item.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
          <a
            href={`${home}${site.cta.href}`}
            className={`${buttonClass("gold")} mt-3 w-full`}
            onClick={() => closeAndScroll(site.cta.href)}
          >
            {site.cta.label}
          </a>
        </nav>
      ) : null}
    </header>
  );
}

function LanguageSwitcher() {
  const site = useSite();
  const locale = useLocale();
  const path = stripLocale(usePathname() || "/");
  const [hash, setHash] = useState("");

  useEffect(() => {
    const sync = () => setHash(window.location.hash);
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  return (
    <nav aria-label={site.ui.language} className="flex shrink-0 border border-white/25">
      {switcherOrder.map((code) => {
        const current = code === locale;
        return (
          <a
            key={code}
            href={`${localePath(code, path)}${hash}`}
            hrefLang={languages[code].htmlLang}
            lang={languages[code].htmlLang}
            title={languages[code].name}
            aria-label={languages[code].name}
            aria-current={current ? "page" : undefined}
            className={`inline-flex h-11 min-w-9 items-center justify-center px-1.5 text-xs font-bold tracking-wide transition-colors sm:px-2.5 ${
              current ? "bg-gold text-navy" : "text-white/80 hover:text-gold"
            }`}
          >
            {languages[code].short}
          </a>
        );
      })}
    </nav>
  );
}
