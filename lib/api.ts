import type { Reservation } from "@/types";

export type ReservationPayload = Omit<Reservation, "id" | "createdAt">;

/** Slots already booked for a barber on a given date (server-backed). */
export async function getAvailability(
  barberId: string,
  date: string,
): Promise<string[]> {
  try {
    const res = await fetch(
      `/api/availability?barberId=${encodeURIComponent(barberId)}&date=${encodeURIComponent(date)}`,
      { cache: "no-store" },
    );
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.taken) ? data.taken : [];
  } catch {
    return [];
  }
}

export type SubmitResult =
  | { ok: true }
  | { ok: false; error: string; conflict?: boolean };

export async function submitReservation(
  payload: ReservationPayload,
): Promise<SubmitResult> {
  try {
    const res = await fetch("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) return { ok: true };
    const data = await res.json().catch(() => ({}));
    return {
      ok: false,
      error: data.error || "Bir hata oluştu. Lütfen tekrar deneyin.",
      conflict: res.status === 409,
    };
  } catch {
    return { ok: false, error: "Sunucuya ulaşılamadı. Bağlantınızı kontrol edin." };
  }
}
