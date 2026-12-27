import Image from "next/image";
import { MapPin, MessageCircle, Phone, Sparkles } from "lucide-react";
import { WHATSAPP_NUMBER } from "@/lib/catalog";

export function FutureVisionFooter() {
  return (
    <>
      {/* Future Vision Banner */}
      <section className="border-b border-[#E6DDD0] bg-[#FFFFFF] py-14 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#C6A15B]/60 bg-[#FAF7F2] px-6 py-10 text-center sm:px-12">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#C6A15B]/50 bg-[#FFFFFF] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#5A1224]">
              <Sparkles className="h-3.5 w-3.5 text-[#C6A15B]" />
              More Than Phetas
            </div>
            <h2 className="mt-4 font-serif text-3xl font-semibold text-[#231F20] sm:text-4xl">
              Growing With Your Celebrations
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-[#5C5552]">
              Beyond pheta rentals, TurbanKnot is expanding into curated wedding
              decor, baraat styling, and full event contracts.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#FAF7F2] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-12 md:items-start">
            <div className="md:col-span-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="relative h-14 w-14 overflow-hidden rounded-xl border border-[#C6A15B]/50 bg-[#FFFFFF] p-1">
                  <Image
                    src="/images/logo-turbanknot.png"
                    alt="TurbanKnot Royal Crest"
                    fill
                    loading="lazy"
                    sizes="56px"
                    className="object-contain"
                  />
                </div>
                <div>
                  <span className="font-serif text-2xl font-semibold text-[#5A1224]">
                    TurbanKnot
                  </span>
                  <p className="flex items-center gap-1 text-xs font-medium text-[#5C5552]">
                    <MapPin className="h-3.5 w-3.5 text-[#C6A15B]" />
                    Hubballi-Dharwad, Karnataka
                  </p>
                </div>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-[#5C5552]">
                Ready-to-wear, pre-stitched royal wedding phetas crafted for
                timeless Indian baraats and effortless 5-second styling.
              </p>
            </div>

            <div className="md:col-span-3 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5A1224]">
                Quick Links
              </p>
              <ul className="space-y-2 text-sm text-[#5C5552]">
                <li>
                  <a href="#home" className="hover:text-[#5A1224]">
                    Home
                  </a>
                </li>
                <li>
                  <a href="#collection" className="hover:text-[#5A1224]">
                    Collection
                  </a>
                </li>
                <li>
                  <a href="#packages" className="hover:text-[#5A1224]">
                    Packages
                  </a>
                </li>
                <li>
                  <a href="#payment" className="hover:text-[#5A1224]">
                    How Payment Works
                  </a>
                </li>
                <li>
                  <a href="#book" className="hover:text-[#5A1224]">
                    Book Now
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5A1224]">
                Direct Concierge
              </p>
              <div className="space-y-2 text-sm text-[#5C5552]">
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#C6A15B]" />
                  <a href="tel:+919483123288" className="hover:text-[#5A1224]">
                    +91 94831 23288
                  </a>
                </p>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[#C6A15B] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#5A1224] transition hover:bg-[#5A1224] hover:text-[#FAF7F2]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-[#E6DDD0] pt-6 text-xs text-[#5C5552] sm:flex-row">
            <p>© 2026 TurbanKnot. All rights reserved.</p>
            <p>Serving Hubballi-Dharwad &amp; North Karnataka Celebrations.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
