import type { Site } from "@/content";
import { Container, SectionTitle } from "@/core/ui/ui";

export function WhyUs({ site }: { site: Site }) {
  const why = site.why;

  return (
    <section id={why.id} className="scroll-mt-24 bg-white py-20 md:py-28">
      <Container>
        <SectionTitle eyebrow={why.eyebrow} title={why.title} singleLine />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {why.items.map((item, index) => (
            <article key={item.title} className="border-l-[3px] border-gold bg-mist p-6 md:p-8">
              <p className="font-serif text-sm text-gold-ink">{String(index + 1).padStart(2, "0")}</p>
              <h3 className="mt-3 font-serif text-xl text-ink hyphens-auto sm:text-2xl">{item.title}</h3>
              <p className="mt-3 leading-relaxed text-muted">{item.text}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
