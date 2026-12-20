/**
 * Small in-memory sliding-window limiter.
 *
 * On Vercel each function instance has its own memory and it is cleared on a
 * cold start, so this is a speed bump against casual abuse, not a guarantee.
 * A shared store (e.g. Redis) would be needed for a hard limit.
 */
const hits = new Map();

/**
 * Records a hit for `key` and returns true if it is over `max` hits within
 * `windowMs`. A request that is over the limit is not counted.
 */
export function isRateLimited(key, { windowMs, max }) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);

  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }

  recent.push(now);
  hits.set(key, recent);
  return false;
}
