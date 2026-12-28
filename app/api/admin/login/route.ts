import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
  getAdminPassword,
  registerAdminSession,
  verifyAdminPassword,
} from "@/lib/server/auth";
import { clientAddress, consumeRateLimit } from "@/lib/server/rateLimit";
import { readJsonBodyLimited, rejectCrossSiteMutation } from "@/lib/server/requestSecurity";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const originError = rejectCrossSiteMutation(request);
  if (originError) return originError;
  const address = clientAddress(request);
  const perClient = consumeRateLimit(`admin-login:${address}`, address === "unknown" ? 5 : 8, 15 * 60 * 1000);
  const global = consumeRateLimit("admin-login:global", 80, 15 * 60 * 1000);
  const rate = !perClient.allowed ? perClient : global;
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Çok fazla giriş denemesi. Lütfen biraz sonra tekrar deneyin." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter), "Cache-Control": "no-store" } },
    );
  }

  const parsed = await readJsonBodyLimited<{ password?: unknown }>(request, 4 * 1024);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status, headers: { "Cache-Control": "no-store" } });
  const password = String(parsed.data.password || "");

  if (!getAdminPassword()) {
    return NextResponse.json(
      { error: "Admin şifresi sunucuda yapılandırılmamış" },
      { status: 503 },
    );
  }

  if (!password || password.length > 256 || !verifyAdminPassword(password)) {
    return NextResponse.json({ error: "Hatalı şifre" }, { status: 401 });
  }

  const sessionToken = createAdminSessionToken();
  if (!sessionToken || !(await registerAdminSession(sessionToken))) {
    return NextResponse.json({ error: "Oturum oluşturulamadı" }, { status: 503 });
  }

  const store = await cookies();
  store.set(ADMIN_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: ADMIN_SESSION_MAX_AGE,
  });

  return NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
