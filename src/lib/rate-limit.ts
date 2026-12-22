export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetMs: number;
  mode: "upstash" | "memory";
}

// Local dev fallback when UPSTASH_REDIS_REST_* env vars are not set.
const globalForRl = globalThis as typeof globalThis & {
  __llmleaksMemoryBuckets?: Map<string, number[]>;
};
const memoryBuckets =
  globalForRl.__llmleaksMemoryBuckets ??
  (globalForRl.__llmleaksMemoryBuckets = new Map<string, number[]>());

export async function checkRateLimit(params: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const { key, limit, windowSeconds } = params;
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  const restUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const restToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (restUrl && restToken) {
    try {
      const bucketKey = `rl:${key}`;
      const res = await fetch(`${restUrl}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${restToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["ZREMRANGEBYSCORE", bucketKey, "-inf", String(now - windowMs)],
          ["ZADD", bucketKey, String(now), `${now}-${Math.random().toString(36).slice(2, 8)}`],
          ["ZCARD", bucketKey],
          ["EXPIRE", bucketKey, String(windowSeconds)],
        ]),
        cache: "no-store",
      });

      if (res.ok) {
        const data = (await res.json()) as Array<{ result?: number }>;
        const count = Number(data[2]?.result ?? 0);
        return {
          allowed: count <= limit,
          remaining: Math.max(0, limit - count),
          limit,
          resetMs: now + windowMs,
          mode: "upstash",
        };
      }
    } catch {
      // Fall through to in-memory limiter if Upstash is temporarily unreachable
    }
  }

  const timestamps = (memoryBuckets.get(key) ?? []).filter(
    (ts) => ts > now - windowMs,
  );
  if (timestamps.length >= limit) {
    const oldest = timestamps[0] ?? now;
    memoryBuckets.set(key, timestamps);
    return {
      allowed: false,
      remaining: 0,
      limit,
      resetMs: oldest + windowMs,
      mode: "memory",
    };
  }
  timestamps.push(now);
  memoryBuckets.set(key, timestamps);
  return {
    allowed: true,
    remaining: Math.max(0, limit - timestamps.length),
    limit,
    resetMs: now + windowMs,
    mode: "memory",
  };
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
