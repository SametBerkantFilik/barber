import "server-only";

import nodemailer from "nodemailer";
import type { NotificationSettings, Reservation, ReservationStatus } from "@/types";
import { SITE, SITE_URL } from "@/lib/site";

export type CustomerNotificationStatus = "confirmed" | "cancelled";
type MailResult = { sent: boolean; error?: string };
type Detail = [string, string];

function enabled(value: string | undefined) {
  return ["1", "true", "yes", "on"].includes(String(value || "").toLowerCase());
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] || char));
}

function statusLabel(status: ReservationStatus) {
  const labels = { confirmed: "Onaylandı", cancelled: "İptal edildi", pending: "Onay bekliyor" };
  return labels[status];
}

function formatDate(value: string) {
  return new Date(value + "T12:00:00+03:00").toLocaleDateString("tr-TR", {
    day: "numeric", month: "long", year: "numeric", weekday: "long", timeZone: "Europe/Istanbul",
  });
}

function appointmentDetails(reservation: Reservation, serviceName: string, barberName: string): Detail[] {
  return [
    ["Hizmet", serviceName],
    ["Personel", barberName],
    ["Tarih", formatDate(reservation.date)],
    ["Saat", reservation.time + " – " + reservation.endTime],
    ["Süre", reservation.durationMinutes + " dakika"],
  ];
}

function detailsHtml(details: Detail[]) {
  const rows = details.map(([label, value]) =>
    "<tr><td><strong>" + escapeHtml(label) + "</strong></td><td>" + escapeHtml(value) + "</td></tr>",
  );
  return '<table cellpadding="6" cellspacing="0" style="border-collapse:collapse;color:#f0eadf">' + rows.join("") + "</table>";
}

function shell(title: string, body: string) {
  return [
    '<div style="margin:0;background:#0b0b0c;padding:28px 12px;font-family:Arial,sans-serif;color:#f0eadf">',
    '<div style="max-width:620px;margin:0 auto;border:1px solid #303035;background:#151518;padding:28px">',
    '<div style="font-size:12px;letter-spacing:.2em;color:#c6a464;font-weight:700">STUDIO ZENIT</div>',
    '<h1 style="font-size:28px;margin:12px 0 20px;color:#f0eadf">' + escapeHtml(title) + "</h1>",
    body,
    '<p style="margin-top:28px;border-top:1px solid #303035;padding-top:18px;color:#8f8d88;font-size:12px;line-height:1.6">',
    "Bu e-posta " + escapeHtml(SITE.name) + " online randevu sistemi tarafından gönderildi.</p></div></div>",
  ].join("");
}

export function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
}

async function sendMail(to: string, subject: string, title: string, text: string, body: string): Promise<MailResult> {
  if (!smtpConfigured()) return { sent: false, error: "SMTP ayarları yapılandırılmadı." };
  try {
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: enabled(process.env.SMTP_SECURE),
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD || "" } : undefined,
      connectionTimeout: 7000,
      greetingTimeout: 7000,
      socketTimeout: 10000,
    });
    await transport.sendMail({ from: process.env.SMTP_FROM, to, subject, text, html: shell(title, body) });
    return { sent: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Bilinmeyen SMTP hatası";
    console.error("Randevu e-postası gönderilemedi", error);
    return { sent: false, error: message.slice(0, 500) };
  }
}

export async function sendBookingNotification(
  notifications: NotificationSettings,
  reservation: Reservation,
  serviceName: string,
  barberName: string,
): Promise<MailResult> {
  if (!notifications.emailEnabled) return { sent: false };
  if (!notifications.recipientEmail) return { sent: false, error: "Bildirim e-posta adresi tanımlı değil." };

  const title = "Yeni randevu";
  const subject = [title, reservation.date + " " + reservation.time, reservation.name].join(" · ");
  const details: Detail[] = [
    ["Durum", statusLabel(reservation.status)],
    ...appointmentDetails(reservation, serviceName, barberName),
    ["Müşteri", reservation.name],
    ["Telefon", reservation.phone],
    ["E-posta", reservation.email || "—"],
    ["Not", reservation.note || "—"],
  ];
  const text = ["Studio Zenit'e yeni bir randevu geldi.", "", ...details.map(([label, value]) => label + ": " + value)].join("\n");
  return sendMail(notifications.recipientEmail, subject, title, text, detailsHtml(details));
}

export async function sendCustomerStatusNotification(
  notifications: NotificationSettings,
  reservation: Reservation,
  serviceName: string,
  barberName: string,
  status: CustomerNotificationStatus,
  trackingToken?: string,
): Promise<MailResult> {
  if (!notifications.customerEmailEnabled) return { sent: false };
  if (!reservation.email) return { sent: false, error: "Müşteri e-posta adresi bulunamadı." };

  const confirmed = status === "confirmed";
  const title = confirmed ? "Randevunuz onaylandı" : "Randevunuz iptal edildi";
  const message = confirmed
    ? "Randevunuz kesinleşti. Belirtilen tarih ve saatte sizi bekliyoruz."
    : "Randevunuz iptal edildi. Yeni bir randevu için web sitemizi kullanabilir veya Studio Zenit ile iletişime geçebilirsiniz.";
  const url = trackingToken && SITE_URL ? SITE_URL + "/randevum/" + encodeURIComponent(trackingToken) : "";
  const details = appointmentDetails(reservation, serviceName, barberName);
  const text = [
    "Merhaba " + reservation.name + ",", "", message, "",
    ...details.map(([label, value]) => label + ": " + value),
    ...(url ? ["", "Randevunuz: " + url] : []),
  ].join("\n");
  const trackingButton = url
    ? '<p style="margin:28px 0 8px"><a href="' + escapeHtml(url) + '" style="display:inline-block;background:#c6a464;color:#0b0b0c;text-decoration:none;padding:13px 20px;font-weight:700">Randevumu görüntüle</a></p>'
    : "";
  const body = '<p style="color:#ddd5c8;line-height:1.7">Merhaba ' + escapeHtml(reservation.name) + ",</p>"
    + '<p style="color:#ddd5c8;line-height:1.7">' + escapeHtml(message) + "</p>" + detailsHtml(details) + trackingButton;
  return sendMail(reservation.email, title + " · " + SITE.name, title, text, body);
}
