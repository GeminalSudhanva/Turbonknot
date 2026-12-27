import { NextRequest, NextResponse } from "next/server";
import {
  authenticatePasscode,
  getSessionFromRequest,
  setSessionCookie,
} from "@/lib/auth";
import { withObservability } from "@/lib/observability";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  return withObservability("/api/admin/login", request, async () => {
    const session = getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    return NextResponse.json({ authenticated: true, role: session.role });
  });
}

export async function POST(request: NextRequest) {
  return withObservability("/api/admin/login", request, async () => {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`admin-login:${ip}`, 5, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a minute." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    let body: { passcode?: string };
    try {
      body = (await request.json()) as { passcode?: string };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const passcode = String(body.passcode || "").trim();
    if (!passcode) {
      return NextResponse.json({ error: "Passcode is required." }, { status: 400 });
    }

    const role = authenticatePasscode(passcode);
    if (!role) {
      return NextResponse.json(
        { error: "Incorrect admin passcode." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({ authenticated: true, role });
    setSessionCookie(response, role);
    return response;
  });
}
