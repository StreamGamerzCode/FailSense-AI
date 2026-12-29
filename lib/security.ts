const WINDOW_MS = 60_000;
const MAX_REQUESTS = 5;
const MAX_TRACKED_KEYS = 10_000;

type RateEntry = { startedAt: number; hits: number[] };

const requestWindows = new Map<string, RateEntry>();

export function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

export function getClientKey(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  const forwardedIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (realIp || forwardedIp || "unknown").slice(0, 128);
}

export function takeRateLimit(key: string, now = Date.now()) {
  const entry = requestWindows.get(key) ?? { startedAt: now, hits: [] };
  entry.hits = entry.hits.filter((timestamp) => now - timestamp < WINDOW_MS);

  if (entry.hits.length >= MAX_REQUESTS) {
    requestWindows.set(key, entry);
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((entry.hits[0] + WINDOW_MS - now) / 1000)),
    };
  }

  entry.hits.push(now);
  requestWindows.set(key, entry);

  if (requestWindows.size > MAX_TRACKED_KEYS) {
    for (const [trackedKey, trackedEntry] of Array.from(requestWindows.entries())) {
      if (now - trackedEntry.startedAt > WINDOW_MS) requestWindows.delete(trackedKey);
      if (requestWindows.size <= MAX_TRACKED_KEYS) break;
    }
  }

  return { allowed: true, retryAfter: 0 };
}
