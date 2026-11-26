import type { Site } from "@/content";
import { ForensicParticleNetwork } from "./ForensicParticleNetwork";
import { Container } from "@/core/ui/ui";

export function Hero({ site }: { site: Site }) {
  return (
    <section id="top" className="navy-surface relative overflow-hidden text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 h-[28rem] w-[28rem] rounded-full border border-gold/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 top-8 h-80 w-80 rounded-full border border-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full border border-white/10"
      />

      <ForensicParticleNetwork />

      <Container className="relative z-10 py-20 text-center md:py-28 md:text-left lg:py-32">
        <div data-hero-copy className="md:max-w-[58%]">
          <h1 className="font-serif text-4xl leading-[1.15] text-gold sm:text-5xl lg:text-6xl">
            {site.hero.title}
          </h1>
          <p className="mt-5 text-sm tracking-wide text-white/75 sm:text-base">{site.hero.subtitle}</p>
        </div>
      </Container>
    </section>
  );
}
