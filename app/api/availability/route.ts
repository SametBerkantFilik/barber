import { NextResponse } from "next/server";
import { getTakenSlots } from "@/lib/server/reservationsDb";
import { BARBERS } from "@/lib/data";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Public: which slots are already taken for a barber on a given day. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const barberId = searchParams.get("barberId");
  const date = searchParams.get("date");

  if (
    !barberId ||
    !BARBERS.some((barber) => barber.id === barberId) ||
    !date ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return NextResponse.json(
      { error: "Geçerli berber ve tarih bilgisi gerekli" },
      { status: 400 },
    );
  }

  const taken = await getTakenSlots(barberId, date);
  return NextResponse.json(
    { taken },
    { headers: { "Cache-Control": "no-store" } },
  );
}
