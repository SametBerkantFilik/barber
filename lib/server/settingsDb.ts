import "server-only";

import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { DEFAULT_SETTINGS } from "@/lib/defaultSettings";
import { getPool, dbDateTimeToIso, withTransaction } from "@/lib/server/db";
import type { Barber, BookingPolicy, DayKey, NotificationSettings, ScheduleClosure, Service, SiteContact, SiteSettings, WorkingHours } from "@/types";

const DAY_KEYS: DayKey[] = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

type Queryable = Pick<PoolConnection, "query" | "execute">;

interface CountRow extends RowDataPacket { count: number; }
interface ServiceRow extends RowDataPacket {
  id:string; name:string; description:string; price:number|null; price_label:string|null; active:number; bookable:number; status:string; featured:number; sort_order:number; icon:string; package_items:unknown; whatsapp_only:number; archived:number; duration_minutes:number;
}
interface StaffRow extends RowDataPacket {
  id:string; name:string; booking_name:string; title:string; image:string; image_alt:string; accent:string; active:number; archived:number; schedule_mode:string; about_experience:string; about_specialties:string; about_services:string; about_style:string; about_bio:string;
}
interface StaffServiceRow extends RowDataPacket { staff_id:string; service_id:string; }
interface HoursRow extends RowDataPacket { day_key:DayKey; enabled:number; open_time:string; close_time:string; staff_id?:string; }
interface ContactRow extends RowDataPacket { phone:string; whatsapp:string; email:string; address:string; maps_url:string; instagram:string; show_working_hours:number; booking_email_enabled:number; booking_notification_email:string; customer_email_enabled:number; }
interface AppRow extends RowDataPacket { slot_interval_minutes:number; min_lead_minutes:number; max_advance_days:number; max_active_reservations_per_contact:number; }
interface ClosureRow extends RowDataPacket { id:string; closure_date:string; scope_type:string; staff_id:string|null; closure_type:string; start_time:string|null; end_time:string|null; internal_note:string; public_message:string; show_public_message:number; created_at:string; }
interface ClosureSlotRow extends RowDataPacket { closure_id:string; slot_time:string; }

function time5(value: string | null | undefined) { return String(value || "").slice(0, 5); }
function cloneHours(hours: WorkingHours): WorkingHours { return Object.fromEntries(DAY_KEYS.map((key) => [key, { ...hours[key] }])) as WorkingHours; }
function packageItems(value: unknown): string[] | undefined {
  if (!value) return undefined;
  if (Array.isArray(value)) return value.map(String);
  if (typeof value !== "string") return undefined;
  try { const parsed = JSON.parse(value) as unknown; return Array.isArray(parsed) ? parsed.map(String) : undefined; } catch { return undefined; }
}

async function upsertServices(connection: Queryable, services: Service[]) {
  for (const service of services) {
    await connection.execute(
      `INSERT INTO services (id,name,description,price,price_label,active,bookable,status,featured,sort_order,icon,package_items,whatsapp_only,archived,duration_minutes)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE name=VALUES(name),description=VALUES(description),price=VALUES(price),price_label=VALUES(price_label),active=VALUES(active),bookable=VALUES(bookable),status=VALUES(status),featured=VALUES(featured),sort_order=VALUES(sort_order),icon=VALUES(icon),package_items=VALUES(package_items),whatsapp_only=VALUES(whatsapp_only),archived=VALUES(archived),duration_minutes=VALUES(duration_minutes)`,
      [service.id, service.name, service.description, service.price, service.priceLabel || null, service.active, service.bookable, service.status, Boolean(service.featured), service.sortOrder, service.icon, service.packageItems?.length ? JSON.stringify(service.packageItems) : null, Boolean(service.whatsappOnly), Boolean(service.archived), service.durationMinutes],
    );
  }
}

async function upsertWorkingHours(connection: Queryable, hours: WorkingHours) {
  for (const key of DAY_KEYS) {
    const day = hours[key];
    await connection.execute(
      `INSERT INTO business_working_hours (day_key,enabled,open_time,close_time) VALUES (?,?,?,?)
       ON DUPLICATE KEY UPDATE enabled=VALUES(enabled),open_time=VALUES(open_time),close_time=VALUES(close_time)`,
      [key, day.enabled, day.open, day.close],
    );
  }
}

