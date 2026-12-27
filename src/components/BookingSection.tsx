"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  MessageCircle,
  Send,
} from "lucide-react";
import {
  DeliveryOption,
  EventType,
  GOOGLE_FORM_EMBED_URL,
  GOOGLE_FORM_URL,
  MAX_ORANGE_QTY,
  MAX_PINK_QTY,
  RENTAL_PACKAGES,
  WHATSAPP_NUMBER,
  clampOrange,
  clampPink,
  formatINR,
} from "@/lib/catalog";
import { AvailabilityCalendar, DateStock } from "./AvailabilityCalendar";

interface BookingSectionProps {
  activeTab: "website" | "google-form";
  onTabChange: (tab: "website" | "google-form") => void;
  selectedPackageId: string;
  onPackageChange: (packageId: string) => void;
  orangeQty: number;
  pinkQty: number;
  onSplitChange: (orange: number, pink: number) => void;
}

interface BookingResult {
  bookingRef: string;
  persisted: boolean;
  rentalTotal: number;
  depositAmount: number;
  fullName: string;
  phone: string;
  eventDate: string;
  eventType: EventType;
  packageName: string;
  orangeQty: number;
  pinkQty: number;
  deliveryOption: DeliveryOption;
  notes: string;
}

const emptySubscribe = () => () => {};
function useTodayISO(): string {
  return useSyncExternalStore(
    emptySubscribe,
    () => new Date().toISOString().split("T")[0],
    () => "2026-12-27"
  );
}
const EVENT_TYPES: EventType[] = [
  "Wedding Baraat",
  "Haldi",
  "Festival",
  "College Fest",
];

const DELIVERY_OPTIONS: DeliveryOption[] = [
  "Self-Pickup (Hubballi-Dharwad)",
  "Venue Delivery & Pickup (+₹400)",
];

