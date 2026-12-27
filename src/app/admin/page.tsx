"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  Lock,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  MAX_ORANGE_QTY,
  MAX_PINK_QTY,
  RENTAL_PACKAGES,
  clampOrange,
  clampPink,
  formatINR,
} from "@/lib/catalog";

interface AdminBooking {
  id: number;
  booking_ref: string;
  full_name: string;
  phone: string;
  event_date: string;
  event_type: string;
  package_id: string;
  orange_qty: number;
  pink_qty: number;
  delivery_option: string;
  notes: string | null;
  rental_total: number;
  deposit_amount: number;
  status: string;
  source: string;
  created_at: string;
}

interface AnalyticsSummary {
  totalBookings: number;
  totalRevenue: number;
  heldDeposits: number;
  orangeBooked: number;
  pinkBooked: number;
  googleFormCount: number;
}

const STATUS_OPTIONS = [
  { value: "pending_advance", label: "Pending Advance" },
  { value: "confirmed", label: "Confirmed (50% Paid)" },
  { value: "delivered", label: "Delivered" },
  { value: "returned", label: "Returned & Refunded" },
  { value: "cancelled", label: "Cancelled" },
];

const SOURCE_LABELS: Record<string, string> = {
  website: "Website",
  google_form: "Google Form",
  whatsapp: "WhatsApp",
  manual: "Manual",
};

