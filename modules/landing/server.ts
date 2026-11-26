import { defineServerModule } from "@/core/module";

export const landing = defineServerModule({
  id: "landing",
  pages: [{ path: "/", changeFrequency: "monthly", priority: 1 }],
});
