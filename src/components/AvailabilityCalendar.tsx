"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Database } from "lucide-react";
import { MAX_ORANGE_QTY, MAX_PINK_QTY } from "@/lib/catalog";

export interface DateStock {
  date: string;
  bookedOrange: number;
  bookedPink: number;
  remainingOrange: number;
  remainingPink: number;
  status: "available" | "limited" | "sold_out";
}

interface AvailabilityCalendarProps {
  selectedDate: string;
  onSelectDate: (dateStr: string, stock?: DateStock) => void;
  onStockResolved?: (stock: DateStock | null) => void;
  refreshToken?: number;
}

const emptySubscribe = () => () => {};
function useTodayISO(): string {
  return useSyncExternalStore(
    emptySubscribe,
    () => new Date().toISOString().split("T")[0],
    () => "2026-12-27"
  );
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toYYYYMM(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

function toYYYYMMDD(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function AvailabilityCalendar({
  selectedDate,
  onSelectDate,
  onStockResolved,
  refreshToken = 0,
}: AvailabilityCalendarProps) {
  const todayISO = useTodayISO();
  const today = useMemo(() => {
    const [y, m, d] = todayISO.split("-").map(Number);
    return new Date(y, m - 1, d);
  }, [todayISO]);

  const [viewYear, setViewYear] = useState(() => {
    if (selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
      return Number(selectedDate.slice(0, 4));
    }
    return Number(todayISO.slice(0, 4));
  });

  const [viewMonth, setViewMonth] = useState(() => {
    if (selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
      return Number(selectedDate.slice(5, 7)) - 1;
    }
    return Number(todayISO.slice(5, 7)) - 1;
  });

  const [datesMap, setDatesMap] = useState<Record<string, DateStock>>({});
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);

  const monthKey = toYYYYMM(viewYear, viewMonth);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/availability?month=${monthKey}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setDatesMap(data.dates || {});
          setPersisted(Boolean(data.persisted));
        }
      } catch {
        // Keep graceful empty availability map
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [monthKey, refreshToken]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    "en-IN",
    { month: "long", year: "numeric" }
  );

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const canGoPrev = today
    ? viewYear > today.getFullYear() ||
      (viewYear === today.getFullYear() && viewMonth > today.getMonth())
    : false;

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  useEffect(() => {
    if (!onStockResolved) return;
    if (!selectedDate) {
      onStockResolved(null);
      return;
    }
    const stock = datesMap[selectedDate] ?? {
      date: selectedDate,
      bookedOrange: 0,
      bookedPink: 0,
      remainingOrange: MAX_ORANGE_QTY,
      remainingPink: MAX_PINK_QTY,
      status: "available" as const,
    };
    onStockResolved(stock);
  }, [selectedDate, datesMap, onStockResolved]);
  const selectedStock: DateStock | undefined = selectedDate
    ? datesMap[selectedDate] ?? {
        date: selectedDate,
        bookedOrange: 0,
        bookedPink: 0,
        remainingOrange: MAX_ORANGE_QTY,
        remainingPink: MAX_PINK_QTY,
        status: "available",
      }
    : undefined;

  const todayStock: DateStock = datesMap[todayISO] ?? {
    date: todayISO,
    bookedOrange: 0,
    bookedPink: 0,
    remainingOrange: MAX_ORANGE_QTY,
    remainingPink: MAX_PINK_QTY,
    status: "available",
  };

  return (
    <div className="rounded-2xl border border-[#E6DDD0] bg-[#FAF7F2] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2 border-b border-[#E6DDD0] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg border border-[#C6A15B]/50 bg-[#FFFFFF] p-2 text-[#5A1224]">
            <CalendarDays className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-serif text-xl font-semibold text-[#231F20]">
              Event Date Calendar
            </h3>
            <p className="text-xs text-[#5C5552]">
              Pick your date to check live Orange &amp; Pink stock
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            disabled={!canGoPrev}
            aria-label="Previous month"
            className="rounded-lg border border-[#E6DDD0] bg-[#FFFFFF] p-1.5 text-[#5A1224] transition hover:border-[#C6A15B] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[125px] text-center text-sm font-semibold text-[#231F20]">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="rounded-lg border border-[#E6DDD0] bg-[#FFFFFF] p-1.5 text-[#5A1224] transition hover:border-[#C6A15B]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weekday Header */}
      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wider text-[#5C5552]">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Day Grid */}
      <div className="mt-1 grid grid-cols-7 gap-1.5">
        {loading && Object.keys(datesMap).length === 0 ? (
          Array.from({ length: 35 }).map((_, idx) => (
            <div
              key={`skel-${idx}`}
              aria-hidden="true"
              className="h-10 animate-pulse rounded-lg bg-[#E6DDD0]/60"
            />
          ))
        ) : (
          <>
            {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} aria-hidden="true" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dateStr = toYYYYMMDD(viewYear, viewMonth, day);
              const cellDate = new Date(viewYear, viewMonth, day);
              const isPast = today ? cellDate < today : false;
              const stock = datesMap[dateStr];
              const isSoldOut = stock?.status === "sold_out";
              const isLimited = stock?.status === "limited";
              const isSelected = selectedDate === dateStr;

              return (
                <button
                  key={dateStr}
                  type="button"
                  disabled={isPast}
                  onClick={() => onSelectDate(dateStr, stock)}
                  aria-label={`Select ${dateStr}${isSoldOut ? " (Currently Out of Stock)" : ""}`}
                  aria-pressed={isSelected}
                  className={`relative flex h-10 flex-col items-center justify-center rounded-lg border text-sm font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B] ${
                    isPast
                      ? "border-transparent bg-transparent text-[#5C5552]/35 cursor-not-allowed"
                      : isSoldOut
                      ? isSelected
                        ? "border-[#5A1224] bg-[#5A1224]/85 text-[#FAF7F2] line-through"
                        : "border-[#E6DDD0] bg-[#F3EDE2] text-[#5C5552]/65 line-through hover:border-[#5A1224]/50"
                      : isSelected
                      ? "border-[#5A1224] bg-[#5A1224] text-[#FAF7F2] shadow-sm"
                      : "border-[#E6DDD0] bg-[#FFFFFF] text-[#231F20] hover:border-[#C6A15B]"
                  }`}
                >
                  <span>{day}</span>
                  {!isPast && isLimited && !isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1 h-1 w-1 rounded-full bg-[#D96B27]"
                    />
                  )}
                </button>
              );
            })}
          </>
        )}
      </div>

      {/* Legend & Selected Date Stock */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DDD0] pt-3 text-xs text-[#5C5552]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-[#E6DDD0] bg-[#FFFFFF]" />
            Full Stock
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#D96B27]" />
            Partial
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F3EDE2] border border-[#E6DDD0]" />
            Out of Stock
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#5A1224]" />
            Selected
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] text-[#5C5552]">
          <Database className="h-3 w-3 text-[#C6A15B]" />
          {loading
            ? "Checking..."
            : persisted
            ? "Live Neon Stock"
            : "Ready for Neon DB"}
        </span>
      </div>

      {(() => {
        const displayStock = selectedStock ?? todayStock;
        const isOut = displayStock.status === "sold_out";
        const label = selectedStock
          ? `Stock for ${displayStock.date}`
          : `Today's Stock (${displayStock.date})`;
        return (
          <div
            className={`mt-3 rounded-xl border px-4 py-3 text-xs ${
              isOut
                ? "border-[#5A1224]/40 bg-[#FFFFFF]"
                : "border-[#C6A15B]/50 bg-[#FFFFFF]"
            }`}
          >
            <div className="flex items-center justify-between font-semibold text-[#231F20]">
              <span>{label}</span>
              {isOut ? (
                <span className="rounded-full bg-[#5A1224] px-2.5 py-0.5 text-[11px] font-semibold text-[#FAF7F2]">
                  Currently Out of Stock
                </span>
              ) : (
                <span className="text-[#5A1224]">48-hr Window</span>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-4 text-[#5C5552]">
              <span>
                Royal Orange:{" "}
                {displayStock.remainingOrange === 0 ? (
                  <strong className="text-[#5A1224]">Out of Stock</strong>
                ) : (
                  <strong className="text-[#231F20]">
                    {displayStock.remainingOrange}/{MAX_ORANGE_QTY}
                  </strong>
                )}
              </span>
              <span>
                Classic Pink:{" "}
                {displayStock.remainingPink === 0 ? (
                  <strong className="text-[#5A1224]">Out of Stock</strong>
                ) : (
                  <strong className="text-[#231F20]">
                    {displayStock.remainingPink}/{MAX_PINK_QTY}
                  </strong>
                )}
              </span>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
