import { defineUiModule } from "@/core/module";
import { About } from "./About";
import { Hero } from "./Hero";
import { Services } from "./Services";
import { WhyUs } from "./WhyUs";

export const landing = defineUiModule({
  id: "landing",
  sections: [
    { id: "hero", order: 10, Component: Hero },
    { id: "about", order: 20, Component: About },
    { id: "services", order: 30, Component: Services },
    { id: "why", order: 40, Component: WhyUs },
  ],
});