export function BookingSection({
  activeTab,
  onTabChange,
  selectedPackageId,
  onPackageChange,
  orangeQty,
  pinkQty,
  onSplitChange,
}: BookingSectionProps) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventType, setEventType] = useState<EventType>("Wedding Baraat");
  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>(
    "Self-Pickup (Hubballi-Dharwad)"
  );
  const [notes, setNotes] = useState("");
  const minDate = useTodayISO();

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bookingResult, setBookingResult] = useState<BookingResult | null>(null);
  const [calendarRefresh, setCalendarRefresh] = useState(0);
  const [selectedStock, setSelectedStock] = useState<DateStock | null>(null);

  const handleStockResolved = useCallback((stock: DateStock | null) => {
    setSelectedStock(stock);
  }, []);

  const maxOrangeForDate = selectedStock
    ? selectedStock.remainingOrange
    : MAX_ORANGE_QTY;
  const maxPinkForDate = selectedStock
    ? selectedStock.remainingPink
    : MAX_PINK_QTY;
  const isDateOutOfStock =
    Boolean(eventDate) && maxOrangeForDate === 0 && maxPinkForDate === 0;

  const selectedPkg =
    RENTAL_PACKAGES.find((p) => p.id === selectedPackageId) ??
    RENTAL_PACKAGES[1];

  const isEmbedConfigured =
    GOOGLE_FORM_EMBED_URL &&
    GOOGLE_FORM_EMBED_URL !== "YOUR_GOOGLE_FORM_EMBED_URL" &&
    GOOGLE_FORM_EMBED_URL.startsWith("http");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!eventDate) {
      setErrorMsg("Please select your event date from the calendar or date field.");
      return;
    }
    if (isDateOutOfStock) {
      setErrorMsg(
        `Currently out of stock for ${eventDate}. Please choose another available date.`
      );
      return;
    }
    if (orangeQty > maxOrangeForDate) {
      setErrorMsg(
        maxOrangeForDate === 0
          ? `Royal Orange is currently out of stock on ${eventDate}.`
          : `Only ${maxOrangeForDate} Royal Orange phetas are available on ${eventDate}.`
      );
      return;
    }
    if (pinkQty > maxPinkForDate) {
      setErrorMsg(
        maxPinkForDate === 0
          ? `Classic Pink is currently out of stock on ${eventDate}.`
          : `Only ${maxPinkForDate} Classic Pink phetas are available on ${eventDate}.`
      );
      return;
    }
    if (orangeQty + pinkQty < 1) {
      setErrorMsg("Please select at least 1 pheta (Royal Orange or Classic Pink).");
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          fullName,
          phone,
          eventDate,
          eventType,
          packageId: selectedPackageId,
          orangeQty,
          pinkQty,
          deliveryOption,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to complete booking. Please check your details.");
        return;
      }

      setBookingResult({
        bookingRef: data.bookingRef,
        persisted: Boolean(data.persisted),
        rentalTotal: data.rentalTotal ?? selectedPkg.price,
        depositAmount: data.depositAmount ?? selectedPkg.deposit,
        fullName,
        phone,
        eventDate,
        eventType,
        packageName: selectedPkg.name,
        orangeQty,
        pinkQty,
        deliveryOption,
        notes,
      });
      setCalendarRefresh((n) => n + 1);
    } catch {
      setErrorMsg("Network error while submitting your booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = bookingResult
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
        [
          `Namaskara TurbanKnot! I'd like to confirm my pheta rental booking:`,
          `Ref: ${bookingResult.bookingRef}`,
          `Name: ${bookingResult.fullName}`,
          `Phone: ${bookingResult.phone}`,
          `Event Date: ${bookingResult.eventDate} (${bookingResult.eventType})`,
          `Package: ${bookingResult.packageName} (${formatINR(bookingResult.rentalTotal)})`,
          `Color Split: ${bookingResult.orangeQty} Royal Orange + ${bookingResult.pinkQty} Classic Pink`,
          `Delivery: ${bookingResult.deliveryOption}`,
          `50% Advance: ${formatINR(Math.round(bookingResult.rentalTotal / 2))} | Balance on Delivery: ${formatINR(Math.round(bookingResult.rentalTotal / 2))} | Refundable Deposit: ${formatINR(bookingResult.depositAmount)}`,
          bookingResult.notes ? `Notes: ${bookingResult.notes}` : null,
        ]
          .filter(Boolean)
          .join("\n")
      )}`
    : "#";

  return (
    <section
      id="book"
      className="border-b border-[#E6DDD0] bg-[#FAF7F2] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C6A15B]">
              Reserve Your Date
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#231F20] sm:text-4xl">
              Book Your Wedding Phetas
            </h2>
            <p className="text-base text-[#5C5552]">
              Pick your date on the calendar and submit directly below, or
              register via Google Form.
            </p>
          </div>

          {/* Tab Switcher */}
          <div
            role="tablist"
            aria-label="Booking method"
            className="inline-flex rounded-full border border-[#E6DDD0] bg-[#FFFFFF] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "website"}
              onClick={() => onTabChange("website")}
              className={`rounded-full px-5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                activeTab === "website"
                  ? "bg-[#5A1224] text-[#FAF7F2]"
                  : "text-[#5C5552] hover:text-[#231F20]"
              }`}
            >
              Quick In-Website Booking
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "google-form"}
              onClick={() => onTabChange("google-form")}
              className={`rounded-full px-5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                activeTab === "google-form"
                  ? "bg-[#5A1224] text-[#FAF7F2]"
                  : "text-[#5C5552] hover:text-[#231F20]"
              }`}
            >
              Register via Google Form
            </button>
          </div>
        </div>

        {/* Tab 1: Quick In-Website Booking + Calendar */}
        {activeTab === "website" && (
          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            {/* Left Column: Availability Calendar */}
            <div className="lg:col-span-5">
              <AvailabilityCalendar
                selectedDate={eventDate}
                onSelectDate={(dateStr) => setEventDate(dateStr)}
                onStockResolved={handleStockResolved}
                refreshToken={calendarRefresh}
              />
            </div>

            {/* Right Column: Booking Form or Confirmation Summary */}
            <div className="lg:col-span-7">
              {bookingResult ? (
                <div className="rounded-2xl border border-[#C6A15B] bg-[#FFFFFF] p-6 sm:p-8 shadow-sm">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-[#5A1224]" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C6A15B]">
                        Booking Summary Ready
                      </p>
                      <h3 className="font-serif text-2xl font-semibold text-[#231F20]">
                        Reference: {bookingResult.bookingRef}
                      </h3>
                      <p className="mt-1 text-sm text-[#5C5552]">
                        {bookingResult.persisted
                          ? "Your date and pheta split have been saved to our Neon database. Tap below to confirm on WhatsApp."
                          : "Your booking summary is ready! Tap below to send your confirmed details directly on WhatsApp."}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-3 rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] p-5 text-sm sm:grid-cols-2">
                    <div>
                      <span className="text-xs text-[#5C5552]">Name</span>
                      <p className="font-semibold text-[#231F20]">
                        {bookingResult.fullName}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-[#5C5552]">
                        Event Date &amp; Type
                      </span>
                      <p className="font-semibold text-[#231F20]">
                        {bookingResult.eventDate} • {bookingResult.eventType}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-[#5C5552]">Package</span>
                      <p className="font-semibold text-[#231F20]">
                        {bookingResult.packageName} (
                        {formatINR(bookingResult.rentalTotal)})
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-[#5C5552]">Color Split</span>
                      <p className="font-semibold text-[#231F20]">
                        {bookingResult.orangeQty} Royal Orange +{" "}
                        {bookingResult.pinkQty} Classic Pink
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-[#5C5552]">
                        50% Advance / 50% Delivery
                      </span>
                      <p className="font-semibold text-[#5A1224]">
                        {formatINR(Math.round(bookingResult.rentalTotal / 2))} /{" "}
                        {formatINR(Math.round(bookingResult.rentalTotal / 2))}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-[#5C5552]">
                        Refundable Deposit
                      </span>
                      <p className="font-semibold text-[#231F20]">
                        {formatINR(bookingResult.depositAmount)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#5A1224] px-6 py-3.5 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#420B19]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Confirm via WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => setBookingResult(null)}
                      className="inline-flex items-center justify-center rounded-full border border-[#E6DDD0] bg-[#FFFFFF] px-6 py-3.5 text-sm font-semibold text-[#231F20] hover:border-[#C6A15B]"
                    >
                      Modify Booking
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="rounded-2xl border border-[#E6DDD0] bg-[#FFFFFF] p-6 sm:p-8"
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="tk-name"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#5C5552]"
                      >
                        Full Name *
                      </label>
                      <input
                        id="tk-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Aarav Kulkarni"
                        className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#231F20] focus:border-[#5A1224] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="tk-phone"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#5C5552]"
                      >
                        Phone / WhatsApp Number *
                      </label>
                      <input
                        id="tk-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#231F20] focus:border-[#5A1224] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="tk-date"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#5C5552]"
                      >
                        Event Date *
                      </label>
                      <input
                        id="tk-date"
                        type="date"
                        required
                        value={eventDate}
                        min={minDate || undefined}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#231F20] focus:border-[#5A1224] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="tk-event-type"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#5C5552]"
                      >
                        Event Type *
                      </label>
                      <select
                        id="tk-event-type"
                        value={eventType}
                        onChange={(e) =>
                          setEventType(e.target.value as EventType)
                        }
                        className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#231F20] focus:border-[#5A1224] focus:outline-none"
                      >
                        {EVENT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="tk-package"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#5C5552]"
                      >
                        Package Selection *
                      </label>
                      <select
                        id="tk-package"
                        value={selectedPackageId}
                        onChange={(e) => onPackageChange(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#231F20] focus:border-[#5A1224] focus:outline-none"
                      >
                        {RENTAL_PACKAGES.map((pkg) => (
                          <option key={pkg.id} value={pkg.id}>
                            {pkg.name} ({pkg.pieces} Phetas) —{" "}
                            {formatINR(pkg.price)} + {formatINR(pkg.deposit)}{" "}
                            Deposit
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="tk-orange-qty"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#5C5552]"
                      >
                        Royal Orange Qty{" "}
                        {maxOrangeForDate === 0 ? (
                          <span className="text-[#5A1224]">
                            (Currently Out of Stock)
                          </span>
                        ) : (
                          <span>(Max {maxOrangeForDate})</span>
                        )}
                      </label>
                      <input
                        id="tk-orange-qty"
                        type="number"
                        min={0}
                        max={maxOrangeForDate}
                        disabled={maxOrangeForDate === 0}
                        value={Math.min(orangeQty, maxOrangeForDate)}
                        onChange={(e) =>
                          onSplitChange(
                            Math.min(
                              maxOrangeForDate,
                              clampOrange(Number(e.target.value))
                            ),
                            pinkQty
                          )
                        }
                        className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#231F20] focus:border-[#5A1224] focus:outline-none disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="tk-pink-qty"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#5C5552]"
                      >
                        Classic Pink Qty{" "}
                        {maxPinkForDate === 0 ? (
                          <span className="text-[#5A1224]">
                            (Currently Out of Stock)
                          </span>
                        ) : (
                          <span>(Max {maxPinkForDate})</span>
                        )}
                      </label>
                      <input
                        id="tk-pink-qty"
                        type="number"
                        min={0}
                        max={maxPinkForDate}
                        disabled={maxPinkForDate === 0}
                        value={Math.min(pinkQty, maxPinkForDate)}
                        onChange={(e) =>
                          onSplitChange(
                            orangeQty,
                            Math.min(
                              maxPinkForDate,
                              clampPink(Number(e.target.value))
                            )
                          )
                        }
                        className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#231F20] focus:border-[#5A1224] focus:outline-none disabled:opacity-50"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="tk-delivery"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#5C5552]"
                      >
                        Delivery Option *
                      </label>
                      <select
                        id="tk-delivery"
                        value={deliveryOption}
                        onChange={(e) =>
                          setDeliveryOption(e.target.value as DeliveryOption)
                        }
                        className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#231F20] focus:border-[#5A1224] focus:outline-none"
                      >
                        {DELIVERY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="tk-notes"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#5C5552]"
                      >
                        Venue / Custom Notes (Optional)
                      </label>
                      <textarea
                        id="tk-notes"
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Venue name in Hubballi-Dharwad, preferred pickup time, or special requests..."
                        className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#231F20] focus:border-[#5A1224] focus:outline-none"
                      />
                    </div>
                  </div>

                  {isDateOutOfStock && (
                    <div
                      role="status"
                      className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#5A1224]/40 bg-[#FAF7F2] px-4 py-3 text-sm text-[#5A1224]"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-semibold">
                          Currently Out of Stock for {eventDate}
                        </p>
                        <p className="text-xs text-[#5C5552] mt-0.5">
                          All 110 phetas are already reserved for this date.
                          Please pick another available date on the calendar.
                        </p>
                      </div>
                    </div>
                  )}

                  {errorMsg && (
                    <p
                      role="alert"
                      className="mt-4 rounded-xl border border-[#5A1224]/30 bg-[#FAF7F2] px-4 py-2.5 text-sm font-medium text-[#5A1224]"
                    >
                      {errorMsg}
                    </p>
                  )}

                  <div className="mt-6 flex flex-col gap-3 border-t border-[#E6DDD0] pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-xs text-[#5C5552]">
                      <span>50% Advance: </span>
                      <strong className="text-[#5A1224]">
                        {formatINR(Math.round(selectedPkg.price / 2))}
                      </strong>
                      <span> • Total Phetas: </span>
                      <strong className="text-[#231F20]">
                        {orangeQty + pinkQty}
                      </strong>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || isDateOutOfStock}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#5A1224] px-7 py-3 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#420B19] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />
                      {isDateOutOfStock
                        ? "Out of Stock on Selected Date"
                        : submitting
                        ? "Preparing Summary..."
                        : "Generate Booking & WhatsApp"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Register via Google Form */}
        {activeTab === "google-form" && (
          <div className="mt-10 rounded-2xl border border-[#E6DDD0] bg-[#FFFFFF] p-6 sm:p-8">
            <div className="flex flex-col gap-4 border-b border-[#E6DDD0] pb-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="rounded-xl border border-[#C6A15B]/50 bg-[#FAF7F2] p-2.5 text-[#5A1224]">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-[#231F20]">
                    TurbanKnot Google Form Registration
                  </h3>
                  <p className="text-sm text-[#5C5552]">
                    Prefer Google Forms? Submit your reservation directly below
                    or open it in a new tab.
                  </p>
                </div>
              </div>

              <a
                href={GOOGLE_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#5A1224] bg-[#FAF7F2] px-5 py-2.5 text-sm font-semibold text-[#5A1224] transition hover:bg-[#5A1224] hover:text-[#FAF7F2]"
              >
                Open Google Form in New Tab
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            {isEmbedConfigured ? (
              <div className="mt-6 overflow-hidden rounded-xl border border-[#E6DDD0]">
                <iframe
                  src={GOOGLE_FORM_EMBED_URL}
                  title="TurbanKnot Wedding Pheta Reservation Google Form"
                  className="h-[680px] w-full bg-[#FAF7F2]"
                >
                  Loading…
                </iframe>
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-dashed border-[#C6A15B] bg-[#FAF7F2] p-8 text-center">
                <p className="font-serif text-2xl font-semibold text-[#5A1224]">
                  Google Form Embed Ready
                </p>
                <p className="mx-auto mt-2 max-w-lg text-sm text-[#5C5552]">
                  Replace{" "}
                  <code className="rounded bg-[#FFFFFF] px-1.5 py-0.5 text-xs text-[#5A1224] border border-[#E6DDD0]">
                    YOUR_GOOGLE_FORM_EMBED_URL
                  </code>{" "}
                  in your environment variables (
                  <code className="text-xs">NEXT_PUBLIC_GOOGLE_FORM_EMBED_URL</code>
                  ) with your published Google Form embed link (`?embedded=true`)
                  to render the live form right here.
                </p>
                <iframe
                  src="about:blank"
                  data-placeholder-src="YOUR_GOOGLE_FORM_EMBED_URL"
                  title="Google Form Placeholder"
                  className="sr-only"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
