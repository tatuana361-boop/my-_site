import { after } from "next/server";
import { getSite, isLocale, type Locale } from "@/content";
import { fail, ok, readJsonObject } from "@/core/http";
import { logEvent } from "@/core/log";
import { defineServerModule } from "@/core/module";
import { notify, type Notification } from "@/core/notify";
import { leadErrors } from "@/core/validation";
import { saveLead } from "@/modules/crm/repo";

const languageNames: Record<Locale, string> = { ru: "русский", kk: "казахский", en: "английский" };
const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const leads = defineServerModule({
  id: "leads",
  routes: [
    {
      method: "POST",
      path: "/lead",
      rateLimit: {
        rules: [
          { limit: 8, windowMs: 10 * 60 * 1000, scope: "ip", publicOnly: true },
          { limit: 60, windowMs: 10 * 60 * 1000, scope: "all" },
        ],
        message: "Слишком много заявок. Напишите в WhatsApp или попробуйте позже.",
      },
      handler: async ({ request }) => {
        const body = await readJsonObject(request);
        if (!body) return fail(400, "Не удалось прочитать заявку.");

        if (body.company_website) return ok({ bot: true });

        const startedAt = Number(body.startedAt);
        const elapsed = Date.now() - startedAt;
        if (!Number.isFinite(startedAt) || (elapsed >= 0 && elapsed < 1500) || elapsed > 24 * 60 * 60 * 1000) {
          return fail(400, "Не удалось отправить заявку. Обновите страницу и попробуйте ещё раз.");
        }

        const locale: Locale = isLocale(body.locale) ? body.locale : "ru";
        const copy = getSite(locale).ui.form;
        const fields = {
          name: String(body.name || ""),
          phone: String(body.phone || ""),
          email: String(body.email || ""),
          comment: String(body.comment || ""),
          consent: Boolean(body.consent),
        };
        const errors = leadErrors(fields, copy.errors);
        if (Object.keys(errors).length > 0) return fail(400, copy.failed, { errors });

        const lead = {
          name: fields.name.trim(),
          phone: fields.phone.trim(),
          email: fields.email.trim(),
          comment: fields.comment.trim(),
        };
        const languageNote = locale === "ru" ? "" : `Язык сайта: ${languageNames[locale]}`;
        const notification: Notification = {
          text: [
            "Новая заявка с сайта FORENSIC PARTNER",
            `Имя: ${lead.name}`,
            `Телефон: ${lead.phone}`,
            lead.email ? `Email: ${lead.email}` : "",
            lead.comment ? `Ситуация: ${lead.comment}` : "",
            languageNote,
          ]
            .filter(Boolean)
            .join("\n"),
          data: lead,
        };
        const requestId = typeof body.requestId === "string" && requestIdPattern.test(body.requestId) ? body.requestId : "";

        let saved: ReturnType<typeof saveLead>;
        try {
          saved = saveLead(
            {
              ...lead,
              comment: languageNote
                ? `${lead.comment || "Заявка на консультацию без комментария."}\n\n${languageNote}`
                : lead.comment,
            },
            requestId,
          );
        } catch (error) {
          logEvent("lead_save_failed", { locale, name: error instanceof Error ? error.name : "Error" });
          after(() => notify(notification));
          return fail(503, copy.failed);
        }

        if (!saved.ok) return fail(409, copy.conflict);
        if (!saved.replay) after(() => notify(notification));
        return ok({ accepted: true });
      },
    },
  ],
});