async function upsertBarbers(connection: Queryable, barbers: Barber[]) {
  for (const barber of barbers) {
    await connection.execute(
      `INSERT INTO staff (id,name,booking_name,title,image,image_alt,accent,active,archived,schedule_mode,about_experience,about_specialties,about_services,about_style,about_bio)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE name=VALUES(name),booking_name=VALUES(booking_name),title=VALUES(title),image=VALUES(image),image_alt=VALUES(image_alt),accent=VALUES(accent),active=VALUES(active),archived=VALUES(archived),schedule_mode=VALUES(schedule_mode),about_experience=VALUES(about_experience),about_specialties=VALUES(about_specialties),about_services=VALUES(about_services),about_style=VALUES(about_style),about_bio=VALUES(about_bio)`,
      [barber.id, barber.name, barber.bookingName, barber.title, barber.image, barber.imageAlt, barber.accent, barber.active, Boolean(barber.archived), barber.scheduleMode, barber.about.experience, barber.about.specialties, barber.about.services, barber.about.style, barber.about.bio],
    );
    await connection.execute("DELETE FROM staff_services WHERE staff_id=?", [barber.id]);
    for (const serviceId of barber.serviceIds) {
      await connection.execute("INSERT IGNORE INTO staff_services (staff_id,service_id) VALUES (?,?)", [barber.id, serviceId]);
    }
    await connection.execute("DELETE FROM staff_working_hours WHERE staff_id=?", [barber.id]);
    for (const key of DAY_KEYS) {
      const day = barber.workingHours[key];
      await connection.execute("INSERT INTO staff_working_hours (staff_id,day_key,enabled,open_time,close_time) VALUES (?,?,?,?,?)", [barber.id, key, day.enabled, day.open, day.close]);
    }
  }
}

async function upsertContact(connection: Queryable, contact: SiteContact, notifications: NotificationSettings) {
  await connection.execute(
    `INSERT INTO site_contact (id,phone,whatsapp,email,address,maps_url,instagram,show_working_hours,booking_email_enabled,booking_notification_email,customer_email_enabled)
     VALUES (1,?,?,?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE phone=VALUES(phone),whatsapp=VALUES(whatsapp),email=VALUES(email),address=VALUES(address),maps_url=VALUES(maps_url),instagram=VALUES(instagram),show_working_hours=VALUES(show_working_hours),booking_email_enabled=VALUES(booking_email_enabled),booking_notification_email=VALUES(booking_notification_email),customer_email_enabled=VALUES(customer_email_enabled)`,
    [contact.phone, contact.whatsapp, contact.email, contact.address, contact.mapsUrl, contact.instagram, contact.showWorkingHours, notifications.emailEnabled, notifications.recipientEmail, notifications.customerEmailEnabled],
  );
}

async function seedSettings(connection: PoolConnection) {
  const [lockedRows] = await connection.query<Array<RowDataPacket & { id: string }>>("SELECT id FROM services LIMIT 1 FOR UPDATE");
  if (lockedRows.length > 0) return;
  await connection.execute("INSERT INTO app_settings (id,slot_interval_minutes,min_lead_minutes,max_advance_days,max_active_reservations_per_contact) VALUES (1,?,?,?,?) ON DUPLICATE KEY UPDATE slot_interval_minutes=VALUES(slot_interval_minutes),min_lead_minutes=VALUES(min_lead_minutes),max_advance_days=VALUES(max_advance_days),max_active_reservations_per_contact=VALUES(max_active_reservations_per_contact)", [DEFAULT_SETTINGS.slotIntervalMinutes, DEFAULT_SETTINGS.bookingPolicy.minLeadMinutes, DEFAULT_SETTINGS.bookingPolicy.maxAdvanceDays, DEFAULT_SETTINGS.bookingPolicy.maxActiveReservationsPerContact]);
  await upsertServices(connection, DEFAULT_SETTINGS.services);
  await upsertWorkingHours(connection, DEFAULT_SETTINGS.workingHours);
  await upsertBarbers(connection, DEFAULT_SETTINGS.barbers);
  await upsertContact(connection, DEFAULT_SETTINGS.contact, DEFAULT_SETTINGS.notifications);
}

async function seedIfEmpty(connection?: PoolConnection) {
  const [rows] = await (connection ?? getPool()).query<CountRow[]>("SELECT COUNT(*) AS count FROM services");
  if (Number(rows[0]?.count || 0) > 0) return;
  if (connection) await seedSettings(connection);
  else await withTransaction(seedSettings);
}

