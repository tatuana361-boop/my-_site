import { fail, ok, readJsonObject } from "@/core/http";
import { defineServerModule } from "@/core/module";
import { parseRegistryRequest, pdfAttachment } from "./export";
import { deleteThread, getThread, listThreads, listThreadsByIds, updateThread } from "./repo";
import { crmSchema } from "./schema";

const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const notFound = () => fail(404, "Обращение не найдено.");
const exportLimit = {
  rules: [{ limit: 10, windowMs: 10 * 60 * 1000, scope: "ip" as const }],
  message: "Слишком много выгрузок. Подождите несколько минут.",
};

export const crm = defineServerModule({
  id: "crm",
  schema: crmSchema,
  routes: [
    {
      method: "GET",
      path: "/admin/threads",
      auth: "admin",
      handler: () => {
        const listed = listThreads();
        return ok({ threads: listed.threads, truncated: listed.truncated });
      },
    },
    {
      method: "GET",
      path: "/admin/threads/:id",
      auth: "admin",
      handler: ({ params }) => {
        if (!idPattern.test(params.id)) return notFound();
        const thread = getThread(params.id);
        return thread ? ok({ thread }) : notFound();
      },
    },
    {
      method: "PATCH",
      path: "/admin/threads/:id",
      auth: "admin",
      handler: async ({ request, params }) => {
        if (!idPattern.test(params.id)) return notFound();

        const body = await readJsonObject(request);
        if (!body) return fail(400, "Некорректный запрос.");

        const thread = updateThread(params.id, {
          status: typeof body.status === "string" ? body.status : undefined,
          note: typeof body.note === "string" ? body.note : undefined,
        });
        return thread ? ok({ thread }) : notFound();
      },
    },
    {
      method: "DELETE",
      path: "/admin/threads/:id",
      auth: "admin",
      handler: ({ params }) => {
        if (!idPattern.test(params.id)) return notFound();
        return deleteThread(params.id) ? ok() : notFound();
      },
    },
    {
      method: "POST",
      path: "/admin/exports/appeals",
      auth: "admin",
      rateLimit: exportLimit,
      handler: async ({ request }) => {
        const parsed = parseRegistryRequest(await readJsonObject(request, 100_000));
        if (typeof parsed === "string") return fail(400, parsed);

        const threads = listThreadsByIds(parsed.ids);
        if (threads.length === 0) return fail(400, "Нет записей для выгрузки.");

        try {
          const { renderRegistryPdf, registryFilename } = await import("@/core/pdf/appeals");
          const bytes = await renderRegistryPdf(threads, parsed);
          return pdfAttachment(bytes, registryFilename());
        } catch (error) {
          console.error("PDF registry failed", error);
          return fail(500, "Не удалось сформировать PDF.");
        }
      },
    },
    {
      method: "GET",
      path: "/admin/exports/appeals/:id",
      auth: "admin",
      rateLimit: exportLimit,
      handler: async ({ params }) => {
        if (!idPattern.test(params.id)) return notFound();
        const thread = getThread(params.id);
        if (!thread) return notFound();

        try {
          const { appealFilename, renderAppealPdf } = await import("@/core/pdf/appeals");
          const bytes = await renderAppealPdf(thread);
          return pdfAttachment(bytes, appealFilename(thread.id));
        } catch (error) {
          console.error("PDF appeal failed", error);
          return fail(500, "Не удалось сформировать PDF.");
        }
      },
    },
  ],
});
