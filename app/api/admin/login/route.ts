import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  createAdminSessionToken,
  getAdminPassword,
  verifyAdminPassword,
} from "@/lib/server/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  let password = "";
  try {
    const body = await request.json();
    password = String(body.password || "");
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }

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
  if (!sessionToken) {
    return NextResponse.json({ error: "Oturum oluşturulamadı" }, { status: 503 });
  }

  const store = await cookies();
  store.set(ADMIN_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 8,
  });

  return NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
