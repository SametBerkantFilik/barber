import { NextResponse } from "next/server";
import { adminPasswordIsStrong, isAuthed } from "@/lib/server/auth";
import { BookingLockError, withBookingConfigLock } from "@/lib/server/db";
import { smtpConfigured } from "@/lib/server/email";
import { SITE_URL } from "@/lib/site";
import { listUpcomingReservations } from "@/lib/server/reservationsDb";
import { getEffectiveWorkingDay, isTimeString, timeToMinutes } from "@/lib/server/schedule";
import { readSettings, saveBarbers, saveBookingPolicy, saveContact, saveNotifications, saveServices, saveWorkingHours } from "@/lib/server/settingsDb";
import { rejectCrossSiteMutation } from "@/lib/server/requestSecurity";
import type { Barber, BookingPolicy, DayKey, NotificationSettings, Service, SiteContact, SiteSettings, WorkingHours } from "@/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DAY_KEYS: DayKey[] = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

function cleanText(value: unknown, max = 500) {
  return String(value ?? "").trim().slice(0, max);
}

function cleanHttpUrl(value: unknown, max = 700) {
  const raw = cleanText(value, max);
  if (!raw) return "";
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:" ? raw : "";
  } catch {
    return "";
  }
}

function cleanLocalImagePath(value: unknown) {
  const raw = cleanText(value, 200);
  if (!raw) return "";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("..")) return "";
  return /^\/[A-Za-z0-9._/-]+$/.test(raw) ? raw : "";
}

function validEmail(value: string) {
  return !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function sanitizeHours(value: unknown): WorkingHours | null {
  const raw = value as Partial<WorkingHours> | null;
  if (!raw) return null;
  const result = {} as WorkingHours;
  for (const key of DAY_KEYS) {
    const day = raw[key];
    if (!day || !isTimeString(day.open) || !isTimeString(day.close) || timeToMinutes(day.close) <= timeToMinutes(day.open)) return null;
    result[key] = { enabled: Boolean(day.enabled), open: day.open, close: day.close };
  }
  return result;
}

function sanitizeServices(value: unknown): Service[] | null {
  if (!Array.isArray(value) || value.length > 80) return null;
  const ids = new Set<string>();
  const output: Service[] = [];
  for (const raw of value) {
    const row = raw as Partial<Service>;
    const id = cleanText(row.id, 64);
    const name = cleanText(row.name, 100);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || ids.has(id) || !name) return null;
    ids.add(id);
    const price = row.price === null || row.price === undefined ? null : Number(row.price);
    if (price !== null && (!Number.isFinite(price) || price < 0 || price > 1_000_000)) return null;
    const duration = Number(row.durationMinutes);
    if (!Number.isInteger(duration) || duration < 5 || duration > 480) return null;
    const status = row.status === "coming_soon" ? "coming_soon" : "active";
    const archived = Boolean(row.archived);
    output.push({
      id,
      name,
      description: cleanText(row.description, 1200),
      price,
      priceLabel: cleanText(row.priceLabel, 120) || undefined,
      active: archived ? false : Boolean(row.active),
      bookable: archived || status === "coming_soon" ? false : Boolean(row.bookable),
      status,
      featured: Boolean(row.featured),
      sortOrder: Number.isFinite(Number(row.sortOrder)) ? Number(row.sortOrder) : output.length * 10,
      icon: cleanText(row.icon, 40) || "scissors",
      packageItems: Array.isArray(row.packageItems) ? row.packageItems.map((item) => cleanText(item, 100)).filter(Boolean).slice(0, 16) : undefined,
      whatsappOnly: Boolean(row.whatsappOnly),
      archived,
      durationMinutes: duration,
    });
  }
  return output;
}