export async function readSettings(connection?: PoolConnection): Promise<SiteSettings> {
  await seedIfEmpty(connection);
  const db = connection ?? getPool();
  const [serviceRows, staffRows, staffServiceRows, businessHoursRows, staffHoursRows, contactRows, appRows, closureRows, closureSlotRows] = await Promise.all([
    db.query<ServiceRow[]>("SELECT * FROM services ORDER BY sort_order,id"),
    db.query<StaffRow[]>("SELECT * FROM staff ORDER BY archived,active DESC,name"),
    db.query<StaffServiceRow[]>("SELECT staff_id,service_id FROM staff_services"),
    db.query<HoursRow[]>("SELECT day_key,enabled,TIME_FORMAT(open_time,'%H:%i') AS open_time,TIME_FORMAT(close_time,'%H:%i') AS close_time FROM business_working_hours"),
    db.query<HoursRow[]>("SELECT staff_id,day_key,enabled,TIME_FORMAT(open_time,'%H:%i') AS open_time,TIME_FORMAT(close_time,'%H:%i') AS close_time FROM staff_working_hours"),
    db.query<ContactRow[]>("SELECT * FROM site_contact WHERE id=1"),
    db.query<AppRow[]>("SELECT slot_interval_minutes,min_lead_minutes,max_advance_days,max_active_reservations_per_contact FROM app_settings WHERE id=1"),
    db.query<ClosureRow[]>("SELECT id,DATE_FORMAT(closure_date,'%Y-%m-%d') AS closure_date,scope_type,staff_id,closure_type,TIME_FORMAT(start_time,'%H:%i') AS start_time,TIME_FORMAT(end_time,'%H:%i') AS end_time,internal_note,public_message,show_public_message,DATE_FORMAT(created_at,'%Y-%m-%d %H:%i:%s.%f') AS created_at FROM schedule_closures ORDER BY closure_date,created_at"),
    db.query<ClosureSlotRow[]>("SELECT closure_id,TIME_FORMAT(slot_time,'%H:%i') AS slot_time FROM schedule_closure_slots ORDER BY slot_time"),
  ]);

  const services: Service[] = serviceRows[0].map((row) => ({
    id: row.id, name: row.name, description: row.description, price: row.price === null ? null : Number(row.price), priceLabel: row.price_label || undefined,
    active: Boolean(row.active), bookable: Boolean(row.bookable), status: row.status === "coming_soon" ? "coming_soon" : "active", featured: Boolean(row.featured), sortOrder: Number(row.sort_order), icon: row.icon,
    packageItems: packageItems(row.package_items), whatsappOnly: Boolean(row.whatsapp_only), archived: Boolean(row.archived), durationMinutes: Math.max(5, Number(row.duration_minutes) || 30),
  }));
  const serviceIdsByStaff = new Map<string, string[]>();
  for (const row of staffServiceRows[0]) serviceIdsByStaff.set(row.staff_id, [...(serviceIdsByStaff.get(row.staff_id) || []), row.service_id]);

  const workingHours = cloneHours(DEFAULT_SETTINGS.workingHours);
  for (const row of businessHoursRows[0]) if (DAY_KEYS.includes(row.day_key)) workingHours[row.day_key] = { enabled: Boolean(row.enabled), open: time5(row.open_time), close: time5(row.close_time) };
  const staffHoursById = new Map<string, WorkingHours>();
  for (const row of staffHoursRows[0]) {
    if (!row.staff_id || !DAY_KEYS.includes(row.day_key)) continue;
    const hours = staffHoursById.get(row.staff_id) || cloneHours(workingHours);
    hours[row.day_key] = { enabled: Boolean(row.enabled), open: time5(row.open_time), close: time5(row.close_time) };
    staffHoursById.set(row.staff_id, hours);
  }

  const barbers: Barber[] = staffRows[0].map((row) => ({
    id: row.id, name: row.name, bookingName: row.booking_name, title: row.title, image: row.image, imageAlt: row.image_alt, accent: row.accent, active: Boolean(row.active), archived: Boolean(row.archived),
    about: { experience: row.about_experience, specialties: row.about_specialties, services: row.about_services, style: row.about_style, bio: row.about_bio },
    serviceIds: serviceIdsByStaff.get(row.id) || [], scheduleMode: row.schedule_mode === "custom" ? "custom" : "business", workingHours: staffHoursById.get(row.id) || cloneHours(workingHours),
  }));

  const contactRow = contactRows[0][0];
  const contact: SiteContact = contactRow ? { phone: contactRow.phone, whatsapp: contactRow.whatsapp, email: contactRow.email, address: contactRow.address, mapsUrl: contactRow.maps_url, instagram: contactRow.instagram, showWorkingHours: Boolean(contactRow.show_working_hours) } : { ...DEFAULT_SETTINGS.contact };
  const notifications: NotificationSettings = contactRow ? { emailEnabled: Boolean(contactRow.booking_email_enabled), recipientEmail: contactRow.booking_notification_email, customerEmailEnabled: Boolean(contactRow.customer_email_enabled) } : { ...DEFAULT_SETTINGS.notifications };
  const slotsByClosure = new Map<string, string[]>();
  for (const row of closureSlotRows[0]) slotsByClosure.set(row.closure_id, [...(slotsByClosure.get(row.closure_id) || []), time5(row.slot_time)]);
  const closures: ScheduleClosure[] = closureRows[0].map((row) => ({
    id: row.id, date: row.closure_date, scope: row.scope_type === "barber" ? "barber" : "business", barberId: row.staff_id,
    type: row.closure_type === "slots" ? "slots" : row.closure_type === "range" ? "range" : "day", slots: slotsByClosure.get(row.id) || [], start: time5(row.start_time), end: time5(row.end_time),
    internalNote: row.internal_note, publicMessage: row.public_message, showPublicMessage: Boolean(row.show_public_message), createdAt: dbDateTimeToIso(row.created_at) || new Date().toISOString(),
  }));

  const app = appRows[0][0];
  const bookingPolicy: BookingPolicy = {
    minLeadMinutes: Math.max(0, Math.min(1440, Number(app?.min_lead_minutes ?? DEFAULT_SETTINGS.bookingPolicy.minLeadMinutes))),
    maxAdvanceDays: Math.max(1, Math.min(365, Number(app?.max_advance_days ?? DEFAULT_SETTINGS.bookingPolicy.maxAdvanceDays))),
    maxActiveReservationsPerContact: Math.max(1, Math.min(20, Number(app?.max_active_reservations_per_contact ?? DEFAULT_SETTINGS.bookingPolicy.maxActiveReservationsPerContact))),
  };
  return { services, barbers, contact, notifications, bookingPolicy, workingHours, slotIntervalMinutes: Math.max(5, Number(app?.slot_interval_minutes || 30)), closures };
}

