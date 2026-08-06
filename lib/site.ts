/**
 * Yayın öncesi doğrulanması gereken işletme bilgileri bu dosyadan yönetilir.
 * Boş bırakılan bilgiler sitede sahte bir değerle gösterilmez.
 */
export const SITE = {
  name: "Studio Zenit",
  owner: "Ahmet Gözübüyük",
  description:
    "Studio Zenit; saç kesimi, sakal bakımı ve erkek bakım hizmetlerini planlı randevu akışıyla sunan profesyonel bir berber stüdyosudur.",
  contact: {
    phone: "",
    whatsapp: "",
    email: "",
    address: "",
    mapsUrl: "",
    instagram: "",
  },
  hours: [] as Array<{ day: string; time: string }>,
} as const;

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "";
