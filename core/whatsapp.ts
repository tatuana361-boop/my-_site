import type { Site } from "@/content";
import { contacts } from "@/content/shared";

export function whatsappHref(text = "") {
  const base = `https://wa.me/${contacts.phoneDigits}`;
  if (!text) return base;
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function telHref() {
  return `tel:+${contacts.phoneDigits}`;
}

export function emailHref() {
  return contacts.email.includes("@") ? `mailto:${contacts.email}` : undefined;
}

export function leadToWhatsappText(
  lead: {
    name: string;
    phone: string;
    email?: string;
    comment?: string;
  },
  labels: Site["ui"]["whatsapp"],
) {
  const lines = [labels.leadIntro, `${labels.name}: ${lead.name}`, `${labels.phone}: ${lead.phone}`];
  if (lead.email) lines.push(`${labels.email}: ${lead.email}`);
  if (lead.comment) lines.push(`${labels.situation}: ${lead.comment}`);
  return lines.join("\n");
}
