import { after, NextResponse } from "next/server";
import { isAuthed } from "@/lib/server/auth";
import { dispatchNewReservationNotifications } from "@/lib/server/bookingNotification";
import { BookingLockError } from "@/lib/server/db";
import { clientAddress, consumeRateLimit } from "@/lib/server/rateLimit";
import { readJsonBodyLimited, rejectCrossSiteMutation } from "@/lib/server/requestSecurity";
import { createReservation, listReservations, type CreateResult } from "@/lib/server/reservationsDb";
import { currentIstanbulDateTime, isDateString, isTimeString } from "@/lib/server/schedule";
import { verifyTurnstile } from "@/lib/server/turnstile";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStore = { "Cache-Control": "no-store" };
const failures: Record<Extract<CreateResult, { ok: false }>["reason"], { message: string; status: number }> = {
  closed: { status: 409, message: "Bu saat artık randevuya uygun değil. Lütfen başka bir saat seçin." },
  conflict: { status: 409, message: "Seçtiğiniz saat bu hizmet süresi için doldu. Lütfen başka bir saat seçin." },
  invalid_service: { status: 400, message: "Bu hizmet artık online randevuya açık değil." },
  invalid_barber: { status: 400, message: "Seçtiğiniz personel bu hizmet için artık randevu almıyor." },
  contact_limit: { status: 429, message: "Bu telefon veya e-posta adresi için aktif randevu limitine ulaşıldı. Mevcut randevularınız için Studio Zenit ile iletişime geçin." },
};

function textField(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function validEmail(value: string) {
  return value.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return value.length <= 24 && digits.length >= 10 && digits.length <= 15 && /^[0-9\s\-+()]+$/.test(value);
}

function hasUnsafeControls(value: string) {
  return Array.from(value).some((character) => {
    const code = character.charCodeAt(0);
    return (code < 32 && code !== 9 && code !== 10 && code !== 13) || code === 127;
  });
}

export async function GET(request: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: "Yetkisiz" }, { status: 401, headers: noStore });
  const allHistory = new URL(request.url).searchParams.get("history") === "all";
  try {
    return NextResponse.json(await listReservations({ allHistory }), { headers: noStore });
  } catch (error) {
    console.error("Randevu listesi yüklenemedi", error);
    return NextResponse.json({ error: "Randevu listesi yüklenemedi. Lütfen tekrar deneyin." }, { status: 500, headers: noStore });
  }
}

export async function POST(request: Request) {
  const originError = rejectCrossSiteMutation(request);
  if (originError) return originError;

  const address = clientAddress(request);
  const perClient = consumeRateLimit("reservation:" + address, address === "unknown" ? 6 : 12, 10 * 60 * 1000);
  const global = consumeRateLimit("reservation:global", 240, 10 * 60 * 1000);
  const rate = perClient.allowed ? global : perClient;
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Kısa sürede çok fazla randevu isteği gönderildi. Lütfen biraz sonra tekrar deneyin." },
      { status: 429, headers: { ...noStore, "Retry-After": String(rate.retryAfter) } },
    );
  }

  const parsed = await readJsonBodyLimited<Record<string, unknown>>(request);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status, headers: noStore });
  const body = parsed.data;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Geçersiz randevu bilgileri." }, { status: 400, headers: noStore });
  }

  const serviceId = textField(body.serviceId);
  const barberId = textField(body.barberId);
  const date = textField(body.date);
  const time = textField(body.time);
  const name = textField(body.name);
  const phone = textField(body.phone);
  const email = textField(body.email).toLowerCase();
  const note = textField(body.note);
  const errors: string[] = [];

  if (!serviceId || serviceId.length > 64) errors.push("Hizmet seçimi gerekli");
  if (!barberId || barberId.length > 64) errors.push("Personel seçimi gerekli");
  if (!isDateString(date)) errors.push("Geçersiz tarih");
  else if (date < currentIstanbulDateTime().date) errors.push("Geçmiş tarih seçilemez");
  if (!isTimeString(time)) errors.push("Geçersiz saat");
  if (name.length < 2 || name.length > 80 || hasUnsafeControls(name) || /[\r\n]/.test(name)) errors.push("Geçerli ad soyad gerekli");
  if (!validPhone(phone)) errors.push("Geçersiz telefon");
  if (!validEmail(email) || hasUnsafeControls(email)) errors.push("Geçerli e-posta adresi gerekli");
  if (note.length > 400 || hasUnsafeControls(note)) errors.push("Geçerli bir not girin. Not en fazla 400 karakter olabilir");
  if (errors.length) return NextResponse.json({ error: errors.join(". ") }, { status: 400, headers: noStore });

  try {
    if (!(await verifyTurnstile(textField(body.turnstileToken), address))) {
      return NextResponse.json(
        { error: "Güvenlik doğrulaması tamamlanamadı. Lütfen doğrulamayı yenileyip tekrar deneyin." },
        { status: 403, headers: noStore },
      );
    }
    const result = await createReservation({ serviceId, barberId, date, time, name, phone, email, note });
    if (!result.ok) {
      const { message, status } = failures[result.reason];
      return NextResponse.json({ error: message }, { status, headers: noStore });
    }

    after(() => dispatchNewReservationNotifications(result));
    return NextResponse.json({
      reservation: { ...result.reservation, serviceName: result.serviceName, barberName: result.barberName },
      trackingPath: "/randevum/" + result.trackingToken,
    }, { status: 201, headers: noStore });
  } catch (error) {
    if (error instanceof BookingLockError) {
      return NextResponse.json({ error: error.message }, { status: 503, headers: noStore });
    }
    console.error("Randevu kaydı oluşturulamadı", error);
    return NextResponse.json({ error: "Randevu kaydedilemedi. Lütfen tekrar deneyin." }, { status: 500, headers: noStore });
  }
}
