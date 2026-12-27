import { NextRequest, NextResponse } from "next/server";
import { isRedisConfigured } from "@/lib/cache";
import { emailCircuitBreaker } from "@/lib/circuit-breaker";
import { isDatabaseConfigured } from "@/lib/db";
import { getLatencyStats, withObservability } from "@/lib/observability";

export async function GET(request: NextRequest) {
  return withObservability("/api/health", request, async () => {
    return NextResponse.json({
      status: "ok",
      database: isDatabaseConfigured() ? "configured" : "unconfigured",
      redis: isRedisConfigured() ? "configured" : "memory_fallback",
      emailCircuit: emailCircuitBreaker.getState(),
      latency: getLatencyStats(),
      timestamp: new Date().toISOString(),
    });
  });
}
