import type { ReactNode } from "react";

export function Container({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`mx-auto w-full max-w-6xl px-5 md:px-8 ${className}`}>{children}</div>;
}

export function buttonClass(variant: "gold" | "ghost" | "navy" = "gold") {
  const variants = {
    gold: "bg-gold text-navy hover:bg-gold-dark",
    ghost: "border border-white/40 text-white hover:border-gold hover:text-gold",
    navy: "bg-navy text-white hover:bg-navy-light",
  };

  return `inline-flex items-center justify-center gap-2 px-6 py-3.5 text-center text-sm font-bold tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]}`;
}

export function NumberBadge({
  value,
  size = "md",
}: {
  value: string;
  size?: "sm" | "md" | "lg";
}) {
  const dim = {
    sm: "h-10 w-10 text-sm",
    md: "h-12 w-12 text-base",
    lg: "h-14 w-14 text-lg",
  }[size];

  return (
    <span
      className={`inline-flex ${dim} shrink-0 items-center justify-center rounded-full bg-navy font-serif font-semibold text-gold ring-1 ring-gold/40`}
    >
      {value}
    </span>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  subtitle,
  light = false,
  align = "left",
  singleLine = false,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  light?: boolean;
  align?: "left" | "center";
  singleLine?: boolean;
}) {
  const centered = align === "center";

  return (
    <div className={centered ? "mx-auto max-w-3xl text-center" : singleLine ? "max-w-none" : "max-w-3xl"}>
      {eyebrow ? (
        <p
          className={`text-xs font-bold uppercase tracking-[0.22em] ${light ? "text-gold" : "text-gold-ink"}`}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={`mt-3 font-serif leading-tight ${singleLine ? "text-3xl md:whitespace-nowrap md:text-[clamp(1.15rem,3.2vw,2.6rem)]" : "text-3xl md:text-[2.6rem]"} ${light ? "text-white" : "text-ink"}`}
      >
        {title}
      </h2>
      <div className={`mt-5 h-px w-16 bg-gold ${centered ? "mx-auto" : ""}`} aria-hidden="true" />
      {subtitle ? (
        <p className={`mt-5 text-lg leading-relaxed ${light ? "text-white/80" : "text-muted"}`}>
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
