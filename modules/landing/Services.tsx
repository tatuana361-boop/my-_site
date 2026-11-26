import type { Site } from "@/content";
import { InvestigationDialog } from "./InvestigationDialog";
import { Container, SectionTitle } from "@/core/ui/ui";

export function Services({ site }: { site: Site }) {
  const services = site.services;

  return (
    <section id={services.id} className="scroll-mt-24 bg-mist py-20 md:py-28">
      <Container>
        <SectionTitle eyebrow={services.eyebrow} title={services.title} singleLine />
        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {services.items.map((service) => (
            <InvestigationDialog key={service.id} service={service} />
          ))}
        </div>
      </Container>
    </section>
  );
}
