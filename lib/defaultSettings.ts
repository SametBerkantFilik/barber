import rawDefaults from "@/database/default-settings.json";
import type { SiteSettings, WorkingHours } from "@/types";

function cloneWorkingHours(hours: WorkingHours): WorkingHours {
  return Object.fromEntries(Object.entries(hours).map(([key, value]) => [key, { ...value }])) as WorkingHours;
}

const base = rawDefaults as unknown as SiteSettings;
export const DEFAULT_SETTINGS: SiteSettings = {
  ...base,
  services: base.services.map((service) => ({ ...service, durationMinutes: service.durationMinutes || 30 })),
  barbers: base.barbers.map((barber) => ({
    ...barber,
    archived: false,
    serviceIds: Array.isArray(barber.serviceIds) ? [...barber.serviceIds] : [],
    scheduleMode: "business",
    workingHours: cloneWorkingHours(base.workingHours),
  })),
  closures: [],
};
