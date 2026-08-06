import { NextResponse } from "next/server";
import { deleteReservation } from "@/lib/server/reservationsDb";
import { isAuthed } from "@/lib/server/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Admin: remove a reservation (frees the slot). */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthed())) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }
  const { id } = await params;
  if (!/^res_[a-zA-Z0-9_-]+$/.test(id)) {
    return NextResponse.json({ error: "Geçersiz randevu" }, { status: 400 });
  }
  const removed = await deleteReservation(id);
  if (!removed) {
    return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
  }
  return NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
