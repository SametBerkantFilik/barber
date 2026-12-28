export type ServiceStatus = "active" | "coming_soon";

export interface Service {
  id: string;
  name: string;
  description: string;
  price: number | null;
  priceLabel?: string;
  active: boolean;
  bookable: boolean;
  status: ServiceStatus;
  featured?: boolean;
  sortOrder: number;
  icon: string;
  packageItems?: string[];
  whatsappOnly?: boolean;
  archived?: boolean;
  durationMinutes: number;
}

export interface BarberAbout {
  experience: string;
  specialties: string;
  services: string;
  style: string;
  bio: string;
}

export type ScheduleMode = "business" | "custom";

export interface Barber {
  id: string;
  name: string;
  bookingName: string;
  title: string;
  image: string;
  imageAlt: string;
  accent: string;
  active: boolean;
  archived?: boolean;
  about: BarberAbout;
  serviceIds: string[];
  scheduleMode: ScheduleMode;
  workingHours: WorkingHours;
}

export interface TimeSlot {
  time: string;
  status: "available" | "booked" | "closed";
}

export interface Reservation {
  id: string;
  serviceId: string;
  barberId: string;
  date: string;
  time: string;
  endTime: string;
  durationMinutes: number;
  name: string;
  phone: string;
  email: string;
  note: string;
  status: ReservationStatus;
  createdAt: string;
  adminSeenAt?: string | null;
  notificationEmailSentAt?: string | null;
  notificationEmailError?: string | null;
  customerRequestEmailSentAt?: string | null;
  customerRequestEmailError?: string | null;
  customerStatusEmailSentAt?: string | null;
  customerStatusEmailError?: string | null;
}

export type ReservationStatus = "pending" | "confirmed" | "cancelled";

export type DayKey =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface WorkingDay {
  enabled: boolean;
  open: string;
  close: string;
}

export type WorkingHours = Record<DayKey, WorkingDay>;

export interface SiteContact {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  mapsUrl: string;
  instagram: string;
  showWorkingHours: boolean;
}

export interface NotificationSettings {
  emailEnabled: boolean;
  recipientEmail: string;
  customerEmailEnabled: boolean;
}

export interface BookingPolicy {
  minLeadMinutes: number;
  maxAdvanceDays: number;
  maxActiveReservationsPerContact: number;
}

export type ClosureScope = "business" | "barber";

export interface ScheduleClosure {
  id: string;
  date: string;
  scope: ClosureScope;
  barberId: string | null;
  type: "day" | "slots" | "range";
  slots: string[];
  start: string;
  end: string;
  internalNote: string;
  publicMessage: string;
  showPublicMessage: boolean;
  createdAt: string;
}

export interface SiteSettings {
  services: Service[];
  barbers: Barber[];
  contact: SiteContact;
  notifications: NotificationSettings;
  bookingPolicy: BookingPolicy;
  workingHours: WorkingHours;
  slotIntervalMinutes: number;
  closures: ScheduleClosure[];
}
