import "server-only";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import type { Reservation, ReservationStatus } from "@/types";
import { dbDateTimeToIso, getPool, isoToDbDateTime, withDateLock } from "@/lib/server/db";
import { readSettings } from "@/lib/server/settingsDb";
import { addDaysToDate, addMinutes, buildAvailability, currentIstanbulDateTime, isOnlineBookable, minutesToTime } from "@/lib/server/schedule";

export interface PublicReservationStatus {
  status: ReservationStatus;
  serviceName: string;
  barberName: string;
  date: string;
  time: string;
  endTime: string;
  durationMinutes: number;
  customerName: string;
  emailMasked: string;
  createdAt: string;
}

interface ReservationRow extends RowDataPacket {
  id:string; service_id:string; staff_id:string; appointment_date:string; start_time:string; end_time:string; duration_minutes:number; customer_name:string; phone:string; customer_email:string; note:string; status:ReservationStatus; created_at:string; admin_seen_at:string|null; notification_email_sent_at:string|null; notification_email_error:string|null; customer_request_email_sent_at:string|null; customer_request_email_error:string|null; customer_status_email_sent_at:string|null; customer_status_email_error:string|null;
}
interface PublicReservationRow extends RowDataPacket {
  status:ReservationStatus; service_name:string; staff_name:string; appointment_date:string; start_time:string; end_time:string; duration_minutes:number; customer_name:string; customer_email:string; created_at:string;
}
interface CountRow extends RowDataPacket { count:number; }

const SELECT_RESERVATION = `id,service_id,staff_id,DATE_FORMAT(appointment_date,'%Y-%m-%d') AS appointment_date,TIME_FORMAT(start_time,'%H:%i') AS start_time,TIME_FORMAT(end_time,'%H:%i') AS end_time,duration_minutes,customer_name,phone,customer_email,note,status,DATE_FORMAT(created_at,'%Y-%m-%d %H:%i:%s.%f') AS created_at,DATE_FORMAT(admin_seen_at,'%Y-%m-%d %H:%i:%s.%f') AS admin_seen_at,DATE_FORMAT(notification_email_sent_at,'%Y-%m-%d %H:%i:%s.%f') AS notification_email_sent_at,notification_email_error,DATE_FORMAT(customer_request_email_sent_at,'%Y-%m-%d %H:%i:%s.%f') AS customer_request_email_sent_at,customer_request_email_error,DATE_FORMAT(customer_status_email_sent_at,'%Y-%m-%d %H:%i:%s.%f') AS customer_status_email_sent_at,customer_status_email_error`;

function time5(value: string) { return String(value).slice(0, 5); }
function trackingHash(token: string) { return createHash("sha256").update(token).digest("hex"); }
export function isReservationId(value: unknown): value is string {
  return typeof value === "string" && /^res_[a-zA-Z0-9_-]{1,76}$/.test(value);
}
function normalizeBookingPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("5")) return `90${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `90${digits.slice(1)}`;
  return digits;
}
function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "";
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${"*".repeat(Math.max(2, local.length - visible.length))}@${domain}`;
}
function rowToReservation(row: ReservationRow): Reservation {
  return {
    id: row.id, serviceId: row.service_id, barberId: row.staff_id, date: row.appointment_date, time: time5(row.start_time), endTime: time5(row.end_time), durationMinutes: Number(row.duration_minutes),
    name: row.customer_name, phone: row.phone, email: row.customer_email || "", note: row.note, status: row.status, createdAt: dbDateTimeToIso(row.created_at) || new Date().toISOString(), adminSeenAt: dbDateTimeToIso(row.admin_seen_at),
    notificationEmailSentAt: dbDateTimeToIso(row.notification_email_sent_at), notificationEmailError: row.notification_email_error,
    customerRequestEmailSentAt: dbDateTimeToIso(row.customer_request_email_sent_at), customerRequestEmailError: row.customer_request_email_error,
    customerStatusEmailSentAt: dbDateTimeToIso(row.customer_status_email_sent_at), customerStatusEmailError: row.customer_status_email_error,
  };
}

