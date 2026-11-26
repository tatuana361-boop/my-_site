import { PT_Sans, Roboto_Slab } from "next/font/google";

// cyrillic-ext нужен для казахских букв (ә, ғ, қ, ң, ө, ұ, ү, һ, і).
export const ptSans = PT_Sans({
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  weight: ["400", "700"],
  variable: "--font-pt",
  display: "swap",
});

export const robotoSlab = Roboto_Slab({
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-slab",
  display: "swap",
});
