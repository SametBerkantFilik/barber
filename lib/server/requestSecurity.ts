import "server-only";

import { NextResponse } from "next/server";

function normalizeHost(value: string | null): string {
  return String(value || "").trim().toLowerCase().replace(/\.$/, "");
}

/**
 * State-changing endpoints are same-origin only in browsers. Requests without
 * browser fetch metadata (CLI/health tooling) remain supported; modern browser
 * cross-site submissions are rejected before auth/body processing.
 */
export function rejectCrossSiteMutation(request: Request): NextResponse | null {
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite === "cross-site" || fetchSite === "same-site") {
    return NextResponse.json({ error: "Geçersiz istek kaynağı" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  const origin = request.headers.get("origin");
  if (!origin) return null;

  try {
    const originHost = normalizeHost(new URL(origin).host);
    const proxyMode = ["cloudflare", "proxy"].includes(String(process.env.CLIENT_IP_SOURCE || "none").trim().toLowerCase());
    const forwardedHost = proxyMode ? normalizeHost(request.headers.get("x-forwarded-host")?.split(",")[0] || null) : "";
    const host = forwardedHost || normalizeHost(request.headers.get("host")) || normalizeHost(new URL(request.url).host);
    if (!originHost || !host || originHost !== host) {
      return NextResponse.json({ error: "Geçersiz istek kaynağı" }, { status: 403, headers: { "Cache-Control": "no-store" } });
    }
  } catch {
    return NextResponse.json({ error: "Geçersiz istek kaynağı" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  return null;
}

export type JsonBodyResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: 400 | 413; error: string };

export async function readJsonBodyLimited<T>(request: Request, maxBytes = 16 * 1024): Promise<JsonBodyResult<T>> {
  const rawLength = request.headers.get("content-length");
  if (rawLength) {
    const length = Number(rawLength);
    if (!Number.isFinite(length) || length < 0) return { ok: false, status: 400, error: "Geçersiz istek" };
    if (length > maxBytes) return { ok: false, status: 413, error: "İstek gövdesi çok büyük" };
  }

  if (!request.body) return { ok: false, status: 400, error: "Geçersiz istek" };
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, status: 413, error: "İstek gövdesi çok büyük" };
      }
      chunks.push(value);
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) { merged.set(chunk, offset); offset += chunk.byteLength; }
    const parsed = JSON.parse(new TextDecoder().decode(merged)) as T;
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, status: 400, error: "Geçersiz istek" };
  } finally {
    reader.releaseLock();
  }
}
