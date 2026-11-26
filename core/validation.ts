import type { Site } from "@/content";

export function formatPhone(raw: string) {
  let digits = raw.replace(/\D/g, "");

  if (digits.startsWith("8") && digits.length > 10) {
    digits = `7${digits.slice(1)}`;
  }

  // Префикс +7 в поле и полный международный номер не должны съедать первую «7»
  // казахстанского номера (701, 707, 747…).
  if (digits.startsWith("7") && (raw.includes("+") || digits.length > 10)) {
    digits = digits.slice(1);
  }

  digits = digits.slice(0, 10);

  if (!digits) return raw.trim() ? "+7" : "";

  let formatted = `+7 (${digits.slice(0, 3)}`;
  if (digits.length >= 3) formatted += ")";
  if (digits.length > 3) formatted += ` ${digits.slice(3, 6)}`;
  if (digits.length > 6) formatted += `-${digits.slice(6, 8)}`;
  if (digits.length > 8) formatted += `-${digits.slice(8, 10)}`;
  return formatted;
}

export function phoneDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("7") ? digits : "";
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type LeadFields = {
  name: string;
  phone: string;
  email: string;
  comment: string;
  consent: boolean;
};

export type LeadErrorMessages = Site["ui"]["form"]["errors"];

const defaultMessages: LeadErrorMessages = {
  name: "Укажите имя",
  nameLong: "Имя слишком длинное",
  phone: "Укажите телефон в формате +7 (___) ___-__-__",
  consent: "Нужно согласие на обработку персональных данных",
  email: "Проверьте адрес электронной почты",
  comment: "Сократите комментарий до 2000 символов",
};

export function identityErrors(
  fields: { name: string; phone: string; consent: boolean },
  messages: LeadErrorMessages = defaultMessages,
) {
  const errors: Partial<Record<"name" | "phone" | "consent", string>> = {};
  const name = fields.name.trim();

  if (name.length < 2) errors.name = messages.name;
  else if (name.length > 80) errors.name = messages.nameLong;

  if (!phoneDigits(fields.phone)) errors.phone = messages.phone;
  if (!fields.consent) errors.consent = messages.consent;

  return errors;
}

export function leadErrors(fields: LeadFields, messages: LeadErrorMessages = defaultMessages) {
  const errors: Partial<Record<keyof LeadFields, string>> = {
    ...identityErrors(fields, messages),
  };

  const email = fields.email.trim();
  if (email && (!emailPattern.test(email) || email.length > 120)) {
    errors.email = messages.email;
  }

  if (fields.comment.trim().length > 2000) errors.comment = messages.comment;

  return errors;
}
