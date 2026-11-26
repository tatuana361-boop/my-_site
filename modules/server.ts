import type { ServerModule } from "@/core/module";
import { admin } from "./admin/server";
import { chat } from "./chat/server";
import { crm } from "./crm/server";
import { landing } from "./landing/server";
import { leads } from "./leads/server";
import { privacy } from "./privacy/server";

/** Серверная часть фич: API-роуты, таблицы БД, страницы для sitemap. Порядок задаёт порядок в sitemap. */
export const serverModules: ServerModule[] = [landing, privacy, crm, admin, leads, chat];
