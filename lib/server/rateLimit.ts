import "server-only";

import { isIP } from "node:net";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

type IpSource = "none" | "cloudflare" | "proxy";

function normalizedIp(value: string | null): string | null {
  const candidate = String(value || "").trim().replace(/^\[|\]$/g, "");
  return isIP(candidate) ? candidate : null;
}

function ipSource(): IpSource {
  const value = String(process.env.CLIENT_IP_SOURCE || "none").trim().toLowerCase();
  if (value === "cloudflare" || value === "proxy") return value;
  return "none";
}

export function clientAddress(request: Request): string {
  // Proxy başlıkları doğrudan internete açık Node sunucusunda güvenilir değildir.
  // Yalnızca hosting/reverse-proxy bu başlıkları overwrite ediyorsa env ile açılır.
  const source = ipSource();
  if (source === "cloudflare") return normalizedIp(request.headers.get("cf-connecting-ip")) || "unknown";
  if (source === "proxy") {
    const real = normalizedIp(request.headers.get("x-real-ip"));
    if (real) return real;
    return normalizedIp(request.headers.get("x-forwarded-for")?.split(",")[0] || null) || "unknown";
  }
  return "unknown";
}

export function consumeRateLimit(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  if (!buckets.has(key) && buckets.size >= 5000) {
    cleanup(now);
    if (buckets.size >= 5000) return { allowed: false, retryAfter: 60 };
  }
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    cleanup(now);
    return { allowed: true, retryAfter: 0 };
  }
  current.count += 1;
  if (current.count <= limit) return { allowed: true, retryAfter: 0 };
  return { allowed: false, retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)) };
}

function cleanup(now: number) {
  if (buckets.size < 2000) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}
