import type { DayKey, ScheduleClosure, Service, SiteSettings, TimeSlot, WorkingDay } from "@/types";

export const DAY_LABELS: Record<DayKey, string> = {
  monday: "Pazartesi",
  tuesday: "Salı",
  wednesday: "Çarşamba",
  thursday: "Perşembe",
  friday: "Cuma",
  saturday: "Cumartesi",
  sunday: "Pazar",
};

const DAY_BY_INDEX: DayKey[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export interface SchedulableReservation {
  id: string;
  barberId: string;
  date: string;
  time: string;
  endTime: string;
  durationMinutes: number;
  status: "pending" | "confirmed" | "cancelled";
  name?: string;
}

export function isDateString(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

export function isTimeString(value: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [hour, minute] = value.split(":").map(Number);
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}

export function timeToMinutes(value: string): number {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

export function minutesToTime(value: number): string {
  const safe = Math.max(0, Math.min(value, 24 * 60));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

export function addMinutes(time: string, minutes: number): string {
  return minutesToTime(timeToMinutes(time) + minutes);
}

export function intervalsOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return timeToMinutes(startA) < timeToMinutes(endB) && timeToMinutes(startB) < timeToMinutes(endA);
}

export function isOnlineBookable(service: Service): boolean {
  return service.active && !service.archived && service.bookable && !service.whatsappOnly && service.status === "active";
}

export function currentIstanbulDateTime(now = new Date()): { date: string; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes: Number(values.hour) * 60 + Number(values.minute),
  };
}

export function addDaysToDate(date: string, days: number): string {
  const parsed = new Date(`${date}T12:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, "0")}-${String(parsed.getUTCDate()).padStart(2, "0")}`;
}

export function maxBookableDate(settings: SiteSettings, now = new Date()): string {
  return addDaysToDate(currentIstanbulDateTime(now).date, settings.bookingPolicy.maxAdvanceDays);
}

export function bookingWindowAllows(settings: SiteSettings, date: string, time: string, now = new Date()): boolean {
  const current = currentIstanbulDateTime(now);
  if (date < current.date || date > maxBookableDate(settings, now)) return false;
  const target = Date.parse(`${date}T${time}:00+03:00`);
  if (!Number.isFinite(target)) return false;
  return target - now.getTime() >= settings.bookingPolicy.minLeadMinutes * 60_000;
}

export function dayKeyForDate(date: string): DayKey {
  return DAY_BY_INDEX[new Date(`${date}T12:00:00Z`).getUTCDay()];
}

export function generateSlots(open: string, close: string, interval: number): string[] {
  const start = timeToMinutes(open);
  const end = timeToMinutes(close);
  const slots: string[] = [];
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || interval < 5) return slots;
  for (let value = start; value < end; value += interval) slots.push(minutesToTime(value));
  return slots;
}

function intersectWorkingDays(business: WorkingDay, staff: WorkingDay): WorkingDay {
  if (!business.enabled || !staff.enabled) return { enabled: false, open: business.open, close: business.close };
  const openMinutes = Math.max(timeToMinutes(business.open), timeToMinutes(staff.open));
  const closeMinutes = Math.min(timeToMinutes(business.close), timeToMinutes(staff.close));
  return closeMinutes > openMinutes
    ? { enabled: true, open: minutesToTime(openMinutes), close: minutesToTime(closeMinutes) }
    : { enabled: false, open: business.open, close: business.close };
}

export function getEffectiveWorkingDay(settings: SiteSettings, barberId: string, date: string): WorkingDay {
  const key = dayKeyForDate(date);
  const business = settings.workingHours[key];
  const barber = settings.barbers.find((item) => item.id === barberId && item.active && !item.archived);
  if (!barber || barber.scheduleMode === "business") return business;
  return intersectWorkingDays(business, barber.workingHours[key]);
}

export function closuresForDate(settings: SiteSettings, barberId: string, date: string): ScheduleClosure[] {
  return settings.closures.filter((closure) => closure.date === date && (closure.scope === "business" || closure.barberId === barberId));
}

function closureIntervals(closure: ScheduleClosure, slotInterval: number): Array<[string, string]> {
  if (closure.type === "range") return [[closure.start, closure.end]];
  if (closure.type === "slots") return closure.slots.map((slot) => [slot, addMinutes(slot, slotInterval)]);
  return [["00:00", "24:00"]];
}

export function closureOverlapsInterval(closure: ScheduleClosure, start: string, end: string, slotInterval: number): boolean {
  return closureIntervals(closure, slotInterval).some(([closedStart, closedEnd]) => intervalsOverlap(start, end, closedStart, closedEnd));
}

export function getBusinessDaySlots(settings: SiteSettings, date: string): string[] {
  const workingDay = settings.workingHours[dayKeyForDate(date)];
  if (!workingDay.enabled) return [];
  return generateSlots(workingDay.open, workingDay.close, settings.slotIntervalMinutes);
}

export function getDaySlots(settings: SiteSettings, date: string, barberId: string): string[] {
  const workingDay = getEffectiveWorkingDay(settings, barberId, date);
  if (!workingDay.enabled) return [];
  return generateSlots(workingDay.open, workingDay.close, settings.slotIntervalMinutes);
}

export function getPublicMessage(settings: SiteSettings, barberId: string, date: string): string | null {
  const message = closuresForDate(settings, barberId, date).find((closure) => closure.showPublicMessage && closure.publicMessage.trim())?.publicMessage;
  return message?.trim() || null;
}

export function buildAvailability(
  settings: SiteSettings,
  reservations: SchedulableReservation[],
  barberId: string,
  serviceId: string,
  date: string,
  now = new Date(),
  existingSlot?: { time: string; endTime: string },
): { slots: TimeSlot[]; dayClosed: boolean; publicMessage: string | null; durationMinutes: number } {
  const service = settings.services.find((item) => item.id === serviceId && isOnlineBookable(item));
  const barber = settings.barbers.find((item) => item.id === barberId && item.active && !item.archived);
  const durationMinutes = Math.max(5, service?.durationMinutes || settings.slotIntervalMinutes);
  if (!service || !barber || !barber.serviceIds.includes(serviceId)) return { slots: [], dayClosed: true, publicMessage: null, durationMinutes };

  const workingDay = getEffectiveWorkingDay(settings, barberId, date);
  const daySlots = getDaySlots(settings, date, barberId);
  const dayClosures = closuresForDate(settings, barberId, date);
  const dayClosed = !workingDay.enabled || dayClosures.some((closure) => closure.type === "day");
  const activeReservations = reservations.filter((reservation) => reservation.barberId === barberId && reservation.date === date && reservation.status !== "cancelled");

  const slots = daySlots.map<TimeSlot>((time) => {
    const end = existingSlot?.time === time ? existingSlot.endTime : addMinutes(time, durationMinutes);
    if (!bookingWindowAllows(settings, date, time, now)) return { time, status: "closed" };
    if (!isTimeString(end) || end <= time || end > workingDay.close) return { time, status: "closed" };
    if (activeReservations.some((reservation) => intervalsOverlap(time, end, reservation.time, reservation.endTime))) return { time, status: "booked" };
    if (dayClosed || dayClosures.some((closure) => closureOverlapsInterval(closure, time, end, settings.slotIntervalMinutes))) return { time, status: "closed" };
    return { time, status: "available" };
  });

  return { slots, dayClosed, publicMessage: getPublicMessage(settings, barberId, date), durationMinutes };
}

export function getClosureConflicts(
  reservations: SchedulableReservation[],
  closure: Omit<ScheduleClosure, "id" | "createdAt">,
  slotIntervalMinutes: number,
): SchedulableReservation[] {
  return reservations.filter((reservation) => {
    if (reservation.date !== closure.date || reservation.status === "cancelled") return false;
    if (closure.scope === "barber" && reservation.barberId !== closure.barberId) return false;
    return closureOverlapsInterval({ ...closure, id: "", createdAt: "" }, reservation.time, reservation.endTime, slotIntervalMinutes);
  });
}
