import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { getSite, isLocale } from "@/content";

export const alt = "FORENSIC PARTNER — Forensic & Anti-Fraud Advisory";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Params = { lang: string };

export default async function OpenGraphImage({ params }: { params: Promise<Params> | Params }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const site = getSite(lang);
  const font = await readFile(join(process.cwd(), "assets/fonts/PTSans-Regular.ttf"));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0B1E35",
          color: "#FFFFFF",
          padding: "72px",
          fontFamily: "PT Sans",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 4, color: "#C9A15A" }}>FORENSIC PARTNER</div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            fontSize: 64,
            lineHeight: 1.15,
            color: "#C9A15A",
          }}
        >
          Forensic & Anti-Fraud Advisory
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#FFFFFF" }}>{site.hero.subtitle}</div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "PT Sans", data: font, weight: 400, style: "normal" }],
    },
  );
}
