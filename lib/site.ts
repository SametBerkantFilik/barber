/**
 * Marka/SEO gibi nadiren değişen statik bilgiler burada tutulur.
 * Günlük işletme ayarları (iletişim, WhatsApp, hizmetler, fiyatlar,
 * ekip profilleri ve çalışma takvimi) admin paneli üzerinden
 * MySQL / MariaDB veritabanında saklanır.
 */
export const SITE = {
  name: "Studio Zenit",
  owner: "Ahmet Gözübüyük",
  description:
    "Studio Zenit; saç, sakal ve kişisel bakım hizmetlerini planlı randevu akışıyla sunan profesyonel bir bakım stüdyosudur.",
} as const;

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "";