function sanitizeBarbers(value: unknown, serviceIds: Set<string>): Barber[] | null {
  if (!Array.isArray(value) || value.length > 30) return null;
  const ids = new Set<string>();
  const output: Barber[] = [];
  for (const raw of value) {
    const row = raw as Partial<Barber>;
    const id = cleanText(row.id, 64);
    const name = cleanText(row.name, 100);
    const bookingName = cleanText(row.bookingName, 120);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || ids.has(id) || !name || !bookingName) return null;
    ids.add(id);
    const hours = sanitizeHours(row.workingHours);
    if (!hours) return null;
    const assigned = Array.isArray(row.serviceIds)
      ? [...new Set(row.serviceIds.map(String).filter((serviceId) => serviceIds.has(serviceId)))]
      : [];
    output.push({
      id,
      name,
      bookingName,
      title: cleanText(row.title, 80),
      image: cleanLocalImagePath(row.image),
      imageAlt: cleanText(row.imageAlt, 180),
      accent: cleanText(row.accent, 24) || "#c6a464",
      active: Boolean(row.active),
      archived: Boolean(row.archived),
      about: {
        experience: cleanText(row.about?.experience, 300),
        specialties: cleanText(row.about?.specialties, 500),
        services: cleanText(row.about?.services, 500),
        style: cleanText(row.about?.style, 500),
        bio: cleanText(row.about?.bio, 1200),
      },
      serviceIds: assigned,
      scheduleMode: row.scheduleMode === "custom" ? "custom" : "business",
      workingHours: hours,
    });
  }
  return output;
}

function sanitizeContact(value: unknown): SiteContact {
  const row = (value ?? {}) as Partial<SiteContact>;
  const email = cleanText(row.email, 160);
  return {
    phone: cleanText(row.phone, 40),
    whatsapp: cleanText(row.whatsapp, 40),
    email: validEmail(email) ? email : "",
    address: cleanText(row.address, 500),
    mapsUrl: cleanHttpUrl(row.mapsUrl, 700),
    instagram: cleanHttpUrl(row.instagram, 300),
    showWorkingHours: Boolean(row.showWorkingHours),
  };
}


function sanitizeBookingPolicy(value: unknown): BookingPolicy | null {
  const row = (value ?? {}) as Partial<BookingPolicy>;
  const minLeadMinutes = Number(row.minLeadMinutes);
  const maxAdvanceDays = Number(row.maxAdvanceDays);
  const maxActiveReservationsPerContact = Number(row.maxActiveReservationsPerContact);
  if (!Number.isInteger(minLeadMinutes) || minLeadMinutes < 0 || minLeadMinutes > 1440) return null;
  if (!Number.isInteger(maxAdvanceDays) || maxAdvanceDays < 1 || maxAdvanceDays > 365) return null;
  if (!Number.isInteger(maxActiveReservationsPerContact) || maxActiveReservationsPerContact < 1 || maxActiveReservationsPerContact > 20) return null;
  return { minLeadMinutes, maxAdvanceDays, maxActiveReservationsPerContact };
}

function sanitizeNotifications(value: unknown): NotificationSettings | null {
  const row = (value ?? {}) as Partial<NotificationSettings>;
  const recipientEmail = cleanText(row.recipientEmail, 160);
  if (!validEmail(recipientEmail)) return null;
  return { emailEnabled: Boolean(row.emailEnabled), recipientEmail, customerEmailEnabled: Boolean(row.customerEmailEnabled) };
}

function response(settings: Awaited<ReturnType<typeof readSettings>>) {
  return NextResponse.json(
    { settings, capabilities: { emailTransportConfigured: smtpConfigured(), siteUrlConfigured: Boolean(SITE_URL), adminPasswordStrong: adminPasswordIsStrong() } },
    { headers: { "Cache-Control": "no-store" } },
  );
}

function appointmentFitsSchedule(settings: SiteSettings, barberId: string, date: string, start: string, end: string) {
  const day = getEffectiveWorkingDay(settings, barberId, date);
  return day.enabled && timeToMinutes(start) >= timeToMinutes(day.open) && timeToMinutes(end) <= timeToMinutes(day.close);
}

