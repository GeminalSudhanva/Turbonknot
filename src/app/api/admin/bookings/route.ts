import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { cacheDel } from "@/lib/cache";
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
import { withObservability, withTimeout } from "@/lib/observability";

const VALID_STATUSES = [
  "pending_advance",
  "confirmed",
  "delivered",
  "returned",
  "cancelled",
] as const;

const VALID_SOURCES = ["website", "google_form", "whatsapp", "manual"] as const;

function generateManualRef(): string {
  const random = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear();
  return `TK-${year}-${random}`;
}

export async function GET(request: NextRequest) {
  return withObservability("/api/admin/bookings", request, async () => {
    const auth = requireRole(request, ["admin", "editor", "viewer"]);
    if (!auth.ok) return auth.response;

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "DATABASE_URL is not configured." },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 25)));
    const offset = (page - 1) * limit;
    const status = searchParams.get("status")?.trim() || "all";
    const q = searchParams.get("q")?.trim() || "";
    const searchLike = q ? `%${q}%` : null;

    await ensureBookingsTable();
    const sql = getSql();

    const [rows, countRows, analyticsRows] = await withTimeout(
      Promise.all([
        sql`
          SELECT
            id,
            booking_ref,
            full_name,
            phone,
            TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
            event_type,
            package_id,
            orange_qty,
            pink_qty,
            delivery_option,
            notes,
            rental_total,
            deposit_amount,
            status,
            COALESCE(source, 'website') AS source,
            created_at
          FROM bookings
          WHERE (${status === "all"} OR status = ${status})
            AND (
              ${searchLike === null}
              OR full_name ILIKE ${searchLike}
              OR phone ILIKE ${searchLike}
              OR booking_ref ILIKE ${searchLike}
              OR TO_CHAR(event_date, 'YYYY-MM-DD') ILIKE ${searchLike}
            )
          ORDER BY event_date ASC, created_at DESC
          LIMIT ${limit} OFFSET ${offset}
        `,
        sql`
          SELECT COUNT(*)::int AS total
          FROM bookings
          WHERE (${status === "all"} OR status = ${status})
            AND (
              ${searchLike === null}
              OR full_name ILIKE ${searchLike}
              OR phone ILIKE ${searchLike}
              OR booking_ref ILIKE ${searchLike}
              OR TO_CHAR(event_date, 'YYYY-MM-DD') ILIKE ${searchLike}
            )
        `,
        sql`
          SELECT
            COUNT(*) FILTER (WHERE status <> 'cancelled')::int AS total_bookings,
            COALESCE(SUM(rental_total) FILTER (WHERE status <> 'cancelled'), 0)::int AS total_revenue,
            COALESCE(SUM(deposit_amount) FILTER (WHERE status IN ('confirmed', 'delivered')), 0)::int AS held_deposits,
            COALESCE(SUM(orange_qty) FILTER (WHERE status <> 'cancelled'), 0)::int AS orange_booked,
            COALESCE(SUM(pink_qty) FILTER (WHERE status <> 'cancelled'), 0)::int AS pink_booked,
            COUNT(*) FILTER (WHERE status <> 'cancelled' AND COALESCE(source, 'website') = 'google_form')::int AS google_form_count
          FROM bookings
        `,
      ]),
      DB_TIMEOUT_MS,
      "Neon admin bookings query"
    );

    const total = Number(countRows[0]?.total ?? 0);
    const agg = analyticsRows[0] ?? {};

    return NextResponse.json({
      role: auth.session.role,
      bookings: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      analytics: {
        totalBookings: Number(agg.total_bookings ?? 0),
        totalRevenue: Number(agg.total_revenue ?? 0),
        heldDeposits: Number(agg.held_deposits ?? 0),
        orangeBooked: Number(agg.orange_booked ?? 0),
        pinkBooked: Number(agg.pink_booked ?? 0),
        googleFormCount: Number(agg.google_form_count ?? 0),
      },
    });
  });
}