async function reservationsForDate(connection: Pick<PoolConnection,"query">, date: string, barberId?: string, forUpdate = false): Promise<Reservation[]> {
  const params: string[] = [date];
  let sql = `SELECT ${SELECT_RESERVATION} FROM reservations WHERE appointment_date=?`;
  if (barberId) { sql += " AND staff_id=?"; params.push(barberId); }
  if (forUpdate) sql += " FOR UPDATE";
  const [rows] = await connection.query<ReservationRow[]>(sql, params);
  return rows.map(rowToReservation);
}

export async function listReservations(options: { allHistory?: boolean } = {}): Promise<{ reservations: Reservation[]; unseenCount: number; historyLimited: boolean }> {
  const pool = getPool();
  const today = currentIstanbulDateTime().date;
  const cutoff = addDaysToDate(today, -365);
  const where = options.allHistory ? "" : "WHERE appointment_date>=? OR admin_seen_at IS NULL";
  const [[rows], olderRows] = await Promise.all([
    pool.query<ReservationRow[]>(`SELECT ${SELECT_RESERVATION} FROM reservations ${where} ORDER BY appointment_date,start_time,created_at`, options.allHistory ? [] : [cutoff]),
    options.allHistory ? Promise.resolve(null) : pool.query<CountRow[]>("SELECT COUNT(*) AS count FROM reservations WHERE appointment_date<? AND admin_seen_at IS NOT NULL", [cutoff]),
  ]);
  const olderCount = olderRows ? Number(olderRows[0][0]?.count || 0) : 0;
  return {
    reservations: rows.map(rowToReservation),
    unseenCount: rows.filter((row) => !row.admin_seen_at).length,
    historyLimited: olderCount > 0,
  };
}

export async function listReservationsForDate(date: string, connection: Pick<PoolConnection, "query"> = getPool()): Promise<Reservation[]> {
  return reservationsForDate(connection, date);
}

export async function listUpcomingReservations(connection: PoolConnection): Promise<Reservation[]> {
  const [rows] = await connection.query<ReservationRow[]>(
    `SELECT ${SELECT_RESERVATION} FROM reservations WHERE appointment_date>=? AND status<>'cancelled'`,
    [currentIstanbulDateTime().date],
  );
  return rows.map(rowToReservation);
}

export async function getAvailability(barberId: string, serviceId: string, date: string) {
  const settings = await readSettings();
  const service = settings.services.find((item) => item.id === serviceId && isOnlineBookable(item));
  const barber = settings.barbers.find((item) => item.id === barberId && item.active && !item.archived);
  if (!service || !barber || !barber.serviceIds.includes(serviceId)) return null;
  const reservations = await listReservationsForDate(date);
  return buildAvailability(settings, reservations, barberId, serviceId, date);
}

export type CreateInput = Pick<Reservation, "serviceId" | "barberId" | "date" | "time" | "name" | "phone" | "email" | "note">;
export type CreateResult =
  | { ok: true; reservation: Reservation; trackingToken: string; serviceName: string; barberName: string }
  | { ok: false; reason: "conflict" | "closed" | "invalid_service" | "invalid_barber" | "contact_limit" };

