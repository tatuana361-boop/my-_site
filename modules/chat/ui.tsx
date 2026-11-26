import { defineUiModule } from "@/core/module";
import { ChatWidget } from "./ChatWidget";

export const chat = defineUiModule({
  id: "chat",
  widgets: [ChatWidget],
});
