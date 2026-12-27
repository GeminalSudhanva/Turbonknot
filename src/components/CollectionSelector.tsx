"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowDownRight, Layers, Minus, Plus, ShieldCheck, SlidersHorizontal, Sparkles } from "lucide-react";
import {
  MAX_ORANGE_QTY,
  MAX_PINK_QTY,
  PHETA_COLORS,
  clampOrange,
  clampPink,
  formatINR,
  suggestPackageForCount,
} from "@/lib/catalog";

interface CollectionSelectorProps {
  orangeQty: number;
  pinkQty: number;
  onChangeSplit: (orange: number, pink: number) => void;
  onApplyToBooking: () => void;
}

export function CollectionSelector({
  orangeQty,
  pinkQty,
  onChangeSplit,
  onApplyToBooking,
}: CollectionSelectorProps) {
  const [activeCard, setActiveCard] = useState<"orange" | "pink" | "duo">("duo");
  const totalSelected = orangeQty + pinkQty;
  const suggestedPkg = suggestPackageForCount(Math.max(1, totalSelected));

  const orangePct =
    totalSelected > 0 ? Math.round((orangeQty / totalSelected) * 100) : 50;
  const pinkPct = totalSelected > 0 ? 100 - orangePct : 50;

  const applyPreset = (preset: "orange" | "pink" | "duo") => {
    setActiveCard(preset);
    if (preset === "orange") {
      onChangeSplit(50, 0);
    } else if (preset === "pink") {
      onChangeSplit(0, 60);
    } else {
      onChangeSplit(25, 25);
    }
  };

  return (
    <section id="collection" className="border-b border-[#E6DDD0] bg-[#FFFFFF] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C6A15B]">
            Signature Collection
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#231F20] sm:text-4xl">
            Two Royal Hues, Crafted for Effortless Baraat Grace
          </h2>
          <p className="text-base text-[#5C5552]">
            Click a shade below or customize your exact Orange &amp; Pink split
            from our 110-piece Hubballi-Dharwad fleet.
          </p>
        </div>

        {/* Two Signature Color Cards */}
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:gap-8">
          {PHETA_COLORS.map((item) => {
            const isHighlighted =
              activeCard === item.id ||
              (activeCard === "duo" &&
                ((item.id === "orange" && orangeQty > 0) ||
                  (item.id === "pink" && pinkQty > 0)));

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => applyPreset(item.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    applyPreset(item.id);
                  }
                }}
                className={`group cursor-pointer overflow-hidden rounded-2xl border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B] ${
                  isHighlighted
                    ? "border-[#C6A15B] bg-[#FAF7F2] shadow-[0_14px_35px_-12px_rgba(90,18,36,0.12)]"
                    : "border-[#E6DDD0] bg-[#FAF7F2]/60 hover:border-[#C6A15B]/70"
                }`}
              >
                <div className="grid sm:grid-cols-12">
                  <div className="relative aspect-[4/5] sm:col-span-5 sm:aspect-auto sm:min-h-[300px] bg-[#F3EDE2]">
                    <Image
                      src={item.image}
                      alt={`${item.name} (${item.subtitle}) pre-stitched wedding pheta`}
                      fill
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, 240px"
                      className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex flex-col justify-between p-6 sm:col-span-7">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#5A1224]">
                          <span
                            className="h-3 w-3 rounded-full border border-[#231F20]/15"
                            style={{ backgroundColor: item.swatchHex }}
                          />
                          {item.subtitle}
                        </span>
                        <span className="rounded-full border border-[#E6DDD0] bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#5A1224]">
                          {item.available} Phetas Available
                        </span>
                      </div>

                      <h3 className="font-serif text-2xl font-semibold text-[#231F20]">
                        {item.name}
                      </h3>

                      <p className="text-sm leading-relaxed text-[#5C5552]">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E6DDD0] pt-4">
                      {item.highlights.map((h) => (
                        <span
                          key={h}
                          className="rounded-md bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#5C5552] border border-[#E6DDD0]"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Material & Craftsmanship Strip */}
        <div className="mt-8 rounded-2xl border border-[#E6DDD0] bg-[#FAF7F2] p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#E6DDD0] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C6A15B]">
                Material &amp; Craftsmanship
              </p>
              <h3 className="font-serif text-xl font-semibold text-[#231F20] sm:text-2xl">
                What Every TurbanKnot Pheta Is Made Of
              </h3>
            </div>
            <span className="text-xs font-medium text-[#5C5552]">
              Built for all-day baraat comfort &amp; crisp shape retention
            </span>
          </div>

          <div className="mt-5 grid gap-5 md:grid-cols-3">
            <div className="flex items-start gap-3">
              <div className="rounded-xl border border-[#C6A15B]/50 bg-[#FFFFFF] p-2.5 text-[#5A1224] shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#231F20]">
                  Structured Foam Inner Core
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-[#5C5552]">
                  Each pheta is built on a lightweight, cushioned foam base with
                  a soft inner cap—so it holds its regal shape without pins or
                  headaches.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="rounded-xl border border-[#C6A15B]/50 bg-[#FFFFFF] p-2.5 text-[#5A1224] shrink-0">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#231F20]">
                  Saree-Design Fabric Cover
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-[#5C5552]">
                  Wrapped cleanly in traditional striped saree-style fabric in
                  Royal Orange &amp; Classic Pink, accented with an antique gold
                  zari border.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="rounded-xl border border-[#C6A15B]/50 bg-[#FFFFFF] p-2.5 text-[#5A1224] shrink-0">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#231F20]">
                  Pre-Stitched Turra &amp; Medallion
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-[#5C5552]">
                  Finished with a crisp pleated fan turra and maroon-gold
                  center medallion—ready to wear in 5 seconds flat.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Live Color Split Selector */}
        <div className="mt-10 rounded-2xl border border-[#C6A15B]/60 bg-[#FAF7F2] p-6 sm:p-8">
          <div className="flex flex-col gap-4 border-b border-[#E6DDD0] pb-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div className="rounded-xl border border-[#C6A15B]/50 bg-[#FFFFFF] p-2.5 text-[#5A1224]">
                <SlidersHorizontal className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#231F20]">
                  Live Color Split Selector
                </h3>
                <p className="text-sm text-[#5C5552]">
                  Mix and match Royal Orange (max {MAX_ORANGE_QTY}) and Classic
                  Pink (max {MAX_PINK_QTY}) in real time.
                </p>
              </div>
            </div>

            {/* Preset Buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyPreset("orange")}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                  orangeQty === 50 && pinkQty === 0
                    ? "bg-[#5A1224] text-[#FAF7F2]"
                    : "border border-[#E6DDD0] bg-[#FFFFFF] text-[#231F20] hover:border-[#C6A15B]"
                }`}
              >
                All Orange (50)
              </button>
              <button
                type="button"
                onClick={() => applyPreset("pink")}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                  orangeQty === 0 && pinkQty === 60
                    ? "bg-[#5A1224] text-[#FAF7F2]"
                    : "border border-[#E6DDD0] bg-[#FFFFFF] text-[#231F20] hover:border-[#C6A15B]"
                }`}
              >
                All Pink (60)
              </button>
              <button
                type="button"
                onClick={() => applyPreset("duo")}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                  orangeQty > 0 && pinkQty > 0
                    ? "bg-[#5A1224] text-[#FAF7F2]"
                    : "border border-[#E6DDD0] bg-[#FFFFFF] text-[#231F20] hover:border-[#C6A15B]"
                }`}
              >
                Duo Theme: Bride Pink + Groom Orange
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-center">
            {/* Sliders & Steppers */}
            <div className="space-y-6 lg:col-span-7">
              {/* Orange Control */}
              <div className="rounded-xl border border-[#E6DDD0] bg-[#FFFFFF] p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className="h-3.5 w-3.5 rounded-full bg-[#D96B27]" />
                    <label
                      htmlFor="split-orange"
                      className="text-sm font-semibold text-[#231F20]"
                    >
                      Royal Orange (Kesariya)
                    </label>
                    <span className="text-xs text-[#5C5552]">
                      Max {MAX_ORANGE_QTY}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSplit(clampOrange(orangeQty - 5), pinkQty)
                      }
                      aria-label="Decrease Orange phetas by 5"
                      className="rounded-md border border-[#E6DDD0] p-1.5 text-[#5A1224] hover:bg-[#FAF7F2]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      id="split-orange-num"
                      type="number"
                      min={0}
                      max={MAX_ORANGE_QTY}
                      value={orangeQty}
                      onChange={(e) =>
                        onChangeSplit(clampOrange(Number(e.target.value)), pinkQty)
                      }
                      aria-label="Royal Orange quantity"
                      className="w-16 rounded-md border border-[#E6DDD0] bg-[#FAF7F2] px-2 py-1 text-center text-sm font-semibold text-[#231F20] focus:border-[#5A1224] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSplit(clampOrange(orangeQty + 5), pinkQty)
                      }
                      aria-label="Increase Orange phetas by 5"
                      className="rounded-md border border-[#E6DDD0] p-1.5 text-[#5A1224] hover:bg-[#FAF7F2]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  id="split-orange"
                  type="range"
                  min={0}
                  max={MAX_ORANGE_QTY}
                  value={orangeQty}
                  onChange={(e) =>
                    onChangeSplit(clampOrange(Number(e.target.value)), pinkQty)
                  }
                  className="tk-slider mt-3 w-full"
                />
              </div>

              {/* Pink Control */}
              <div className="rounded-xl border border-[#E6DDD0] bg-[#FFFFFF] p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className="h-3.5 w-3.5 rounded-full bg-[#C73866]" />
                    <label
                      htmlFor="split-pink"
                      className="text-sm font-semibold text-[#231F20]"
                    >
                      Classic Pink (Rani)
                    </label>
                    <span className="text-xs text-[#5C5552]">
                      Max {MAX_PINK_QTY}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSplit(orangeQty, clampPink(pinkQty - 5))
                      }
                      aria-label="Decrease Pink phetas by 5"
                      className="rounded-md border border-[#E6DDD0] p-1.5 text-[#5A1224] hover:bg-[#FAF7F2]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      id="split-pink-num"
                      type="number"
                      min={0}
                      max={MAX_PINK_QTY}
                      value={pinkQty}
                      onChange={(e) =>
                        onChangeSplit(orangeQty, clampPink(Number(e.target.value)))
                      }
                      aria-label="Classic Pink quantity"
                      className="w-16 rounded-md border border-[#E6DDD0] bg-[#FAF7F2] px-2 py-1 text-center text-sm font-semibold text-[#231F20] focus:border-[#5A1224] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSplit(orangeQty, clampPink(pinkQty + 5))
                      }
                      aria-label="Increase Pink phetas by 5"
                      className="rounded-md border border-[#E6DDD0] p-1.5 text-[#5A1224] hover:bg-[#FAF7F2]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  id="split-pink"
                  type="range"
                  min={0}
                  max={MAX_PINK_QTY}
                  value={pinkQty}
                  onChange={(e) =>
                    onChangeSplit(orangeQty, clampPink(Number(e.target.value)))
                  }
                  className="tk-slider mt-3 w-full"
                />
              </div>
            </div>

            {/* Live Combo Summary */}
            <div className="rounded-xl border border-[#E6DDD0] bg-[#FFFFFF] p-6 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C6A15B]">
                Your Live Combo
              </p>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-serif text-4xl font-semibold text-[#5A1224]">
                  {totalSelected}{" "}
                  <span className="text-lg font-normal text-[#5C5552]">
                    Phetas
                  </span>
                </span>
                <span className="text-xs font-medium text-[#5C5552]">
                  {orangeQty} Orange + {pinkQty} Pink
                </span>
              </div>

              {/* Proportion Bar */}
              <div
                className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-[#F3EDE2]"
                aria-label={`Color split ${orangePct}% Orange and ${pinkPct}% Pink`}
              >
                <div
                  className="h-full bg-[#D96B27] transition-all duration-300"
                  style={{ width: `${totalSelected === 0 ? 0 : orangePct}%` }}
                />
                <div
                  className="h-full bg-[#C73866] transition-all duration-300"
                  style={{ width: `${totalSelected === 0 ? 0 : pinkPct}%` }}
                />
              </div>

              <div className="mt-5 space-y-1.5 border-t border-[#E6DDD0] pt-4 text-sm">
                <div className="flex justify-between text-[#5C5552]">
                  <span>Recommended Tier:</span>
                  <span className="font-semibold text-[#231F20]">
                    {suggestedPkg.name} ({suggestedPkg.pieces} pcs)
                  </span>
                </div>
                <div className="flex justify-between text-[#5C5552]">
                  <span>Package Rental:</span>
                  <span className="font-semibold text-[#5A1224]">
                    {formatINR(suggestedPkg.price)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onApplyToBooking}
                disabled={totalSelected === 0}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#5A1224] px-5 py-3 text-sm font-semibold text-[#FAF7F2] transition-all hover:bg-[#420B19] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Lock This Split in Booking
                <ArrowDownRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
