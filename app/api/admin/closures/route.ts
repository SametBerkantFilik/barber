import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isAuthed } from "@/lib/server/auth";
import { BookingLockError, getPool, withDateLock } from "@/lib/server/db";
import { listReservationsForDate } from "@/lib/server/reservationsDb";
import { readSettings } from "@/lib/server/settingsDb";
import { currentIstanbulDateTime, getBusinessDaySlots, getClosureConflicts, getDaySlots, isDateString, isTimeString, timeToMinutes } from "@/lib/server/schedule";
import type { ClosureScope, ScheduleClosure } from "@/types";
import { readJsonBodyLimited, rejectCrossSiteMutation } from "@/lib/server/requestSecurity";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function cleanText(value: unknown, max: number) { return String(value ?? "").trim().slice(0, max); }

export async function POST(request: Request) {
  const originError = rejectCrossSiteMutation(request);
  if (originError) return originError;
  if (!(await isAuthed())) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  const parsed = await readJsonBodyLimited<Record<string, unknown>>(request);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = parsed.data;
  if (!body || (body.scope !== undefined && body.scope !== "barber" && body.scope !== "business")) {
    return NextResponse.json({ error: "Geçerli bir kapatma kapsamı seçin." }, { status: 400 });
  }
  const date = String(body.date || "");
  const type = String(body.type || "");
  const scope: ClosureScope = body.scope === "barber" ? "barber" : "business";
  const barberId = scope === "barber" ? String(body.barberId || "") : null;
  if (!isDateString(date) || date < currentIstanbulDateTime().date || !["day", "slots", "range"].includes(type)) {
    return NextResponse.json({ error: "Geçerli bir tarih ve kapatma tipi seçin." }, { status: 400 });
  }

  const rawSlots: unknown[] = Array.isArray(body.slots) ? body.slots : [];
  const requestedSlots = [...new Set(rawSlots.map(String))];
  const start = String(body.start || "");
  const end = String(body.end || "");
  if (type === "range" && (!isTimeString(start) || !isTimeString(end) || timeToMinutes(end) <= timeToMinutes(start))) return NextResponse.json({ error: "Geçerli bir saat aralığı seçin" }, { status: 400 });

  try {
    const outcome = await withDateLock(date, async (connection) => {
      const settings = await readSettings(connection);
      if (scope === "barber" && !settings.barbers.some((item) => item.id === barberId && item.active && !item.archived)) {
        return { ok: false as const, invalid: "barber" as const, conflicts: [] };
      }
      const baseSlots = scope === "barber" && barberId ? getDaySlots(settings, date, barberId) : getBusinessDaySlots(settings, date);
      const validSlots = new Set(baseSlots);
      if (type === "slots" && (!requestedSlots.length || !requestedSlots.every((slot) => validSlots.has(slot)))) {
        return { ok: false as const, invalid: "slots" as const, conflicts: [] };
      }
      const base = {
        date,
        scope,
        barberId,
        type: type as ScheduleClosure["type"],
        slots: type === "slots" ? requestedSlots : [],
        start: type === "range" ? start : "",
        end: type === "range" ? end : "",
        internalNote: cleanText(body.internalNote, 500),
        publicMessage: cleanText(body.publicMessage, 500),
        showPublicMessage: Boolean(body.showPublicMessage && cleanText(body.publicMessage, 500)),
      };
      const reservations = await listReservationsForDate(date, connection);
      const conflicts = getClosureConflicts(reservations, base, settings.slotIntervalMinutes);
      if (conflicts.length) return { ok: false as const, conflicts };
      const closure: ScheduleClosure = { ...base, id: `cls_${randomUUID()}`, createdAt: new Date().toISOString() };
      await connection.execute(
        "INSERT INTO schedule_closures (id,closure_date,scope_type,staff_id,closure_type,start_time,end_time,internal_note,public_message,show_public_message,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(3))",
        [closure.id, closure.date, closure.scope, closure.barberId, closure.type, closure.start || null, closure.end || null, closure.internalNote, closure.publicMessage, closure.showPublicMessage],
      );
      for (const slot of closure.slots) await connection.execute("INSERT INTO schedule_closure_slots (closure_id,slot_time) VALUES (?,?)", [closure.id, slot]);
      return { ok: true as const, closure, settings: { ...settings, closures: [...settings.closures, closure] } };
    });
    if (!outcome.ok) {
      if ("invalid" in outcome) {
        const message = outcome.invalid === "barber" ? "Geçerli personel seçin" : "Seçilen saatler artık çalışma planında müsait değil";
        return NextResponse.json({ error: message }, { status: 400 });
      }
      return NextResponse.json({
        error: "Seçilen zaman diliminde aktif randevu var. Kapatmadan önce ilgili randevuları yönetin.",
        conflicts: outcome.conflicts.map((item) => ({ id: item.id, date: item.date, time: item.time, endTime: item.endTime, name: item.name, barberId: item.barberId })),
      }, { status: 409 });
    }
    return NextResponse.json({ closure: outcome.closure, settings: outcome.settings }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof BookingLockError) return NextResponse.json({ error: error.message }, { status: 503 });
    console.error("Takvim kapatma kaydı oluşturulamadı", error);
    return NextResponse.json({ error: "Kapatma kaydedilemedi. Lütfen tekrar deneyin." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const originError = rejectCrossSiteMutation(request);
  if (originError) return originError;
  if (!(await isAuthed())) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^cls_[a-zA-Z0-9_-]+$/.test(id)) return NextResponse.json({ error: "Geçersiz kayıt" }, { status: 400 });
  try {
    const [rows] = await getPool().query<Array<import("mysql2/promise").RowDataPacket & { closure_date: string }>>("SELECT DATE_FORMAT(closure_date,'%Y-%m-%d') AS closure_date FROM schedule_closures WHERE id=? LIMIT 1", [id]);
    const date = rows[0]?.closure_date;
    if (!date) return NextResponse.json({ error: "Kapatma kaydı bulunamadı." }, { status: 404 });
    const settings = await withDateLock(date, async (connection) => {
      const [result] = await connection.execute<import("mysql2/promise").ResultSetHeader>("DELETE FROM schedule_closures WHERE id=?", [id]);
      return result.affectedRows > 0 ? readSettings(connection) : null;
    });
    if (!settings) return NextResponse.json({ error: "Kapatma kaydı bulunamadı." }, { status: 404 });
    return NextResponse.json({ settings }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof BookingLockError) return NextResponse.json({ error: error.message }, { status: 503 });
    console.error("Takvim kapatma kaydı kaldırılamadı", error);
    return NextResponse.json({ error: "Kapatma kaldırılamadı. Lütfen tekrar deneyin." }, { status: 500 });
  }
}
