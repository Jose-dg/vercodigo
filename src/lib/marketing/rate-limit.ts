/** Límite de tasa en memoria por instancia: frena ráfagas desde un mismo origen. */
type RateBucket = { count: number; expiresAt: number };

export function createRateLimiter(limit: number, windowMs: number) {
  const buckets = new Map<string, RateBucket>();
  return function isRateLimited(key: string) {
    const now = Date.now();
    const current = buckets.get(key);
    if (!current || current.expiresAt <= now) {
      buckets.set(key, { count: 1, expiresAt: now + windowMs });
      return false;
    }
    current.count += 1;
    return current.count > limit;
  };
}
