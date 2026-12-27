// Shared cache layer: uses Upstash Redis REST when configured,
// with an in-memory TTL fallback for single-instance/local runs.

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const memoryCache = new Map<string, MemoryEntry>();

function getUpstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return url && token ? { url, token } : null;
}

async function upstashCommand(args: (string | number)[]) {
  const cfg = getUpstashConfig();
  if (!cfg) return null;
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(2500),
  });
  if (!res.ok) {
    throw new Error(`Upstash Redis error (${res.status})`);
  }
  const data = (await res.json()) as { result: unknown };
  return data.result;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    if (getUpstashConfig()) {
      const raw = await upstashCommand(["GET", key]);
      if (typeof raw !== "string") return null;
      return JSON.parse(raw) as T;
    }
  } catch {
    // Fall back to memory cache if Redis is temporarily unreachable
  }

  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return JSON.parse(entry.value) as T;
}

export async function cacheSet(
  key: string,
  value: unknown,
  ttlSeconds = 30
): Promise<void> {
  const serialized = JSON.stringify(value);
  memoryCache.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });

  try {
    if (getUpstashConfig()) {
      await upstashCommand(["SET", key, serialized, "EX", ttlSeconds]);
    }
  } catch {
    // Non-fatal cache write failure
  }
}

export async function cacheDel(key: string): Promise<void> {
  memoryCache.delete(key);
  try {
    if (getUpstashConfig()) {
      await upstashCommand(["DEL", key]);
    }
  } catch {
    // Non-fatal cache delete failure
  }
}

export function isRedisConfigured(): boolean {
  return Boolean(getUpstashConfig());
}
