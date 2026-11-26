"use client";

import { useEffect, useState } from "react";
import { localePath } from "@/content/locales";
import { emailHref, telHref } from "@/core/whatsapp";
import { LinkedInIcon, MailIcon, MarkIcon, PhoneIcon, PinIcon, WhatsAppIcon } from "./Icons";
import { useLocale, useSite } from "./SiteProvider";
import { WhatsAppGateButton } from "./WhatsAppGate";

export function Footer() {
  const site = useSite();
  const locale = useLocale();
  // Страницы собираются статически: год из сборки устареет, а другой год при гидратации —
  // это расхождение с серверным HTML. Поэтому год появляется только в браузере.
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => setYear(new Date().getFullYear()), []);
  const mail = emailHref();
  const phoneIsLink = !site.contacts.phoneDisplay.includes("[");
  const socials = [
    site.contacts.linkedin
      ? { label: "LinkedIn", href: site.contacts.linkedin, icon: <LinkedInIcon /> }
      : null,
    site.contacts.instagram ? { label: "Instagram", href: site.contacts.instagram, icon: null } : null,
    site.contacts.telegram ? { label: "Telegram", href: site.contacts.telegram, icon: null } : null,
  ].filter((item) => item && item.href);

  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 md:px-8 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <MarkIcon />
            <div>
              <p className="font-serif tracking-[0.14em]">FORENSIC</p>
              <p className="text-[0.68rem] font-bold tracking-[0.28em] text-gold">PARTNER</p>
            </div>
          </div>
          <p className="mt-5 max-w-sm leading-relaxed text-white/75">{site.brand.slogan}</p>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{site.ui.footerContacts}</p>
          <ul className="mt-4 space-y-3 text-white/85">
            <li className="flex items-center gap-2">
              <PinIcon className="h-4 w-4 text-gold" />
              {site.brand.city}
            </li>
            <li className="flex items-center gap-2">
              <PhoneIcon className="h-4 w-4 text-gold" />
              {phoneIsLink ? (
                <a href={telHref()} className="hover:text-gold">
                  {site.contacts.phoneDisplay}
                </a>
              ) : (
                site.contacts.phoneDisplay
              )}
            </li>
            <li className="flex items-center gap-2">
              <MailIcon className="h-4 w-4 text-gold" />
              {mail ? (
                <a href={mail} className="hover:text-gold">
                  {site.contacts.email}
                </a>
              ) : (
                site.contacts.email
              )}
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{site.ui.footerConnect}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <WhatsAppGateButton
              ariaLabel="WhatsApp"
              className="inline-flex h-11 w-11 items-center justify-center border border-white/20 hover:border-gold hover:text-gold"
            >
              <WhatsAppIcon />
            </WhatsAppGateButton>
            {socials.map((item) =>
              item ? (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.label}
                  className="inline-flex h-11 items-center border border-white/20 px-4 text-sm hover:border-gold hover:text-gold"
                >
                  {item.icon ?? item.label}
                </a>
              ) : null,
            )}
          </div>
          <a href={localePath(locale, "/privacy")} className="mt-6 inline-block text-sm text-white/75 underline-offset-4 hover:text-gold hover:underline">
            {site.footer.privacy}
          </a>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto w-full max-w-6xl px-5 py-5 text-sm text-white/60 md:px-8">
          © {year ? `${year} ` : ""}
          {site.brand.name}. {site.footer.rights}
        </p>
      </div>
    </footer>
  );
}
