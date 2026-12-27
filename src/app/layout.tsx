import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "TurbanKnot | Luxury Ready-Made Wedding Pheta Rentals in Hubballi-Dharwad",
  description:
    "Ready-to-wear, pre-stitched wedding phetas in Royal Orange (Kesariya) and Classic Pink (Rani) for effortless grace in 5 seconds. Serving Hubballi-Dharwad & beyond.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF7F2] text-[#231F20]">
        {children}
      </body>
    </html>
  );
}
