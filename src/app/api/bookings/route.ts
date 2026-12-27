import { NextRequest, NextResponse } from "next/server";
import { cacheDel, cacheGet, cacheSet } from "@/lib/cache";
import {
  MAX_ORANGE_QTY,
  MAX_PINK_QTY,
  RENTAL_PACKAGES,
} from "@/lib/catalog";
import {
  DB_TIMEOUT_MS,
  ensureBookingsTable,
  getSql,
  isDatabaseConfigured,
} from "@/lib/db";
import { enqueueOrderNotificationEmail } from "@/lib/email";
import { withObservability, withTimeout } from "@/lib/observability";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

interface BookingPayload {
  fullName?: string;
  phone?: string;
  eventDate?: string;
  eventType?: string;
  packageId?: string;
  orangeQty?: number;
  pinkQty?: number;
  deliveryOption?: string;
  notes?: string;
}

function generateBookingRef(): string {
  const random = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear();
  return `TK-${year}-${random}`;
}

export async function POST(request: NextRequest) {
  return withObservability("/api/bookings", request, async (requestId) => {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`bookings:${ip}`, 10, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many booking attempts. Please wait a minute and retry." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const idempotencyKey = request.headers.get("idempotency-key")?.trim() || null;
    if (idempotencyKey) {
      const cachedResponse = await cacheGet<Record<string, unknown>>(
        `idem:booking:${idempotencyKey}`
      );
      if (cachedResponse) {
        return NextResponse.json(cachedResponse, {
          headers: { "X-Idempotent-Replay": "true" },
        });
      }
    }

    let body: BookingPayload;
    try {
      body = (await request.json()) as BookingPayload;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const fullName = (body.fullName || "").trim();
    const phone = (body.phone || "").trim();
    const eventDate = (body.eventDate || "").trim();
    const eventType = (body.eventType || "").trim();
    const packageId = (body.packageId || "").trim();
    const deliveryOption = (body.deliveryOption || "").trim();
    const notes = (body.notes || "").trim();

    const orangeQty = Number(body.orangeQty ?? 0);
    const pinkQty = Number(body.pinkQty ?? 0);

    if (fullName.length < 2) {
      return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
    }
    if (!/^[+\d\s-]{8,18}$/.test(phone)) {
      return NextResponse.json(
        { error: "Please enter a valid phone or WhatsApp number." },
        { status: 400 }
      );
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
      return NextResponse.json(
        { error: "Please select a valid event date." },
        { status: 400 }
      );
    }
    if (
      !Number.isInteger(orangeQty) ||
      orangeQty < 0 ||
      orangeQty > MAX_ORANGE_QTY
    ) {
      return NextResponse.json(
        { error: `Royal Orange quantity must be between 0 and ${MAX_ORANGE_QTY}.` },
        { status: 400 }
      );
    }
    if (!Number.isInteger(pinkQty) || pinkQty < 0 || pinkQty > MAX_PINK_QTY) {
      return NextResponse.json(
        { error: `Classic Pink quantity must be between 0 and ${MAX_PINK_QTY}.` },
        { status: 400 }
      );
    }
    if (orangeQty + pinkQty < 1) {
      return NextResponse.json(
        { error: "Please select at least 1 pheta (Orange or Pink)." },
        { status: 400 }
      );
    }

    const pkg =
      RENTAL_PACKAGES.find((p) => p.id === packageId) ?? RENTAL_PACKAGES[0];
    const bookingRef = generateBookingRef();

    if (!isDatabaseConfigured()) {
      const responsePayload = {
        bookingRef,
        persisted: false,
        rentalTotal: pkg.price,
        depositAmount: pkg.deposit,
        message:
          "Booking summary prepared! Connect DATABASE_URL in .env.local to persist reservations in Neon PostgreSQL.",
      };
      if (idempotencyKey) {
        await cacheSet(`idem:booking:${idempotencyKey}`, responsePayload, 300);
      }
      return NextResponse.json(responsePayload);
    }

    await ensureBookingsTable();
    const sql = getSql();

    if (idempotencyKey) {
      const existingByKey = await withTimeout(
        sql`
          SELECT booking_ref, rental_total, deposit_amount
          FROM bookings
          WHERE idempotency_key = ${idempotencyKey}
          LIMIT 1
        `,
        DB_TIMEOUT_MS,
        "Neon idempotency check"
      );
      if (existingByKey.length > 0) {
        const replayPayload = {
          bookingRef: existingByKey[0].booking_ref,
          persisted: true,
          rentalTotal: existingByKey[0].rental_total,
          depositAmount: existingByKey[0].deposit_amount,
        };
        await cacheSet(`idem:booking:${idempotencyKey}`, replayPayload, 300);
        return NextResponse.json(replayPayload, {
          headers: { "X-Idempotent-Replay": "true" },
        });
      }
    }

    const existing = await withTimeout(
      sql`
        SELECT
          COALESCE(SUM(orange_qty), 0)::int AS booked_orange,
          COALESCE(SUM(pink_qty), 0)::int AS booked_pink
        FROM bookings
        WHERE event_date = ${eventDate}::date
          AND status <> 'cancelled'
      `,
      DB_TIMEOUT_MS,
      "Neon stock check"
    );

    const bookedOrange = Number(existing[0]?.booked_orange ?? 0);
    const bookedPink = Number(existing[0]?.booked_pink ?? 0);
    const remainingOrange = Math.max(0, MAX_ORANGE_QTY - bookedOrange);
    const remainingPink = Math.max(0, MAX_PINK_QTY - bookedPink);

    if (remainingOrange === 0 && remainingPink === 0) {
      return NextResponse.json(
        {
          error: `Currently out of stock on ${eventDate}. All 110 phetas are already reserved for this date.`,
        },
        { status: 409 }
      );
    }

    if (orangeQty > remainingOrange) {
      return NextResponse.json(
        {
          error:
            remainingOrange === 0
              ? `Royal Orange is currently out of stock on ${eventDate}.`
              : `Only ${remainingOrange} Royal Orange phetas remain available on ${eventDate}.`,
        },
        { status: 409 }
      );
    }
    if (pinkQty > remainingPink) {
      return NextResponse.json(
        {
          error:
            remainingPink === 0
              ? `Classic Pink is currently out of stock on ${eventDate}.`
              : `Only ${remainingPink} Classic Pink phetas remain available on ${eventDate}.`,
        },
        { status: 409 }
      );
    }

    await withTimeout(
      sql`
        INSERT INTO bookings (
          booking_ref,
          full_name,
          phone,
          event_date,
          event_type,
          package_id,
          orange_qty,
          pink_qty,
          delivery_option,
          notes,
          rental_total,
          deposit_amount,
          source,
          idempotency_key
        )
        VALUES (
          ${bookingRef},
          ${fullName},
          ${phone},
          ${eventDate}::date,
          ${eventType},
          ${pkg.id},
          ${orangeQty},
          ${pinkQty},
          ${deliveryOption},
          ${notes || null},
          ${pkg.price},
          ${pkg.deposit},
          'website',
          ${idempotencyKey}
        )
      `,
      DB_TIMEOUT_MS,
      "Neon booking insert"
    );

    // Invalidate cached month availability & send email notification before returning
    await cacheDel(`availability:${eventDate.slice(0, 7)}`);
    const emailSent = await enqueueOrderNotificationEmail(
      {
        bookingRef,
        fullName,
        phone,
        eventDate,
        eventType,
        packageName: pkg.name,
        orangeQty,
        pinkQty,
        deliveryOption,
        notes,
        rentalTotal: pkg.price,
        depositAmount: pkg.deposit,
      },
      requestId
    );

    const responsePayload = {
      bookingRef,
      persisted: true,
      emailSent,
      rentalTotal: pkg.price,
      depositAmount: pkg.deposit,
    };
    if (idempotencyKey) {
      await cacheSet(`idem:booking:${idempotencyKey}`, responsePayload, 300);
    }

    return NextResponse.json(responsePayload);
  });
}