export async function createReservation(input: CreateInput): Promise<CreateResult> {
  return withDateLock(input.date, async (connection) => {
    const settings = await readSettings(connection);
    const service = settings.services.find((item) => item.id === input.serviceId && isOnlineBookable(item));
    const barber = settings.barbers.find((item) => item.id === input.barberId && item.active && !item.archived);
    if (!service) return { ok:false, reason:"invalid_service" } as const;
    if (!barber || !barber.serviceIds.includes(service.id)) return { ok:false, reason:"invalid_barber" } as const;

    await connection.query("SELECT id FROM staff WHERE id=? AND active=1 AND archived=0 FOR UPDATE", [barber.id]);
    const now = new Date();
    const local = currentIstanbulDateTime(now);
    const normalizedPhone = normalizeBookingPhone(input.phone);
    const [contactRows] = await connection.query<CountRow[]>(
      `SELECT COUNT(*) AS count FROM reservations WHERE status<>'cancelled'
        AND (appointment_date>? OR (appointment_date=? AND end_time>?))
        AND (customer_email=? OR phone_normalized=?)`,
      [local.date, local.date, minutesToTime(local.minutes), input.email.toLowerCase(), normalizedPhone],
    );
    if (Number(contactRows[0]?.count || 0) >= settings.bookingPolicy.maxActiveReservationsPerContact) return { ok:false, reason:"contact_limit" } as const;

    const reservations = await reservationsForDate(connection, input.date, barber.id, true);
    const availability = buildAvailability(settings, reservations, barber.id, service.id, input.date, now);
    const slot = availability.slots.find((item) => item.time === input.time);
    if (!slot || slot.status === "closed") return { ok:false, reason:"closed" } as const;
    if (slot.status === "booked") return { ok:false, reason:"conflict" } as const;

    const trackingToken = randomBytes(32).toString("base64url");
    const reservation: Reservation = {
      ...input,
      id:`res_${randomUUID()}`,
      endTime: addMinutes(input.time, service.durationMinutes),
      durationMinutes: service.durationMinutes,
      createdAt: now.toISOString(),
      status: "confirmed",
      adminSeenAt:null,
      notificationEmailSentAt:null,
      notificationEmailError:null,
      customerRequestEmailSentAt:null,
      customerRequestEmailError:null,
      customerStatusEmailSentAt:null,
      customerStatusEmailError:null,
    };
    await connection.execute(
      "INSERT INTO reservations (id,service_id,staff_id,appointment_date,start_time,end_time,duration_minutes,customer_name,phone,phone_normalized,customer_email,tracking_token_hash,note,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      [reservation.id,reservation.serviceId,reservation.barberId,reservation.date,reservation.time,reservation.endTime,reservation.durationMinutes,reservation.name,reservation.phone,normalizedPhone,reservation.email,trackingHash(trackingToken),reservation.note,reservation.status,isoToDbDateTime(reservation.createdAt)],
    );
    return { ok: true, reservation, trackingToken, serviceName: service.name, barberName: barber.bookingName } as const;
  });
}

export async function getPublicReservationByToken(token: string): Promise<PublicReservationStatus | null> {
  if (!/^[A-Za-z0-9_-]{40,128}$/.test(token)) return null;
  const [rows] = await getPool().query<PublicReservationRow[]>(
    `SELECT r.status,s.name AS service_name,st.booking_name AS staff_name,DATE_FORMAT(r.appointment_date,'%Y-%m-%d') AS appointment_date,TIME_FORMAT(r.start_time,'%H:%i') AS start_time,TIME_FORMAT(r.end_time,'%H:%i') AS end_time,r.duration_minutes,r.customer_name,r.customer_email,DATE_FORMAT(r.created_at,'%Y-%m-%d %H:%i:%s.%f') AS created_at FROM reservations r INNER JOIN services s ON s.id=r.service_id INNER JOIN staff st ON st.id=r.staff_id WHERE r.tracking_token_hash=? LIMIT 1`,
    [trackingHash(token)],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    status: row.status,
    serviceName: row.service_name,
    barberName: row.staff_name,
    date: row.appointment_date,
    time: time5(row.start_time),
    endTime: time5(row.end_time),
    durationMinutes: Number(row.duration_minutes),
    customerName: row.customer_name,
    emailMasked: maskEmail(row.customer_email),
    createdAt: dbDateTimeToIso(row.created_at) || new Date().toISOString(),
  };
}

export type UpdateStatusResult =
  | { ok: true; reservation: Reservation; previousStatus: ReservationStatus }
  | { ok: false; reason: "not_found" | "conflict" | "closed" | "status_changed" };

