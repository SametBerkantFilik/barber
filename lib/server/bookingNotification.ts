import "server-only";

import { getPool, isoToDbDateTime } from "@/lib/server/db";
import { sendBookingNotification, sendCustomerStatusNotification, type CustomerNotificationStatus } from "@/lib/server/email";
import { getReservationStatus, recordCustomerRequestEmailResult, recordCustomerStatusEmailResult, type CreateResult } from "@/lib/server/reservationsDb";
import { readSettings } from "@/lib/server/settingsDb";
import type { Reservation } from "@/types";

export async function dispatchNewReservationNotifications(booking: Extract<CreateResult, { ok: true }>): Promise<void> {
  const { reservation, trackingToken, serviceName, barberName } = booking;
  try {
    const { notifications } = await readSettings();
    if (!notifications.emailEnabled && !notifications.customerEmailEnabled) return;
    if (await getReservationStatus(reservation.id) !== "confirmed") return;

    const deliveries: Promise<unknown>[] = [];
    if (notifications.emailEnabled) {
      deliveries.push(sendBookingNotification(notifications, reservation, serviceName, barberName).then((result) => {
        const sentAt = result.sent ? isoToDbDateTime(new Date().toISOString()) : null;
        return getPool().execute(
          "UPDATE reservations SET notification_email_sent_at=?,notification_email_error=? WHERE id=?",
          [sentAt, result.error || null, reservation.id],
        );
      }));
    }
    if (notifications.customerEmailEnabled) {
      deliveries.push(sendCustomerStatusNotification(
        notifications, reservation, serviceName, barberName, "confirmed", trackingToken,
      ).then((result) => recordCustomerRequestEmailResult(reservation.id, result)));
    }
    const results = await Promise.allSettled(deliveries);
    for (const result of results) if (result.status === "rejected") {
      console.error("Randevu e-postasının gönderim sonucu kaydedilemedi", result.reason);
    }
  } catch (error) {
    console.error("Yeni randevu bildirimleri tamamlanamadı", error);
  }
}

export async function dispatchCustomerStatusNotification(reservation: Reservation, status: CustomerNotificationStatus): Promise<void> {
  try {
    const settings = await readSettings();
    if (!settings.notifications.customerEmailEnabled || await getReservationStatus(reservation.id) !== status) return;

    const service = settings.services.find((item) => item.id === reservation.serviceId);
    const barber = settings.barbers.find((item) => item.id === reservation.barberId);
    if (!service || !barber) {
      await recordCustomerStatusEmailResult(reservation.id, status, { sent: false, error: "Hizmet veya personel bilgisi bulunamadı." });
      return;
    }
    const result = await sendCustomerStatusNotification(settings.notifications, reservation, service.name, barber.bookingName, status);
    await recordCustomerStatusEmailResult(reservation.id, status, result);
  } catch (error) {
    console.error("Müşteri randevu durum bildirimi tamamlanamadı", error);
  }
}
