import { defineUiModule } from "@/core/module";
import { Contact } from "./Contact";

// Contact — клиентский компонент и берёт тексты из SiteProvider; без обёртки
// весь объект site ушёл бы в его props и второй раз сериализовался в RSC-ответ.
function ContactSection() {
  return <Contact />;
}

export const leads = defineUiModule({
  id: "leads",
  sections: [{ id: "contact", order: 100, Component: ContactSection }],
});
