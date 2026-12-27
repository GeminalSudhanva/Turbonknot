"use client";

import { Check, Info } from "lucide-react";
import { RENTAL_PACKAGES, RentalPackage, formatINR } from "@/lib/catalog";

interface PackagesSectionProps {
  selectedPackageId: string;
  onSelectPackage: (pkg: RentalPackage) => void;
}

export function PackagesSection({
  selectedPackageId,
  onSelectPackage,
}: PackagesSectionProps) {
  return (
    <section
      id="packages"
      className="border-b border-[#E6DDD0] bg-[#FAF7F2] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C6A15B]">
              Transparent Pricing
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#231F20] sm:text-4xl">
              Curated Rental Packages
            </h2>
            <p className="text-base text-[#5C5552]">
              Select a plan to pre-fill your booking form with your preferred
              fleet size and refundable deposit.
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {RENTAL_PACKAGES.map((pkg) => {
            const isSelected = selectedPackageId === pkg.id;
            return (
              <div
                key={pkg.id}
                className={`relative flex flex-col justify-between rounded-2xl border bg-[#FFFFFF] p-6 transition-all ${
                  isSelected
                    ? "border-[#5A1224] ring-2 ring-[#C6A15B]/50 shadow-[0_18px_40px_-15px_rgba(90,18,36,0.16)]"
                    : "border-[#E6DDD0] hover:border-[#C6A15B]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5C5552]">
                      {pkg.pieces} Phetas
                    </span>
                    {pkg.badge && (
                      <span className="rounded-full border border-[#C6A15B]/60 bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5A1224]">
                        {pkg.badge}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 font-serif text-2xl font-semibold text-[#231F20]">
                    {pkg.name}
                  </h3>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-serif text-4xl font-semibold text-[#5A1224]">
                      {formatINR(pkg.price)}
                    </span>
                    <span className="text-xs font-medium text-[#5C5552]">
                      ({pkg.perPieceLabel})
                    </span>
                  </div>

                  <p className="mt-2 text-xs font-semibold text-[#231F20]">
                    Security Deposit: {formatINR(pkg.deposit)}{" "}
                    <span className="font-normal text-[#5C5552]">
                      (100% returned after 48-hr check)
                    </span>
                  </p>

                  <p className="mt-4 text-sm leading-relaxed text-[#5C5552]">
                    {pkg.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPackage(pkg)}
                  className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-all ${
                    isSelected
                      ? "bg-[#5A1224] text-[#FAF7F2]"
                      : "border border-[#5A1224] bg-[#FFFFFF] text-[#5A1224] hover:bg-[#5A1224] hover:text-[#FAF7F2]"
                  }`}
                >
                  {isSelected && <Check className="h-4 w-4" />}
                  {isSelected ? "Selected Plan" : "Select Plan"}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex items-start gap-3 rounded-xl border border-[#C6A15B]/50 bg-[#FFFFFF] px-5 py-4 text-sm text-[#5C5552]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A15B]" />
          <p>
            <strong className="font-semibold text-[#231F20]">
              48-hour rental window.
            </strong>{" "}
            Self-pickup free from Hubballi-Dharwad; venue delivery &amp; pickup
            available for ₹300–₹500 extra.
          </p>
        </div>
      </div>
    </section>
  );
}
