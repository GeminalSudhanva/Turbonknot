import { NextRequest, NextResponse } from "next/server";
import { cacheGet, cacheSet } from "@/lib/cache";
import { MAX_ORANGE_QTY, MAX_PINK_QTY } from "@/lib/catalog";
import {
  DB_TIMEOUT_MS,
  ensureBookingsTable,
  getSql,
  isDatabaseConfigured,
} from "@/lib/db";
import { withObservability, withTimeout } from "@/lib/observability";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export interface DateAvailability {
  date: string; // YYYY-MM-DD
  bookedOrange: number;
  bookedPink: number;
  remainingOrange: number;
  remainingPink: number;
  status: "available" | "limited" | "sold_out";
}

function computeStatus(remOrange: number, remPink: number): DateAvailability["status"] {
  if (remOrange <= 0 && remPink <= 0) return "sold_out";
  if (remOrange < MAX_ORANGE_QTY || remPink < MAX_PINK_QTY) return "limited";
  return "available";
}

export async function GET(request: NextRequest) {
  return withObservability("/api/availability", request, async () => {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`availability:${ip}`, 60, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get("month"); // YYYY-MM

    if (!monthParam || !/^\d{4}-\d{2}$/.test(monthParam)) {
      return NextResponse.json(
        { error: "Query parameter 'month' must be in YYYY-MM format." },
        { status: 400 }
      );
    }

    const [yearStr, monthStr] = monthParam.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    const startDate = `${yearStr}-${monthStr}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const endDate = `${yearStr}-${monthStr}-${String(lastDay).padStart(2, "0")}`;

    if (!isDatabaseConfigured()) {
      return NextResponse.json({
        month: monthParam,
        persisted: false,
        dates: {} as Record<string, DateAvailability>,
      });
    }

    const cacheKey = `availability:${monthParam}`;
    const cached = await cacheGet<{
      month: string;
      persisted: boolean;
      dates: Record<string, DateAvailability>;
    }>(cacheKey);
    if (cached) {
      return NextResponse.json(cached, {
        headers: { "X-Cache": "HIT" },
      });
    }

    await ensureBookingsTable();
    const sql = getSql();
    const rows = await withTimeout(
      sql`
        SELECT
          TO_CHAR(event_date, 'YYYY-MM-DD') AS date,
          COALESCE(SUM(orange_qty), 0)::int AS booked_orange,
          COALESCE(SUM(pink_qty), 0)::int AS booked_pink
        FROM bookings
        WHERE event_date >= ${startDate}::date
          AND event_date <= ${endDate}::date
          AND status <> 'cancelled'
        GROUP BY event_date
      `,
      DB_TIMEOUT_MS,
      "Neon availability query"
    );

    const dates: Record<string, DateAvailability> = {};
    for (const row of rows) {
      const bookedOrange = Number(row.booked_orange) || 0;
      const bookedPink = Number(row.booked_pink) || 0;
      const remainingOrange = Math.max(0, MAX_ORANGE_QTY - bookedOrange);
      const remainingPink = Math.max(0, MAX_PINK_QTY - bookedPink);
      dates[String(row.date)] = {
        date: String(row.date),
        bookedOrange,
        bookedPink,
        remainingOrange,
        remainingPink,
        status: computeStatus(remainingOrange, remainingPink),
      };
    }

    const payload = {
      month: monthParam,
      persisted: true,
      dates,
    };
    await cacheSet(cacheKey, payload, 30);

    return NextResponse.json(payload, {
      headers: { "X-Cache": "MISS" },
    });
  });
}
