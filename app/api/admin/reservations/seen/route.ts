import { NextResponse } from "next/server";
import { isAuthed } from "@/lib/server/auth";
import { isReservationId, markReservationsSeen } from "@/lib/server/reservationsDb";
import { readJsonBodyLimited, rejectCrossSiteMutation } from "@/lib/server/requestSecurity";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const originError = rejectCrossSiteMutation(request);
  if (originError) return originError;
  if (!(await isAuthed())) return NextResponse.json({ error: "Yetkisiz" }, { status: 401, headers });

  const body = await readJsonBodyLimited<{ ids?: unknown }>(request, 24 * 1024);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status, headers });
  const ids = body.data?.ids;
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 200 || !ids.every(isReservationId)) {
    return NextResponse.json({ error: "Geçerli randevu kayıtlarını seçin." }, { status: 400, headers });
  }
  try {
    const result = await markReservationsSeen([...new Set(ids)]);
    return NextResponse.json({ ok: true, ...result }, { headers });
  } catch (error) {
    console.error("Randevular görüldü olarak işaretlenemedi", error);
    return NextResponse.json(
      { error: "Randevular görüldü olarak işaretlenemedi. Lütfen tekrar deneyin." },
      { status: 500, headers },
    );
  }
}
