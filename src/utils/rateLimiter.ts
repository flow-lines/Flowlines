export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export class SlidingWindowRateLimiter {
  private readonly windowMs: number;
  private readonly maxRequests: number;
  private readonly buckets: Map<string, number[]> = new Map();

  constructor(windowMs = 10 * 60 * 1000, maxRequests = 20) {
    this.windowMs = Math.max(1000, windowMs);
    this.maxRequests = Math.max(1, maxRequests);
  }

  public check(key: string, nowMs = Date.now()): RateLimitDecision {
    const cleanKey = String(key || 'anonymous').slice(0, 160);
    const cutoff = nowMs - this.windowMs;
    const prev = this.buckets.get(cleanKey) || [];
    const active = prev.filter((ts) => ts > cutoff);

    if (active.length >= this.maxRequests) {
      const oldest = active[0] || nowMs;
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - nowMs);
      this.buckets.set(cleanKey, active);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    active.push(nowMs);
    this.buckets.set(cleanKey, active);

    // Periodic pruning to prevent unbounded memory growth across transient IPs
    if (this.buckets.size > 2000) {
      for (const [k, timestamps] of this.buckets.entries()) {
        const recent = timestamps.filter((ts) => ts > cutoff);
        if (recent.length === 0) {
          this.buckets.delete(k);
        } else {
          this.buckets.set(k, recent);
        }
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - active.length),
      retryAfterSeconds: 0,
    };
  }
}

export function extractClientIp(
  headers: Record<string, string | string[] | undefined>,
  fallbackIp?: string
): string {
  const forwarded = headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return String(forwarded[0]).split(',')[0].trim();
  }
  const realIp = headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return fallbackIp || 'unknown';
}

export function isHoneypotTriggered(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  const record = body as Record<string, unknown>;
  const trap = record._hp_field ?? record._hp_website;
  return typeof trap === 'string' && trap.trim().length > 0;
}
