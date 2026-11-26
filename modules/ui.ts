import type { UiModule } from "@/core/module";
import { chat } from "./chat/ui";
import { landing } from "./landing/ui";
import { leads } from "./leads/ui";

/** Интерфейсная часть фич: секции главной страницы и виджеты поверх сайта. */
export const uiModules: UiModule[] = [landing, leads, chat];

export function homeSections() {
  return uiModules.flatMap((module) => module.sections ?? []).sort((a, b) => a.order - b.order);
}

export function siteWidgets() {
  return uiModules.flatMap((module) => module.widgets ?? []);
}
