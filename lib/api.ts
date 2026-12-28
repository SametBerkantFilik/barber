import type { Reservation, TimeSlot } from "@/types";

export interface ReservationPayload {
  serviceId: string;
  barberId: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  email: string;
  note: string;
  turnstileToken?: string;
}

export interface AvailabilityResult {
  slots: TimeSlot[];
  dayClosed: boolean;
  publicMessage: string | null;
  durationMinutes?: number;
  error?: boolean;
}

export async function getAvailability(barberId: string, serviceId: string, date: string): Promise<AvailabilityResult> {
  const query = new URLSearchParams({ barberId, serviceId, date });
  const failure = { slots: [], dayClosed: false, publicMessage: null, error: true };
  try {
    const response = await fetch("/api/availability?" + query, { cache: "no-store" });
    if (!response.ok) return failure;
    const data = await response.json();
    return {
      slots: Array.isArray(data.slots) ? data.slots : [],
      dayClosed: Boolean(data.dayClosed),
      publicMessage: typeof data.publicMessage === "string" ? data.publicMessage : null,
      durationMinutes: Number(data.durationMinutes) || undefined,
    };
  } catch {
    return failure;
  }
}

export interface ReservationReceipt extends Pick<Reservation, "name" | "date" | "time" | "endTime" | "durationMinutes" | "status"> {
  serviceName: string;
  barberName: string;
}

export type SubmitResult =
  | { ok: true; trackingPath: string; reservation: ReservationReceipt }
  | { ok: false; error: string; conflict?: boolean };

export async function submitReservation(payload: ReservationPayload): Promise<SubmitResult> {
  try {
    const response = await fetch("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => null);
    if (response.ok && data?.reservation && typeof data.trackingPath === "string") {
      return { ok: true, trackingPath: data.trackingPath, reservation: data.reservation };
    }
    return {
      ok: false,
      error: data?.error || "Bir hata oluştu. Lütfen tekrar deneyin.",
      conflict: response.status === 409,
    };
  } catch {
    return { ok: false, error: "Sunucuya ulaşılamadı. Bağlantınızı kontrol edin." };
  }
}
