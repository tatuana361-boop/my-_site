import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPrivacy, getSite, isLocale } from "@/content";
import { ogImage, openGraph, pageAlternates } from "@/core/seo";
import { Container } from "@/core/ui/ui";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const privacy = getPrivacy(lang);
  const title = `${privacy.title} | ${getSite(lang).brand.name}`;
  const image = ogImage(lang);
  return {
    title: privacy.title,
    description: privacy.description,
    alternates: pageAlternates(lang, "/privacy"),
    openGraph: { ...openGraph(lang, "/privacy", title, privacy.description), images: [image] },
    twitter: { card: "summary_large_image", title, description: privacy.description, images: [image] },
  };
}

export default async function PrivacyPage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const privacy = getPrivacy(lang);
  const ui = getSite(lang).ui.privacyPage;

  return (
    <article className="bg-white py-16 md:py-24">
      <Container>
        <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-ink">{ui.eyebrow}</p>
        <h1 className="mt-3 font-serif text-4xl text-ink md:text-5xl">{privacy.title}</h1>
        <div className="mt-5 h-px w-16 bg-gold" aria-hidden="true" />
        <p className="mt-5 text-sm text-muted">
          {ui.updated} {privacy.updated}
        </p>
        <div className="mt-10 space-y-8">
          {privacy.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-serif text-2xl text-ink">{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-3 leading-relaxed text-muted">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
        </div>
      </Container>
    </article>
  );
}
