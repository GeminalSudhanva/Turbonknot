import nodemailer from "nodemailer";
import { formatINR } from "./catalog";
import { emailCircuitBreaker } from "./circuit-breaker";
import { logStructured, withTimeout } from "./observability";

export interface OrderEmailPayload {
  bookingRef: string;
  fullName: string;
  phone: string;
  eventDate: string;
  eventType: string;
  packageName: string;
  orangeQty: number;
  pinkQty: number;
  deliveryOption: string;
  notes: string;
  rentalTotal: number;
  depositAmount: number;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildEmailContent(order: OrderEmailPayload) {
  const halfAdvance = Math.round(order.rentalTotal / 2);
  const totalPieces = order.orangeQty + order.pinkQty;
  const cleanPhone = order.phone.replace(/[^\d+]/g, "");

  const subject = `New TurbanKnot Booking: ${order.bookingRef} (${order.eventDate} • ${totalPieces} Phetas)`;

  const text = [
    `New TurbanKnot Pheta Rental Booking!`,
    ``,
    `Booking Reference: ${order.bookingRef}`,
    `Customer Name: ${order.fullName}`,
    `Phone / WhatsApp: ${order.phone}`,
    `Event Date: ${order.eventDate}`,
    `Event Type: ${order.eventType}`,
    `Package: ${order.packageName} (${formatINR(order.rentalTotal)})`,
    `Color Split: ${order.orangeQty} Royal Orange + ${order.pinkQty} Classic Pink (Total: ${totalPieces})`,
    `Delivery: ${order.deliveryOption}`,
    `50% Advance: ${formatINR(halfAdvance)} | 50% on Delivery: ${formatINR(halfAdvance)}`,
    `Refundable Deposit: ${formatINR(order.depositAmount)}`,
    order.notes ? `Notes: ${order.notes}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const html = `
    <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background:#FAF7F2; padding:24px; color:#231F20;">
      <div style="max-width:600px; margin:0 auto; background:#FFFFFF; border:1px solid #C6A15B; border-radius:16px; overflow:hidden;">
        <div style="background:#5A1224; color:#FAF7F2; padding:20px 24px;">
          <p style="margin:0; font-size:11px; letter-spacing:2px; text-transform:uppercase; color:#C6A15B;">TurbanKnot • New Reservation</p>
          <h1 style="margin:6px 0 0; font-size:22px; font-weight:600;">Booking ${escapeHtml(order.bookingRef)}</h1>
        </div>
        <div style="padding:24px;">
          <table style="width:100%; border-collapse:collapse; font-size:14px;">
            <tr><td style="padding:8px 0; color:#5C5552; width:40%;">Customer Name</td><td style="padding:8px 0; font-weight:600;">${escapeHtml(order.fullName)}</td></tr>
            <tr><td style="padding:8px 0; color:#5C5552;">Phone / WhatsApp</td><td style="padding:8px 0; font-weight:600;"><a href="tel:${escapeHtml(cleanPhone)}" style="color:#5A1224;">${escapeHtml(order.phone)}</a></td></tr>
            <tr><td style="padding:8px 0; color:#5C5552;">Event Date</td><td style="padding:8px 0; font-weight:600;">${escapeHtml(order.eventDate)}</td></tr>
            <tr><td style="padding:8px 0; color:#5C5552;">Event Type</td><td style="padding:8px 0; font-weight:600;">${escapeHtml(order.eventType)}</td></tr>
            <tr><td style="padding:8px 0; color:#5C5552;">Package</td><td style="padding:8px 0; font-weight:600;">${escapeHtml(order.packageName)} (${formatINR(order.rentalTotal)})</td></tr>
            <tr><td style="padding:8px 0; color:#5C5552;">Color Split</td><td style="padding:8px 0; font-weight:600;">${order.orangeQty} Royal Orange + ${order.pinkQty} Classic Pink (${totalPieces} total)</td></tr>
            <tr><td style="padding:8px 0; color:#5C5552;">Delivery Option</td><td style="padding:8px 0; font-weight:600;">${escapeHtml(order.deliveryOption)}</td></tr>
            <tr><td style="padding:8px 0; color:#5C5552;">Payment Split</td><td style="padding:8px 0; font-weight:600;">${formatINR(halfAdvance)} Advance / ${formatINR(halfAdvance)} on Delivery</td></tr>
            <tr><td style="padding:8px 0; color:#5C5552;">Refundable Deposit</td><td style="padding:8px 0; font-weight:600;">${formatINR(order.depositAmount)}</td></tr>
            ${order.notes ? `<tr><td style="padding:8px 0; color:#5C5552;">Notes</td><td style="padding:8px 0;">${escapeHtml(order.notes)}</td></tr>` : ""}
          </table>
        </div>
      </div>
    </div>
  `;

  return { subject, text, html };
}

export async function sendOrderNotificationEmail(
  order: OrderEmailPayload
): Promise<boolean> {
  const to =
    process.env.NOTIFICATION_EMAIL?.trim() || process.env.SMTP_USER?.trim();
  if (!to) {
    return false;
  }

  const { subject, text, html } = buildEmailContent(order);

  return emailCircuitBreaker.execute(async () => {
    // Option 1: Resend API (if RESEND_API_KEY is configured)
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (resendKey) {
      const from =
        process.env.RESEND_FROM?.trim() || "TurbanKnot <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from, to: [to], subject, text, html }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Resend email failed (${res.status}): ${errText}`);
      }
      return true;
    }

    // Option 2: Gmail / SMTP via Nodemailer with explicit timeout
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_APP_PASSWORD?.trim();
    if (smtpUser && smtpPass) {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 8000,
      });

      await withTimeout(
        transporter.sendMail({
          from: `"TurbanKnot Bookings" <${smtpUser}>`,
          to,
          subject,
          text,
          html,
        }),
        8000,
        "SMTP sendMail"
      );
      return true;
    }

    return false;
  });
}

/**
 * Dispatch order notification email via Upstash QStash (when configured)
 * or await the circuit-breaker-protected SMTP/Resend call so serverless
 * runtimes (Netlify/Vercel) do not freeze before delivery completes.
 */
export async function enqueueOrderNotificationEmail(
  order: OrderEmailPayload,
  requestId: string
): Promise<boolean> {
  const qstashToken = process.env.QSTASH_TOKEN?.trim();
  const qstashTarget = process.env.QSTASH_EMAIL_WEBHOOK_URL?.trim();

  if (qstashToken && qstashTarget) {
    try {
      await fetch(
        `https://qstash.upstash.io/v2/publish/${encodeURIComponent(qstashTarget)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${qstashToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(order),
          signal: AbortSignal.timeout(3000),
        }
      );
      return true;
    } catch (err) {
      logStructured("warn", {
        requestId,
        event: "qstash_enqueue_failed",
        error: err instanceof Error ? err.message : String(err),
      });
      return false;
    }
  }

  try {
    return await sendOrderNotificationEmail(order);
  } catch (err) {
    logStructured("warn", {
      requestId,
      event: "email_delivery_failed",
      circuitState: emailCircuitBreaker.getState(),
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}
