import { neon } from "@neondatabase/serverless";
import { withTimeout } from "./observability";

let schemaInitialized = false;
export const DB_TIMEOUT_MS = 5000;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return neon(url);
}

export async function ensureBookingsTable() {
  if (schemaInitialized || !isDatabaseConfigured()) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      booking_ref TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      event_date DATE NOT NULL,
      event_type TEXT NOT NULL,
      package_id TEXT NOT NULL,
      orange_qty INTEGER NOT NULL CHECK (orange_qty >= 0 AND orange_qty <= 50),
      pink_qty INTEGER NOT NULL CHECK (pink_qty >= 0 AND pink_qty <= 60),
      delivery_option TEXT NOT NULL,
      notes TEXT,
      rental_total INTEGER NOT NULL,
      deposit_amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending_advance',
      source TEXT NOT NULL DEFAULT 'website',
      idempotency_key TEXT UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT at_least_one_pheta CHECK (orange_qty + pink_qty >= 1)
    )
  `;
  await sql`
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'website'
  `;
  await sql`
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS idempotency_key TEXT UNIQUE
  `;
  await withTimeout(
    sql`CREATE INDEX IF NOT EXISTS idx_bookings_event_date ON bookings (event_date)`,
    DB_TIMEOUT_MS,
    "Neon schema index"
  );
  schemaInitialized = true;
}