export async function POST(request: NextRequest) {
  return withObservability("/api/admin/bookings", request, async () => {
    const auth = requireRole(request, ["admin", "editor"]);
    if (!auth.ok) return auth.response;

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "DATABASE_URL is not configured." },
        { status: 500 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const fullName = String(body.fullName || "").trim();
    const phone = String(body.phone || "").trim();
    const eventDate = String(body.eventDate || "").trim();
    const eventType = String(body.eventType || "Wedding Baraat").trim();
    const packageId = String(body.packageId || "mini-baraat").trim();
    const deliveryOption = String(
      body.deliveryOption || "Self-Pickup (Hubballi-Dharwad)"
    ).trim();
    const notes = String(body.notes || "").trim();
    const status = VALID_STATUSES.includes(
      body.status as (typeof VALID_STATUSES)[number]
    )
      ? String(body.status)
      : "confirmed";
    const source = VALID_SOURCES.includes(
      body.source as (typeof VALID_SOURCES)[number]
    )
      ? String(body.source)
      : "google_form";

    const orangeQty = Number(body.orangeQty ?? 0);
    const pinkQty = Number(body.pinkQty ?? 0);

    if (fullName.length < 2) {
      return NextResponse.json({ error: "Full name is required." }, { status: 400 });
    }
    if (phone.length < 6) {
      return NextResponse.json({ error: "Phone number is required." }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
      return NextResponse.json({ error: "Valid event date is required." }, { status: 400 });
    }
    if (
      !Number.isInteger(orangeQty) ||
      orangeQty < 0 ||
      orangeQty > MAX_ORANGE_QTY
    ) {
      return NextResponse.json(
        { error: `Orange quantity must be 0–${MAX_ORANGE_QTY}.` },
        { status: 400 }
      );
    }
    if (!Number.isInteger(pinkQty) || pinkQty < 0 || pinkQty > MAX_PINK_QTY) {
      return NextResponse.json(
        { error: `Pink quantity must be 0–${MAX_PINK_QTY}.` },
        { status: 400 }
      );
    }
    if (orangeQty + pinkQty < 1) {
      return NextResponse.json(
        { error: "Total phetas must be at least 1." },
        { status: 400 }
      );
    }

    const pkg =
      RENTAL_PACKAGES.find((p) => p.id === packageId) ?? RENTAL_PACKAGES[0];
    const bookingRef = generateManualRef();

    await ensureBookingsTable();
    const sql = getSql();

    if (status !== "cancelled") {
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
        "Neon admin stock check"
      );
      const remOrange = Math.max(
        0,
        MAX_ORANGE_QTY - Number(existing[0]?.booked_orange ?? 0)
      );
      const remPink = Math.max(
        0,
        MAX_PINK_QTY - Number(existing[0]?.booked_pink ?? 0)
      );

      if (orangeQty > remOrange) {
        return NextResponse.json(
          { error: `Only ${remOrange} Royal Orange phetas left on ${eventDate}.` },
          { status: 409 }
        );
      }
      if (pinkQty > remPink) {
        return NextResponse.json(
          { error: `Only ${remPink} Classic Pink phetas left on ${eventDate}.` },
          { status: 409 }
        );
      }
    }

    const inserted = await withTimeout(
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
          status,
          source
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
          ${status},
          ${source}
        )
        RETURNING id, booking_ref
      `,
      DB_TIMEOUT_MS,
      "Neon admin insert"
    );

    await cacheDel(`availability:${eventDate.slice(0, 7)}`);
    return NextResponse.json({ booking: inserted[0] }, { status: 201 });
  });
}

export async function PATCH(request: NextRequest) {
  return withObservability("/api/admin/bookings", request, async () => {
    const auth = requireRole(request, ["admin", "editor"]);
    if (!auth.ok) return auth.response;

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "DATABASE_URL is not configured." },
        { status: 500 }
      );
    }

    let body: { id?: number; status?: string };
    try {
      body = (await request.json()) as { id?: number; status?: string };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const id = Number(body.id);
    const status = String(body.status || "");
    if (!Number.isInteger(id) || id < 1) {
      return NextResponse.json(
        { error: "Valid booking id is required." },
        { status: 400 }
      );
    }
    if (!VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])) {
      return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
    }

    await ensureBookingsTable();
    const sql = getSql();
    const updated = await withTimeout(
      sql`
        UPDATE bookings
        SET status = ${status}
        WHERE id = ${id}
        RETURNING TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date
      `,
      DB_TIMEOUT_MS,
      "Neon admin patch"
    );
    if (updated[0]?.event_date) {
      await cacheDel(`availability:${String(updated[0].event_date).slice(0, 7)}`);
    }
    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(request: NextRequest) {
  return withObservability("/api/admin/bookings", request, async () => {
    const auth = requireRole(request, ["admin"]);
    if (!auth.ok) return auth.response;

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "DATABASE_URL is not configured." },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get("id"));
    if (!Number.isInteger(id) || id < 1) {
      return NextResponse.json(
        { error: "Valid booking id is required." },
        { status: 400 }
      );
    }

    await ensureBookingsTable();
    const sql = getSql();
    const deleted = await withTimeout(
      sql`
        DELETE FROM bookings
        WHERE id = ${id}
        RETURNING TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date
      `,
      DB_TIMEOUT_MS,
      "Neon admin delete"
    );
    if (deleted[0]?.event_date) {
      await cacheDel(`availability:${String(deleted[0].event_date).slice(0, 7)}`);
    }
    return NextResponse.json({ ok: true });
  });
}
