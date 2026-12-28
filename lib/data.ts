import { DEFAULT_SETTINGS } from "@/lib/defaultSettings";

// Statik görsel içerikler burada kalır. Günlük işletme verileri admin panelinden
// yönetilir ve production verileri MySQL / MariaDB içinde saklanır.
export const DEFAULT_SERVICES = DEFAULT_SETTINGS.services;
export const DEFAULT_BARBERS = DEFAULT_SETTINGS.barbers;

export const GALLERY_ITEMS = [
  { id: "night", src: "/los.jpeg", alt: "Studio Zenit berber koltukları ve aydınlatmalı aynaları akşam ışığında", label: "Akşam atmosferi", tag: "01 · Mekân" },
  { id: "day-one", src: "/gunduz.jpeg", alt: "Studio Zenit çalışma istasyonlarının gündüz görünümü", label: "Çalışma istasyonları", tag: "02 · Düzen" },
  { id: "care", src: "/yikama.jpeg", alt: "Studio Zenit manikür ve pedikür bakım alanından bir detay", label: "Manikür & Pedikür alanı", tag: "03 · Bakım" },
  { id: "day-two", src: "/gunduz2.jpeg", alt: "Studio Zenit salonunun farklı açıdan gündüz görünümü", label: "Salonun tamamı", tag: "04 · Studio" }
] as const;
