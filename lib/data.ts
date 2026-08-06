import type { Service, Barber } from "@/types";

export const SERVICES: Service[] = [
  {
    id: "haircut",
    name: "Saç Kesimi",
    description: "Kesim öncesi kısa danışma; yüz, saç yapısı ve günlük kullanıma göre belirlenen net bir form.",
    duration: 30,
    price: 250,
  },
  {
    id: "beard",
    name: "Sakal Tıraşı",
    description: "Sakal çizgilerini belirginleştiren, sıcak havlu ve ustura odaklı kontrollü bakım.",
    duration: 25,
    price: 200,
  },
  {
    id: "combo",
    name: "Saç + Sakal Paketi",
    description: "Saç ve sakalı aynı görünüm dili içinde tamamlayan, tek randevuluk birlikte bakım.",
    duration: 55,
    price: 400,
  },
  {
    id: "care",
    name: "Saç Bakımı",
    description: "Yıkama, saç derisi masajı ve saçın ihtiyacına göre uygulanan tamamlayıcı bakım.",
    duration: 40,
    price: 300,
  },
  {
    id: "kids",
    name: "Çocuk Kesimi",
    description: "Çocuklara uygun tempoda, sakin ve kontrollü ilerleyen saç kesimi.",
    duration: 20,
    price: 150,
  },
  {
    id: "vip",
    name: "VIP Deneyim",
    description: "Saç, sakal ve bakım adımlarını tek randevuda bir araya getiren kapsamlı hizmet.",
    duration: 90,
    price: 650,
  },
];

export const BARBERS: Barber[] = [
  {
    id: "mehmet",
    name: "Ahmet Gözübüyük",
    bookingName: "Ahmet Gözübüyük",
    title: "Kurucu / Berber",
    image: "/ahmet.jpeg",
    imageAlt: "Studio Zenit kurucusu ve berberi Ahmet Gözübüyük",
    accent: "#c6a464",
  },
  {
    id: "kemal",
    name: "Studio Zenit Berberi",
    bookingName: "Studio Zenit Berberi · 01",
    title: "Berber",
    image: "/calisan1.jpeg",
    imageAlt: "Studio Zenit ekibindeki berber",
    accent: "#8b9fa4",
  },
  {
    id: "can",
    name: "Studio Zenit Berberi",
    bookingName: "Studio Zenit Berberi · 02",
    title: "Berber",
    image: "/calisan2.jpeg",
    imageAlt: "Studio Zenit ekibindeki berber",
    accent: "#9a8066",
  },
];

export const TIME_SLOTS = [
  "10:00", "10:30", "11:00", "11:30", "12:00", "12:30",
  "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00", "18:30",
  "19:00", "19:30",
];

export const GALLERY_ITEMS = [
  {
    id: "night",
    src: "/los.jpeg",
    alt: "Studio Zenit berber koltukları ve aydınlatmalı aynaları akşam ışığında",
    label: "Akşam atmosferi",
    tag: "01 · Mekân",
  },
  {
    id: "day-one",
    src: "/gunduz.jpeg",
    alt: "Studio Zenit çalışma istasyonlarının gündüz görünümü",
    label: "Çalışma istasyonları",
    tag: "02 · Düzen",
  },
  {
    id: "wash",
    src: "/yikama.jpeg",
    alt: "Studio Zenit saç yıkama ve bakım alanı",
    label: "Bakım alanı",
    tag: "03 · Konfor",
  },
  {
    id: "day-two",
    src: "/gunduz2.jpeg",
    alt: "Studio Zenit salonunun farklı açıdan gündüz görünümü",
    label: "Salonun tamamı",
    tag: "04 · Studio",
  },
] as const;
