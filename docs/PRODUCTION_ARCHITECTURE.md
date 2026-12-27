# TurbanKnot Production Architecture & 32-Point Checklist

## 1. FAST (Performance)
- **Redis caching for frequent reads**: `src/lib/cache.ts` caches `/api/availability?month=YYYY-MM` in Upstash Redis REST (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`) with a 30s TTL and automatic in-memory fallback, invalidated on booking mutations.
- **Paginate all list endpoints**: `GET /api/admin/bookings` supports `?page=1&limit=25` with SQL `LIMIT/OFFSET` and separate aggregate analytics.
- **Brotli/Gzip compression**: Enabled via `compress: true` in `next.config.ts`.
- **Lazy load off-screen images**: Below-the-fold images (`model-orange.png`, `model-pink.png`, footer crest) use `loading="lazy"`; hero/navbar use `priority`.
- **Eliminate N+1 database queries**: Single-query `GROUP BY` and `Promise.all` aggregates across all API routes.
- **Serve images in WebP/AVIF**: `next.config.ts` enables `formats: ["image/avif", "image/webp"]` in production.
- **Debounce search inputs**: `/admin` search input debounces 250ms before querying `/api/admin/bookings`.

## 2. SECURE
- **Server-side secrets**: `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_PASSWORD_HASH`, `SMTP_APP_PASSWORD`, `RESEND_API_KEY`, and `UPSTASH_REDIS_REST_TOKEN` are never prefixed with `NEXT_PUBLIC_` and only read on the server.
- **Rate limiting**: `src/lib/rate-limit.ts` enforces sliding-window limits on `/api/bookings` (10/min/IP), `/api/availability` (60/min/IP), and `/api/admin/login` (5/min/IP).
- **Argon2id password hashing**: `src/lib/auth.ts` uses Node's built-in `crypto.argon2Sync("argon2id", ...)` with constant-time `timingSafeEqual`.
- **HttpOnly, Secure, SameSite cookies**: `POST /api/admin/login` sets `tk_admin_session` with `httpOnly: true`, `sameSite: "lax"`, and `secure: true` in production.
- **SQL injection prevention**: All Neon queries use parameterized tagged template literals (``sql`...` ``).
- **Backend RBAC**: `requireRole(request, [...])` enforces `admin`, `editor`, and `viewer` permissions across `/api/admin/bookings`.

## 3. RELIABLE
- **Track P95 API latency & OpenTelemetry tracing & Structured JSON logging**: `src/lib/observability.ts` assigns `X-Request-Id`, `traceparent`, and `Server-Timing` headers, records rolling P50/P95 latency (exposed at `GET /api/health`), and emits structured JSON logs.
- **Explicit API/DB timeouts**: `withTimeout(..., 5000)` on Neon queries and `AbortSignal.timeout(8000)` / socket timeouts on email/Redis calls.
- **Integration tests**: `tests/core.test.mjs` (`npm test`).
- **Platform-managed (Hosting & Neon)**:
  - *Automated deployment rollbacks*: Configure Vercel / Cloudflare Workers Instant Rollback on failed health checks (`/api/health`).
  - *Automated database backups*: Neon PostgreSQL provides continuous Point-In-Time Recovery (PITR) branches & snapshots.

## 4. PRETTY (UX & Perceived Speed)
- Responsive mobile-first layouts, explicit aspect ratios/dimensions to prevent CLS, skeleton loaders (`AvailabilityCalendar.tsx`, `/admin`), clear empty states, optimistic status updates in `/admin`, and `tk-fade-in` transitions respecting `prefers-reduced-motion`.

## 5. SCALABLE
- **Background job queue**: `enqueueOrderNotificationEmail` in `src/lib/email.ts` offloads emails to Upstash QStash (when `QSTASH_TOKEN` is set) or non-blocking async dispatch.
- **Circuit breakers**: `src/lib/circuit-breaker.ts` protects email delivery (`CLOSED` → `OPEN` after 3 failures for 60s → `HALF_OPEN`).
- **Idempotency keys**: `POST /api/bookings` enforces `Idempotency-Key` via Redis/memory cache and a unique `idempotency_key` column in Neon.
- **Stateless servers & Horizontal scaling**: Signed `HttpOnly` cookie sessions + Neon PostgreSQL + Upstash Redis allow running behind any load balancer (Vercel Edge / Cloudflare / AWS ALB) across multiple instances.
