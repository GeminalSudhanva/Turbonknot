import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";

const MAX_SAMPLES = 200;
const latencySamples: number[] = [];

export function recordLatency(durationMs: number): void {
  latencySamples.push(durationMs);
  if (latencySamples.length > MAX_SAMPLES) {
    latencySamples.shift();
  }
}

export function getLatencyStats() {
  if (latencySamples.length === 0) {
    return { count: 0, p50Ms: 0, p95Ms: 0 };
  }
  const sorted = [...latencySamples].sort((a, b) => a - b);
  const p50Idx = Math.floor(sorted.length * 0.5);
  const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
  return {
    count: sorted.length,
    p50Ms: Math.round(sorted[p50Idx]),
    p95Ms: Math.round(sorted[p95Idx]),
  };
}

export function logStructured(
  level: "info" | "warn" | "error",
  payload: Record<string, unknown>
): void {
  const entry = {
    level,
    timestamp: new Date().toISOString(),
    service: "turbanknot-web",
    ...payload,
  };
  if (level === "error") {
    console.error(JSON.stringify(entry));
  } else {
    console.log(JSON.stringify(entry));
  }
}

export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function withObservability(
  routeName: string,
  request: NextRequest,
  handler: (requestId: string) => Promise<NextResponse>
): Promise<NextResponse> {
  const requestId = request.headers.get("x-request-id") || randomUUID();
  const traceparent =
    request.headers.get("traceparent") ||
    `00-${requestId.replace(/-/g, "").padEnd(32, "0").slice(0, 32)}-${randomUUID().replace(/-/g, "").slice(0, 16)}-01`;
  const start = performance.now();

  try {
    const response = await handler(requestId);
    const durationMs = Math.round(performance.now() - start);
    recordLatency(durationMs);

    response.headers.set("X-Request-Id", requestId);
    response.headers.set("traceparent", traceparent);
    response.headers.set("Server-Timing", `app;dur=${durationMs}`);

    logStructured("info", {
      requestId,
      traceparent,
      route: routeName,
      method: request.method,
      status: response.status,
      durationMs,
    });

    return response;
  } catch (error) {
    const durationMs = Math.round(performance.now() - start);
    recordLatency(durationMs);
    logStructured("error", {
      requestId,
      traceparent,
      route: routeName,
      method: request.method,
      durationMs,
      error: error instanceof Error ? error.message : String(error),
    });
    const res = NextResponse.json(
      { error: "Internal server error", requestId },
      { status: 500 }
    );
    res.headers.set("X-Request-Id", requestId);
    res.headers.set("traceparent", traceparent);
    return res;
  }
}
