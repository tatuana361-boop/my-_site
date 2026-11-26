import {
  adminPasswordConfigured,
  adminToken,
  applyAdminCookie,
  clearAdminCookie,
  createAdminSession,
  destroyAdminSession,
  passwordMatches,
} from "@/core/auth";
import { fail, ok, readJsonObject } from "@/core/http";
import { defineServerModule } from "@/core/module";
import { createLimiter } from "@/core/rate-limit";
import { adminSchema } from "./schema";

const tooManyMessage = "Слишком много попыток. Подождите и попробуйте снова.";
const failures = createLimiter(30, 15 * 60 * 1000);

export const admin = defineServerModule({
  id: "admin",
  schema: adminSchema,
  routes: [
    {
      method: "POST",
      path: "/admin/login",
      rateLimit: { rules: [{ limit: 8, windowMs: 15 * 60 * 1000, scope: "ip" }], message: tooManyMessage },
      handler: async ({ request }) => {
        if (failures.blocked("all")) return fail(429, tooManyMessage);
        if (!adminPasswordConfigured()) {
          return fail(503, "Вход не настроен: задайте ADMIN_PASSWORD не короче 12 символов в .env и перезапустите сайт.");
        }

        const body = await readJsonObject(request);
        const password = typeof body?.password === "string" ? body.password : "";
        if (!passwordMatches(password)) {
          failures.hit("all");
          return fail(401, "Неверный пароль.");
        }

        const session = createAdminSession();
        const response = ok();
        applyAdminCookie(request, response, session.token, session.maxAge);
        return response;
      },
    },
    {
      method: "POST",
      path: "/admin/logout",
      handler: async ({ request }) => {
        destroyAdminSession(await adminToken());
        const response = ok();
        clearAdminCookie(request, response);
        return response;
      },
    },
  ],
});
