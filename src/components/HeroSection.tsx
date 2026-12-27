"use client";

import Image from "next/image";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";

interface HeroSectionProps {
  onOpenGoogleFormTab: () => void;
}

export function HeroSection({ onOpenGoogleFormTab }: HeroSectionProps) {
  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-[#E6DDD0] bg-[#FAF7F2]"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C6A15B]/50 bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#5A1224]">
              <Sparkles className="h-3.5 w-3.5 text-[#C6A15B]" />
              Hubballi-Dharwad &amp; Beyond
            </div>

            <h1 className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#231F20] sm:text-5xl lg:text-[3.5rem]">
              Timeless Royal Elegance for Your{" "}
              <span className="italic text-[#5A1224]">Wedding Baraat.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#5C5552] sm:text-lg">
              Ready-to-wear, pre-stitched wedding phetas in classic Orange &amp;
              Pink—delivering effortless grace in 5 seconds. Serving
              Hubballi-Dharwad &amp; beyond.
            </p>

            <div className="flex flex-col gap-3.5 pt-2 sm:flex-row sm:items-center">
              <a
                href="#packages"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#5A1224] px-7 py-3.5 text-sm font-semibold text-[#FAF7F2] shadow-sm transition-all hover:bg-[#420B19] hover:ring-2 hover:ring-[#C6A15B]/60"
              >
                Explore Packages
                <ArrowRight className="h-4 w-4" />
              </a>

              <button
                type="button"
                onClick={onOpenGoogleFormTab}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#C6A15B] bg-[#FFFFFF] px-7 py-3.5 text-sm font-semibold text-[#5A1224] transition-all hover:bg-[#F3EDE2]"
              >
                Reserve via Google Form
              </button>
            </div>

            {/* Trust Strip */}
            <div className="pt-4 border-t border-[#E6DDD0]">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#5C5552] sm:text-sm sm:normal-case sm:tracking-normal">
                <span className="inline-flex items-center gap-1.5 text-[#231F20]">
                  <CheckCircle2 className="h-4 w-4 text-[#C6A15B]" />
                  110 Ready-Made Pieces
                </span>
                <span className="hidden sm:inline text-[#C6A15B]">•</span>
                <span className="inline-flex items-center gap-1.5 text-[#231F20]">
                  <CheckCircle2 className="h-4 w-4 text-[#C6A15B]" />
                  50/50 Trust Payment
                </span>
                <span className="hidden sm:inline text-[#C6A15B]">•</span>
                <span className="inline-flex items-center gap-1.5 text-[#231F20]">
                  <CheckCircle2 className="h-4 w-4 text-[#C6A15B]" />
                  Zero Tying Hassle
                </span>
              </div>
            </div>
          </div>

          {/* Couple Portrait */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#C6A15B]/50 bg-[#F3EDE2] shadow-[0_24px_60px_-15px_rgba(90,18,36,0.14)]">
                <Image
                  src="/images/hero-couple.png"
                  alt="Bride and groom wearing TurbanKnot Classic Pink and Royal Orange pre-stitched wedding phetas"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-top"
                />
              </div>

              {/* Subtle Editorial Caption Card */}
              <div className="mt-4 flex items-center justify-between rounded-xl border border-[#E6DDD0] bg-[#FFFFFF] px-4 py-3 sm:absolute sm:bottom-5 sm:left-5 sm:right-5 sm:mt-0 sm:bg-[#FAF7F2]/95 sm:backdrop-blur-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5A1224]">
                    Duo Theme Signature
                  </p>
                  <p className="text-sm text-[#5C5552]">
                    Kesariya Orange &amp; Rani Pink Organza Zari
                  </p>
                </div>
                <span className="rounded-full border border-[#C6A15B]/60 bg-[#FAF7F2] px-3 py-1 text-xs font-semibold text-[#5A1224]">
                  5-Sec Wear
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
