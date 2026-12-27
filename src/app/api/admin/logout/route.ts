import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { withObservability } from "@/lib/observability";

export async function POST(request: NextRequest) {
  return withObservability("/api/admin/logout", request, async () => {
    const response = NextResponse.json({ ok: true });
    clearSessionCookie(response);
    return response;
  });
}