function conflictResponse(message: string, reservations: Awaited<ReturnType<typeof listUpcomingReservations>>) {
  return NextResponse.json(
    {
      error: message,
      conflicts: reservations.slice(0, 12).map((item) => ({
        id: item.id,
        date: item.date,
        time: item.time,
        endTime: item.endTime,
        name: item.name,
        barberId: item.barberId,
        serviceId: item.serviceId,
      })),
    },
    { status: 409, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET() {
  if (!(await isAuthed())) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  return response(await readSettings());
}

export async function PUT(request: Request) {
  const originError = rejectCrossSiteMutation(request);
  if (originError) return originError;
  if (!(await isAuthed())) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const section = String(body.section || "");

  try {
    if (section === "services") {
      const value = sanitizeServices(body.value);
      if (!value) throw new Error("Hizmet verileri geçersiz");
      return await withBookingConfigLock(async (connection) => {
        const current = await readSettings(connection);
        const future = await listUpcomingReservations(connection);
        const newlyArchived = new Set(value.filter((item) => item.archived && !current.services.find((old) => old.id === item.id)?.archived).map((item) => item.id));
        const conflicts = future.filter((item) => newlyArchived.has(item.serviceId));
        if (conflicts.length) return conflictResponse("Bu hizmetin ileri tarihli aktif randevuları var. Önce bu randevuları yönetin; hizmet kaldırılmadı.", conflicts);
        return response(await saveServices(connection, value));
      });
    }

    if (section === "barbers") {
      return await withBookingConfigLock(async (connection) => {
        const current = await readSettings(connection);
        const value = sanitizeBarbers(body.value, new Set(current.services.map((item) => item.id)));
        if (!value?.length) throw new Error("Ekip verileri geçersiz");
        const future = await listUpcomingReservations(connection);
        const hypothetical: SiteSettings = { ...current, barbers: value };
        const staffById = new Map(value.map((item) => [item.id, item]));

        const availabilityConflicts = future.filter((item) => {
          const barber = staffById.get(item.barberId);
          return !barber || barber.archived || !barber.active;
        });
        if (availabilityConflicts.length) {
          return conflictResponse("Bu değişiklik ileri tarihli aktif randevusu olan bir personeli pasif/kaldırılmış hale getiriyor. Önce ilgili randevuları yönetin.", availabilityConflicts);
        }

        const serviceConflicts = future.filter((item) => {
          const barber = staffById.get(item.barberId);
          return Boolean(barber && !barber.serviceIds.includes(item.serviceId));
        });
        if (serviceConflicts.length) {
          return conflictResponse("Bu personelden kaldırmak istediğiniz hizmete ait ileri tarihli aktif randevu bulunuyor. Önce ilgili randevuları yönetin.", serviceConflicts);
        }

        const scheduleConflicts = future.filter((item) => !appointmentFitsSchedule(hypothetical, item.barberId, item.date, item.time, item.endTime));
        if (scheduleConflicts.length) return conflictResponse("Yeni personel çalışma planı mevcut randevulardan bazılarını çalışma saatlerinin dışında bırakıyor. Önce bu randevuları yönetin.", scheduleConflicts);
        return response(await saveBarbers(connection, value));
      });
    }

    if (section === "contact") {
      const value = sanitizeContact(body.value);
      return await withBookingConfigLock(async (connection) => response(await saveContact(connection, value)));
    }

    if (section === "notifications") {
      const value = sanitizeNotifications(body.value);
      if (!value) throw new Error("Bildirim e-posta adresi geçersiz");
      if (value.emailEnabled && !value.recipientEmail) throw new Error("E-posta bildirimleri için alıcı adresi gerekli");
      return await withBookingConfigLock(async (connection) => response(await saveNotifications(connection, value)));
    }

    if (section === "bookingPolicy") {
      const value = sanitizeBookingPolicy(body.value);
      if (!value) throw new Error("Randevu kuralları geçersiz");
      return await withBookingConfigLock(async (connection) => response(await saveBookingPolicy(connection, value)));
    }

    if (section === "workingHours") {
      const value = sanitizeHours(body.value);
      if (!value) throw new Error("Çalışma saatleri geçersiz");
      return await withBookingConfigLock(async (connection) => {
        const current = await readSettings(connection);
        const hypothetical: SiteSettings = { ...current, workingHours: value };
        const future = await listUpcomingReservations(connection);
        const conflicts = future.filter((item) => !appointmentFitsSchedule(hypothetical, item.barberId, item.date, item.time, item.endTime));
        if (conflicts.length) return conflictResponse("Yeni salon çalışma saatleri mevcut randevulardan bazılarını çalışma planının dışında bırakıyor. Önce bu randevuları yönetin.", conflicts);
        return response(await saveWorkingHours(connection, value));
      });
    }

    throw new Error("Bilinmeyen ayar bölümü");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const validationMessages = new Set([
      "Hizmet verileri geçersiz",
      "Ekip verileri geçersiz",
      "Bildirim e-posta adresi geçersiz",
      "E-posta bildirimleri için alıcı adresi gerekli",
      "Çalışma saatleri geçersiz",
      "Randevu kuralları geçersiz",
      "Bilinmeyen ayar bölümü",
    ]);
    if (error instanceof BookingLockError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (validationMessages.has(message)) return NextResponse.json({ error: message }, { status: 400 });
    console.error("Admin ayarı kaydedilemedi", error);
    return NextResponse.json({ error: "Ayarlar kaydedilemedi. Lütfen tekrar deneyin." }, { status: 500 });
  }
}
