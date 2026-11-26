import type { Site } from "@/content";
import { CheckIcon } from "@/core/ui/Icons";
import { Container, SectionTitle } from "@/core/ui/ui";

export function About({ site }: { site: Site }) {
  const about = site.about;

  return (
    <section id={about.id} className="scroll-mt-24 bg-white py-20 md:py-28">
      <Container>
        <SectionTitle eyebrow={about.eyebrow} title={about.title} />
        <div className="mt-8 max-w-3xl space-y-4 text-lg leading-relaxed text-muted">
          {about.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {about.competencies.map((item) => (
            <article key={item.title} className="border-l-[3px] border-gold bg-mist p-6">
              <h3 className="font-serif text-2xl text-ink">{item.title}</h3>
              <p className="mt-3 leading-relaxed text-muted">{item.text}</p>
            </article>
          ))}
        </div>

        <div className="mt-12 border border-line bg-mist p-6 md:p-8">
          <h3 className="font-serif text-2xl text-ink">{about.audienceTitle}</h3>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {about.audience.map((item) => (
              <li key={item} className="flex gap-3 leading-relaxed text-ink">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy text-gold">
                  <CheckIcon />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