export default function AdminPortalPage() {
  const [passcodeInput, setPasscodeInput] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [role, setRole] = useState<"admin" | "editor" | "viewer">("viewer");
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary>({
    totalBookings: 0,
    totalRevenue: 0,
    heldDeposits: 0,
    orangeBooked: 0,
    pinkBooked: 0,
    googleFormCount: 0,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [inspectDate, setInspectDate] = useState("");

  // Manual / Google Form entry state
  const [showAddForm, setShowAddForm] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventType, setEventType] = useState("Wedding Baraat");
  const [packageId, setPackageId] = useState("mini-baraat");
  const [orangeQty, setOrangeQty] = useState(25);
  const [pinkQty, setPinkQty] = useState(25);
  const [deliveryOption, setDeliveryOption] = useState(
    "Self-Pickup (Hubballi-Dharwad)"
  );
  const [source, setSource] = useState("google_form");
  const [status, setStatus] = useState("confirmed");
  const [notes, setNotes] = useState("");
  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Debounce search input (250ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchBookings = useCallback(
    async (targetPage = page, targetStatus = statusFilter, targetQ = debouncedQuery) => {
      setLoading(true);
      setAuthError(null);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: "25",
          status: targetStatus,
          q: targetQ,
        });
        const res = await fetch(`/api/admin/bookings?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.status === 401) {
          setAuthenticated(false);
          return false;
        }
        const data = await res.json();
        if (!res.ok) {
          setActionError(data.error || "Unable to load bookings.");
          return false;
        }
        setBookings(data.bookings || []);
        if (data.analytics) setAnalytics(data.analytics);
        if (data.pagination) {
          setTotalPages(data.pagination.totalPages || 1);
          setTotalCount(data.pagination.total || 0);
        }
        if (data.role) setRole(data.role);
        setAuthenticated(true);
        return true;
      } catch {
        setActionError("Network error connecting to admin API.");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [page, statusFilter, debouncedQuery]
  );

  // Check existing HttpOnly session cookie on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/login", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled && data.authenticated) {
          setRole(data.role || "admin");
          setAuthenticated(true);
        }
      } catch {
        // Not signed in
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    (async () => {
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "25",
          status: statusFilter,
          q: debouncedQuery,
        });
        const res = await fetch(`/api/admin/bookings?${params.toString()}`, {
          cache: "no-store",
        });
        if (cancelled) return;
        if (res.status === 401) {
          setAuthenticated(false);
          return;
        }
        const data = await res.json();
        if (!res.ok || cancelled) return;
        setBookings(data.bookings || []);
        if (data.analytics) setAnalytics(data.analytics);
        if (data.pagination) {
          setTotalPages(data.pagination.totalPages || 1);
          setTotalCount(data.pagination.total || 0);
        }
        if (data.role) setRole(data.role);
      } catch {
        // Handled on explicit refresh
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authenticated, page, statusFilter, debouncedQuery]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Incorrect admin passcode.");
        return;
      }
      setRole(data.role || "admin");
      setPasscodeInput("");
      setAuthenticated(true);
    } catch {
      setAuthError("Network error signing in.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setBookings([]);
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          eventDate,
          eventType,
          packageId,
          orangeQty,
          pinkQty,
          deliveryOption,
          source,
          status,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormMsg(data.error || "Could not add booking.");
        return;
      }
      setFullName("");
      setPhone("");
      setNotes("");
      setFormMsg(`Added ${data.booking?.booking_ref} and updated live stock.`);
      await fetchBookings(page, statusFilter, debouncedQuery);
    } catch {
      setFormMsg("Network error saving booking.");
    } finally {
      setSaving(false);
    }
  };

  // Optimistic UI update for booking status
  const handleStatusChange = async (id: number, newStatus: string) => {
    setActionError(null);
    const previous = bookings;
    setBookings((curr) =>
      curr.map((b) => (b.id === id ? { ...b, status: newStatus } : b))
    );
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      if (!res.ok) {
        const data = await res.json();
        setBookings(previous);
        setActionError(data.error || "Failed to update status.");
        return;
      }
      await fetchBookings(page, statusFilter, debouncedQuery);
    } catch {
      setBookings(previous);
      setActionError("Network error updating status.");
    }
  };

  const handleDelete = async (id: number, ref: string) => {
    if (!window.confirm(`Delete booking ${ref}? This frees its stock immediately.`)) {
      return;
    }
    setActionError(null);
    const previous = bookings;
    setBookings((curr) => curr.filter((b) => b.id !== id));
    try {
      const res = await fetch(`/api/admin/bookings?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        setBookings(previous);
        setActionError(data.error || "Failed to delete booking.");
        return;
      }
      await fetchBookings(page, statusFilter, debouncedQuery);
    } catch {
      setBookings(previous);
      setActionError("Network error deleting booking.");
    }
  };

  const dateStock = useMemo(() => {
    if (!inspectDate) return null;
    const onDate = bookings.filter(
      (b) => b.event_date === inspectDate && b.status !== "cancelled"
    );
    const bookedOrange = onDate.reduce((s, b) => s + b.orange_qty, 0);
    const bookedPink = onDate.reduce((s, b) => s + b.pink_qty, 0);
    return {
      bookedOrange,
      bookedPink,
      remOrange: Math.max(0, MAX_ORANGE_QTY - bookedOrange),
      remPink: Math.max(0, MAX_PINK_QTY - bookedPink),
      count: onDate.length,
    };
  }, [bookings, inspectDate]);

  const canWrite = role === "admin" || role === "editor";
  const canDelete = role === "admin";

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center px-4 tk-fade-in">
        <div className="w-full max-w-md rounded-2xl border border-[#C6A15B]/60 bg-[#FFFFFF] p-8 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-12 overflow-hidden rounded-xl border border-[#C6A15B]/50 bg-[#FFFFFF] p-1">
              <Image
                src="/images/logo-turbanknot.png"
                alt="TurbanKnot"
                fill
                sizes="48px"
                className="object-contain"
              />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-semibold text-[#5A1224]">
                TurbanKnot Admin
              </h1>
              <p className="text-xs text-[#5C5552]">
                Stock, Google Form Sync &amp; Analytics
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-pwd"
                className="block text-xs font-semibold uppercase tracking-wider text-[#5C5552]"
              >
                Admin Passcode
              </label>
              <div className="relative mt-1.5">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#C6A15B]" />
                <input
                  id="admin-pwd"
                  type="password"
                  required
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter admin passcode"
                  className="w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] pl-10 pr-4 py-2.5 text-sm text-[#231F20] focus:border-[#5A1224] focus:outline-none"
                />
              </div>
            </div>

            {authError && (
              <p className="text-xs font-medium text-[#5A1224]">{authError}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#5A1224] py-3 text-sm font-semibold text-[#FAF7F2] hover:bg-[#420B19] disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Unlock Admin Portal"}
            </button>
          </form>

          <div className="mt-6 border-t border-[#E6DDD0] pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C5552] hover:text-[#5A1224]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to TurbanKnot Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#231F20] tk-fade-in">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#E6DDD0] bg-[#FFFFFF]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C5552] hover:text-[#5A1224]"
            >
              <ArrowLeft className="h-4 w-4" />
              Site
            </Link>
            <span className="text-[#E6DDD0]">|</span>
            <h1 className="font-serif text-2xl font-semibold text-[#5A1224]">
              TurbanKnot Operations &amp; Stock
            </h1>
            <span className="rounded-full border border-[#C6A15B]/60 bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#5A1224]">
              {role}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => fetchBookings(page, statusFilter, debouncedQuery)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2 text-xs font-semibold text-[#231F20] hover:border-[#C6A15B]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            {canWrite && (
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#5A1224] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#420B19]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Google Form / Manual Booking
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="inline-flex items-center gap-1 rounded-full border border-[#E6DDD0] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#5C5552] hover:border-[#5A1224] hover:text-[#5A1224]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {actionError && (
          <div
            role="alert"
            className="rounded-xl border border-[#5A1224]/40 bg-[#FFFFFF] px-4 py-3 text-sm font-medium text-[#5A1224]"
          >
            {actionError}
          </div>
        )}

        {/* Analytics Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E6DDD0] bg-[#FFFFFF] p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C5552]">
              <span>Active Bookings</span>
              <CalendarDays className="h-4 w-4 text-[#C6A15B]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#5A1224]">
              {analytics.totalBookings}
            </p>
            <p className="mt-1 text-xs text-[#5C5552]">
              {analytics.googleFormCount} synced from Google Form
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6DDD0] bg-[#FFFFFF] p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C5552]">
              <span>Rental Revenue</span>
              <IndianRupee className="h-4 w-4 text-[#C6A15B]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#5A1224]">
              {formatINR(analytics.totalRevenue)}
            </p>
            <p className="mt-1 text-xs text-[#5C5552]">
              Excludes cancelled bookings
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6DDD0] bg-[#FFFFFF] p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C5552]">
              <span>Deposits Held</span>
              <ShieldCheck className="h-4 w-4 text-[#C6A15B]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#231F20]">
              {formatINR(analytics.heldDeposits)}
            </p>
            <p className="mt-1 text-xs text-[#5C5552]">
              Confirmed &amp; out for delivery
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6DDD0] bg-[#FFFFFF] p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C5552]">
              <span>Phetas Reserved</span>
              <Package className="h-4 w-4 text-[#C6A15B]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#231F20]">
              {analytics.orangeBooked + analytics.pinkBooked}
            </p>
            <p className="mt-1 text-xs text-[#5C5552]">
              {analytics.orangeBooked} Orange • {analytics.pinkBooked} Pink
            </p>
          </div>
        </section>

        {/* Manual / Google Form Booking Entry Drawer */}
        {showAddForm && canWrite && (
          <section className="rounded-2xl border border-[#C6A15B] bg-[#FFFFFF] p-6">
            <h2 className="font-serif text-2xl font-semibold text-[#231F20]">
              Log Google Form or Manual Booking
            </h2>
            <p className="mt-1 text-xs text-[#5C5552]">
              Adding a Google Form booking here automatically updates Neon stock
              and blocks those phetas on the public calendar.
            </p>

            <form
              onSubmit={handleCreateManual}
              className="mt-5 grid gap-4 sm:grid-cols-3"
            >
              <input
                type="text"
                required
                placeholder="Customer Full Name *"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm"
              />
              <input
                type="tel"
                required
                placeholder="Phone / WhatsApp *"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm"
              />
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm"
              />

              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm"
              >
                <option value="Wedding Baraat">Wedding Baraat</option>
                <option value="Haldi">Haldi</option>
                <option value="Festival">Festival</option>
                <option value="College Fest">College Fest</option>
              </select>

              <select
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
                className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm"
              >
                {RENTAL_PACKAGES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.pieces} pcs — {formatINR(p.price)})
                  </option>
                ))}
              </select>

              <select
                value={deliveryOption}
                onChange={(e) => setDeliveryOption(e.target.value)}
                className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm"
              >
                <option value="Self-Pickup (Hubballi-Dharwad)">
                  Self-Pickup (Hubballi-Dharwad)
                </option>
                <option value="Venue Delivery & Pickup (+₹400)">
                  Venue Delivery &amp; Pickup (+₹400)
                </option>
              </select>

              <div>
                <label className="block text-[11px] font-semibold text-[#5C5552]">
                  Royal Orange Qty (Max {MAX_ORANGE_QTY})
                </label>
                <input
                  type="number"
                  min={0}
                  max={MAX_ORANGE_QTY}
                  value={orangeQty}
                  onChange={(e) =>
                    setOrangeQty(clampOrange(Number(e.target.value)))
                  }
                  className="mt-1 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5C5552]">
                  Classic Pink Qty (Max {MAX_PINK_QTY})
                </label>
                <input
                  type="number"
                  min={0}
                  max={MAX_PINK_QTY}
                  value={pinkQty}
                  onChange={(e) => setPinkQty(clampPink(Number(e.target.value)))}
                  className="mt-1 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#5C5552]">
                    Source
                  </label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-2.5 py-2 text-sm"
                  >
                    <option value="google_form">Google Form</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="manual">Manual</option>
                    <option value="website">Website</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#5C5552]">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-2.5 py-2 text-sm"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <input
                type="text"
                placeholder="Notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm sm:col-span-2"
              />

              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#5A1224] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#420B19] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save to Neon & Update Stock"}
              </button>
            </form>

            {formMsg && (
              <p className="mt-3 text-xs font-semibold text-[#5A1224]">
                {formMsg}
              </p>
            )}
          </section>
        )}

        {/* Date Stock Inspector + Debounced Search/Filter */}
        <section className="grid gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#E6DDD0] bg-[#FFFFFF] p-5 lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C6A15B]">
              Date Stock Checker
            </p>
            <div className="mt-2 flex items-center gap-3">
              <input
                type="date"
                value={inspectDate}
                onChange={(e) => setInspectDate(e.target.value)}
                aria-label="Inspect stock for date"
                className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm"
              />
              {dateStock ? (
                <div className="text-xs text-[#5C5552]">
                  <span className="font-semibold text-[#231F20]">
                    {dateStock.remOrange}/{MAX_ORANGE_QTY} Orange
                  </span>{" "}
                  •{" "}
                  <span className="font-semibold text-[#231F20]">
                    {dateStock.remPink}/{MAX_PINK_QTY} Pink
                  </span>{" "}
                  left ({dateStock.count} orders)
                </div>
              ) : (
                <span className="text-xs text-[#5C5552]">
                  Pick a date to check remaining fleet
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-[#E6DDD0] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center lg:col-span-7">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#5C5552]" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name, phone, ref, or YYYY-MM-DD..."
                className="w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm"
            >
              <option value="all">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Bookings Table with Skeleton Loader & Pagination */}
        <section className="overflow-hidden rounded-2xl border border-[#E6DDD0] bg-[#FFFFFF]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E6DDD0] bg-[#FAF7F2] text-xs uppercase tracking-wider text-[#5C5552]">
                <tr>
                  <th className="px-4 py-3">Ref &amp; Source</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Event Date</th>
                  <th className="px-4 py-3">Color Split</th>
                  <th className="px-4 py-3">Rental / Deposit</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DDD0]">
                {loading && bookings.length === 0 ? (
                  Array.from({ length: 4 }).map((_, idx) => (
                    <tr key={`skel-row-${idx}`}>
                      <td colSpan={7} className="px-4 py-4">
                        <div className="h-5 w-full animate-pulse rounded bg-[#FAF7F2]" />
                      </td>
                    </tr>
                  ))
                ) : bookings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center text-[#5C5552]"
                    >
                      <p className="font-medium text-[#231F20]">
                        No bookings match your current filter.
                      </p>
                      <p className="mt-1 text-xs">
                        Add a Google Form booking above or clear your search.
                      </p>
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-[#FAF7F2]/60">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#5A1224]">
                          {b.booking_ref}
                        </p>
                        <span className="mt-0.5 inline-block rounded-full border border-[#E6DDD0] bg-[#FAF7F2] px-2 py-0.5 text-[11px] text-[#5C5552]">
                          {SOURCE_LABELS[b.source] || b.source}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#231F20]">
                          {b.full_name}
                        </p>
                        <p className="text-xs text-[#5C5552]">{b.phone}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#231F20]">
                          {b.event_date}
                        </p>
                        <p className="text-xs text-[#5C5552]">{b.event_type}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <span className="font-semibold text-[#D96B27]">
                          {b.orange_qty} Orange
                        </span>{" "}
                        +{" "}
                        <span className="font-semibold text-[#C73866]">
                          {b.pink_qty} Pink
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-semibold text-[#231F20]">
                          {formatINR(b.rental_total)}
                        </p>
                        <p className="text-[#5C5552]">
                          Dep: {formatINR(b.deposit_amount)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={b.status}
                          disabled={!canWrite}
                          onChange={(e) =>
                            handleStatusChange(b.id, e.target.value)
                          }
                          aria-label={`Status for ${b.booking_ref}`}
                          className="rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium text-[#231F20] disabled:opacity-60"
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(b.id, b.booking_ref)}
                            aria-label={`Delete ${b.booking_ref}`}
                            className="rounded-lg border border-[#E6DDD0] p-1.5 text-[#5C5552] hover:border-[#5A1224] hover:text-[#5A1224]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex items-center justify-between border-t border-[#E6DDD0] bg-[#FAF7F2] px-4 py-3 text-xs text-[#5C5552]">
            <span>
              Page <strong className="text-[#231F20]">{page}</strong> of{" "}
              <strong className="text-[#231F20]">{totalPages}</strong> ({totalCount}{" "}
              total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E6DDD0] bg-[#FFFFFF] px-3 py-1.5 font-semibold text-[#231F20] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E6DDD0] bg-[#FFFFFF] px-3 py-1.5 font-semibold text-[#231F20] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