export async function updateReservationStatus(id: string, status: ReservationStatus, expectedStatus?: ReservationStatus): Promise<UpdateStatusResult> {
  const pool = getPool();
  const [initialRows] = await pool.query<Array<RowDataPacket & { appointment_date: string }>>(
    "SELECT DATE_FORMAT(appointment_date,'%Y-%m-%d') AS appointment_date FROM reservations WHERE id=? LIMIT 1",
    [id],
  );
  const date = initialRows[0]?.appointment_date;
  if (!date) return { ok: false, reason: "not_found" };

  return withDateLock(date, async (connection) => {
    const [lockedRows] = await connection.query<ReservationRow[]>(`SELECT ${SELECT_RESERVATION} FROM reservations WHERE id=? FOR UPDATE`, [id]);
    if (!lockedRows[0]) return { ok:false, reason:"not_found" } as const;
    const current = rowToReservation(lockedRows[0]);
    if (current.status === status) {
      const adminSeenAt = current.adminSeenAt ?? new Date().toISOString();
      if (!current.adminSeenAt) await connection.execute("UPDATE reservations SET admin_seen_at=COALESCE(admin_seen_at,?) WHERE id=?", [isoToDbDateTime(adminSeenAt), id]);
      return { ok: true, reservation: { ...current, adminSeenAt }, previousStatus: current.status } as const;
    }
    if (expectedStatus && expectedStatus !== current.status) return { ok: false, reason: "status_changed" } as const;

    if (status !== "cancelled" && current.status === "cancelled") {
      const settings = await readSettings(connection);
      const reservations = await reservationsForDate(connection, current.date, current.barberId, true);
      const availability = buildAvailability(settings, reservations, current.barberId, current.serviceId, current.date, new Date(), current);
      const slot = availability.slots.find((item) => item.time === current.time);
      if (!slot || slot.status === "closed") return { ok:false, reason:"closed" } as const;
      if (slot.status === "booked") return { ok:false, reason:"conflict" } as const;
    }
    const adminSeenAt = current.adminSeenAt ?? new Date().toISOString();
    await connection.execute(
      "UPDATE reservations SET status=?,admin_seen_at=COALESCE(admin_seen_at,?),customer_status_email_sent_at=NULL,customer_status_email_error=NULL WHERE id=?",
      [status, isoToDbDateTime(adminSeenAt), id],
    );
    return {
      ok: true,
      reservation: { ...current, status, adminSeenAt, customerStatusEmailSentAt: null, customerStatusEmailError: null },
      previousStatus: current.status,
    } as const;
  });
}

export async function getReservationStatus(id: string): Promise<ReservationStatus | undefined> {
  const [rows] = await getPool().query<Array<RowDataPacket & { status: ReservationStatus }>>("SELECT status FROM reservations WHERE id=?", [id]);
  return rows[0]?.status;
}

export async function recordCustomerRequestEmailResult(id:string, result:{sent:boolean;error?:string}) {
  const sentAt = result.sent ? isoToDbDateTime(new Date().toISOString()) : null;
  await getPool().execute("UPDATE reservations SET customer_request_email_sent_at=?,customer_request_email_error=? WHERE id=?", [sentAt, result.error || null, id]);
}

export async function recordCustomerStatusEmailResult(id: string, status: ReservationStatus, result: { sent: boolean; error?: string }) {
  const sentAt = result.sent ? isoToDbDateTime(new Date().toISOString()) : null;
  await getPool().execute("UPDATE reservations SET customer_status_email_sent_at=?,customer_status_email_error=? WHERE id=? AND status=?", [sentAt, result.error || null, id, status]);
}

export async function markReservationsSeen(ids: string[]): Promise<{ affected: number; seenAt: string }> {
  const seenAt = new Date().toISOString();
  const placeholders = ids.map(() => "?").join(",");
  const [result] = await getPool().execute<ResultSetHeader>(
    `UPDATE reservations SET admin_seen_at=? WHERE admin_seen_at IS NULL AND id IN (${placeholders})`,
    [isoToDbDateTime(seenAt), ...ids],
  );
  return { affected: result.affectedRows, seenAt };
}
