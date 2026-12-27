"use client";

import { useState } from "react";
import Image from "next/image";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Collection", href: "#collection" },
  { label: "Packages", href: "#packages" },
  { label: "How Payment Works", href: "#payment" },
  { label: "Book Now", href: "#book" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#E6DDD0]/90 bg-[#FAF7F2]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <a
          href="#home"
          className="flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B] rounded-md"
        >
          <div className="relative h-12 w-12 overflow-hidden rounded-xl border border-[#C6A15B]/50 bg-[#FFFFFF] p-1">
            <Image
              src="/images/logo-turbanknot.png"
              alt="TurbanKnot Royal Crest"
              fill
              sizes="48px"
              className="object-contain"
              priority
            />
          </div>
          <div className="flex flex-col">
            <span className="font-serif text-2xl font-semibold tracking-tight text-[#5A1224] leading-none">
              TurbanKnot
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#5C5552] mt-1">
              Hubballi-Dharwad
            </span>
          </div>
        </a>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[#5C5552] transition-colors hover:text-[#5A1224] focus:outline-none focus-visible:text-[#5A1224]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center">
          <a
            href="#book"
            className="inline-flex items-center justify-center rounded-full bg-[#5A1224] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] shadow-sm transition-all hover:bg-[#420B19] hover:ring-2 hover:ring-[#C6A15B]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B]"
          >
            Book Your Date
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-[#E6DDD0] p-2 text-[#5A1224] md:hidden hover:bg-[#F3EDE2]"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E6DDD0] bg-[#FAF7F2] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3" aria-label="Mobile Navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-base font-medium text-[#231F20] hover:bg-[#F3EDE2] hover:text-[#5A1224]"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#book"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center rounded-full bg-[#5A1224] px-5 py-3 text-sm font-semibold text-[#FAF7F2]"
            >
              Book Your Date
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
