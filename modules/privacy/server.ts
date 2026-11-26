import { defineServerModule } from "@/core/module";

export const privacy = defineServerModule({
  id: "privacy",
  pages: [{ path: "/privacy", changeFrequency: "yearly", priority: 0.3 }],
});
