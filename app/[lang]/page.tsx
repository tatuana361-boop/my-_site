import { notFound } from "next/navigation";
import { getSite, isLocale } from "@/content";
import { jsonLd } from "@/core/seo";
import { homeSections } from "@/modules/ui";

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const site = getSite(lang);
  const data = jsonLd(site, lang);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
      />
      {homeSections().map(({ id, Component }) => (
        <Component key={id} site={site} locale={lang} />
      ))}
    </>
  );
}
