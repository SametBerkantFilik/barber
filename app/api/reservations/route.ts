import { NextResponse } from "next/server";
import {
  createReservation,
  listReservations,
  type CreateInput,
} from "@/lib/server/reservationsDb";
import { isAuthed } from "@/lib/server/auth";
import { SERVICES, BARBERS, TIME_SLOTS } from "@/lib/data";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function todayInIstanbul() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

/** Admin: list every reservation. */
export async function GET() {
  if (!(await isAuthed())) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }
  const reservations = await listReservations();
  return NextResponse.json(
    { reservations },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Public: create a reservation with server-side validation + conflict check. */
export async function POST(request: Request) {
  let body: Partial<CreateInput>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }

  const serviceId = String(body.serviceId || "");
  const barberId = String(body.barberId || "");
  const date = String(body.date || "");
  const time = String(body.time || "");
  const name = String(body.name || "").trim();
  const phone = String(body.phone || "").trim();
  const note = String(body.note || "").trim();

  // Validate against known data so the API can't be fed junk.
  const errors: string[] = [];
  if (!SERVICES.some((s) => s.id === serviceId)) errors.push("Geçersiz hizmet");
  if (!BARBERS.some((b) => b.id === barberId)) errors.push("Geçersiz berber");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.push("Geçersiz tarih");
  else if (date < todayInIstanbul()) errors.push("Geçmiş tarih seçilemez");
  if (!TIME_SLOTS.includes(time)) errors.push("Geçersiz saat");
  if (name.length < 2 || name.length > 80) errors.push("Geçerli ad soyad gerekli");
  if (!/^[0-9\s\-+()]{10,16}$/.test(phone)) errors.push("Geçersiz telefon");
  if (note.length > 400) errors.push("Not en fazla 400 karakter olabilir");

  if (errors.length) {
    return NextResponse.json({ error: errors.join(", ") }, { status: 400 });
  }

  let result;
  try {
    result = await createReservation({
      serviceId,
      barberId,
      date,
      time,
      name,
      phone,
      note,
    });
  } catch (error) {
    console.error("Randevu kaydı oluşturulamadı", error);
    return NextResponse.json(
      { error: "Randevu kaydedilemedi. Lütfen tekrar deneyin." },
      { status: 500 },
    );
  }

  if (!result.ok) {
    return NextResponse.json(
      { error: "Bu saat az önce doldu. Lütfen başka bir saat seçin." },
      { status: 409 },
    );
  }

  return NextResponse.json(
    { reservation: result.reservation },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
