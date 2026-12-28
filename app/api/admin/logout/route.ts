import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, revokeAdminSession } from "@/lib/server/auth";
import { rejectCrossSiteMutation } from "@/lib/server/requestSecurity";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const originError = rejectCrossSiteMutation(request);
  if (originError) return originError;
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  await revokeAdminSession(token);
  store.delete(ADMIN_COOKIE);
  return NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