export async function saveServices(connection: PoolConnection, services: Service[]): Promise<SiteSettings> {
  await upsertServices(connection, services);
  return readSettings(connection);
}
export async function saveBarbers(connection: PoolConnection, barbers: Barber[]): Promise<SiteSettings> {
  await upsertBarbers(connection, barbers);
  return readSettings(connection);
}
export async function saveWorkingHours(connection: PoolConnection, hours: WorkingHours): Promise<SiteSettings> {
  await upsertWorkingHours(connection, hours);
  return readSettings(connection);
}
export async function saveBookingPolicy(connection: PoolConnection, policy: BookingPolicy): Promise<SiteSettings> {
  await connection.execute(
    "INSERT INTO app_settings (id,slot_interval_minutes,min_lead_minutes,max_advance_days,max_active_reservations_per_contact) VALUES (1,?,?,?,?) ON DUPLICATE KEY UPDATE min_lead_minutes=VALUES(min_lead_minutes),max_advance_days=VALUES(max_advance_days),max_active_reservations_per_contact=VALUES(max_active_reservations_per_contact)",
    [DEFAULT_SETTINGS.slotIntervalMinutes, policy.minLeadMinutes, policy.maxAdvanceDays, policy.maxActiveReservationsPerContact],
  );
  return readSettings(connection);
}
export async function saveContact(connection: PoolConnection, contact: SiteContact): Promise<SiteSettings> {
  const current = await readSettings(connection);
  await upsertContact(connection, contact, current.notifications);
  return readSettings(connection);
}
export async function saveNotifications(connection: PoolConnection, notifications: NotificationSettings): Promise<SiteSettings> {
  const current = await readSettings(connection);
  await upsertContact(connection, current.contact, notifications);
  return readSettings(connection);
}
