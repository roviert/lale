export interface RateLimiterOptions {
  windowMs: number;
  max: number;
  maxKeys?: number;
}

/** Простой in-memory лимитер по ключу (IP / IP+email) с очисткой старых ключей. */
export function createRateLimiter(options: RateLimiterOptions) {
  const maxKeys = options.maxKeys ?? 5_000;
  const buckets = new Map<string, number[]>();

  return function isAllowed(key: string, now = Date.now()): boolean {
    if (buckets.size > maxKeys) {
      for (const [bucketKey, timestamps] of buckets) {
        const recent = timestamps.filter((t) => now - t < options.windowMs);
        if (recent.length === 0) {
          buckets.delete(bucketKey);
        } else {
          buckets.set(bucketKey, recent);
        }
      }

      if (buckets.size > maxKeys) {
        buckets.clear();
      }
    }

    const previous = buckets.get(key) ?? [];
    const recent = previous.filter((t) => now - t < options.windowMs);

    if (recent.length >= options.max) {
      buckets.set(key, recent);
      return false;
    }

    recent.push(now);
    buckets.set(key, recent);
    return true;
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const firstForwarded = forwarded?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();

  return firstForwarded || realIp || "unknown";
}
