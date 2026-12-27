import { CalendarCheck2, HelpCircle, PackageCheck, RotateCcw } from "lucide-react";

const STEPS = [
  {
    step: "Step 1",
    title: "Lock Your Date (50% Advance)",
    description:
      "Pay half of the rental fee upfront to block your chosen Orange & Pink phetas exclusively for your wedding date.",
    icon: CalendarCheck2,
  },
  {
    step: "Step 2",
    title: "Inspect & Pay Balance (50% on Delivery)",
    description:
      "Check the quality and count of every pheta in person. Pay the remaining 50% rental fee + the temporary security deposit only after you approve them.",
    icon: PackageCheck,
  },
  {
    step: "Step 3",
    title: "Return & Get 100% Deposit Back",
    description:
      "Return the phetas within 48 hours. Once we verify the count, your entire security deposit is refunded immediately (missing/damaged piece: ₹150/pc).",
    icon: RotateCcw,
  },
];

export function PaymentTimeline() {
  return (
    <section
      id="payment"
      className="border-b border-[#E6DDD0] bg-[#FFFFFF] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C6A15B]">
            50 / 50 Trust Payment
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#231F20] sm:text-4xl">
            How Payment &amp; Security Deposit Work
          </h2>
          <p className="text-base text-[#5C5552]">
            Simple, transparent pricing—inspect every pheta in person before
            paying your balance, and get your full security deposit back on
            return.
          </p>
        </div>

        <div className="relative mt-12">
          {/* Desktop Connecting Line */}
          <div
            aria-hidden="true"
            className="absolute left-12 right-12 top-8 hidden h-px bg-[#C6A15B]/50 lg:block"
          />

          <div className="grid gap-8 lg:grid-cols-3">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-[#E6DDD0] bg-[#FAF7F2] p-6 transition-colors hover:border-[#C6A15B]"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#C6A15B] bg-[#FFFFFF] text-[#5A1224] shadow-sm">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C6A15B]">
                        {item.step}
                      </p>
                      <h3 className="font-serif text-xl font-semibold text-[#231F20]">
                        {item.title}
                      </h3>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#5C5552]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Plain-Language Security Deposit Example */}
        <div className="mt-10 rounded-2xl border border-[#C6A15B]/60 bg-[#FAF7F2] p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#5A1224]">
                <HelpCircle className="h-4 w-4 text-[#C6A15B]" />
                What Does &ldquo;Refundable Security Deposit&rdquo; Mean?
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#231F20]">
                A Temporary Safety Guarantee—100% Returned to You
              </h3>
              <p className="text-sm leading-relaxed text-[#5C5552]">
                Think of it like renting wedding attire: the{" "}
                <strong className="text-[#231F20]">Rental Fee</strong> is what
                you pay to use the phetas, while the{" "}
                <strong className="text-[#231F20]">Security Deposit</strong> is
                simply held safely until all phetas are returned within 48
                hours.
              </p>
            </div>

            <div className="grid gap-3 rounded-xl border border-[#E6DDD0] bg-[#FFFFFF] p-5 text-sm sm:grid-cols-3 lg:min-w-[520px]">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C6A15B]">
                  Example: 50 Phetas
                </p>
                <p className="font-semibold text-[#231F20]">₹3,000 Rental</p>
                <p className="text-xs text-[#5C5552]">
                  ₹1,500 to book + ₹1,500 on delivery
                </p>
              </div>
              <div className="space-y-1 border-t border-[#E6DDD0] pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A1224]">
                  Safety Deposit
                </p>
                <p className="font-semibold text-[#231F20]">₹1,000 Held</p>
                <p className="text-xs text-[#5C5552]">
                  Paid on delivery while you use the phetas
                </p>
              </div>
              <div className="space-y-1 border-t border-[#E6DDD0] pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A1224]">
                  After 48-Hr Return
                </p>
                <p className="font-semibold text-[#5A1224]">₹1,000 Returned</p>
                <p className="text-xs text-[#5C5552]">
                  Full refund (only ₹150/pc if lost/damaged)
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
