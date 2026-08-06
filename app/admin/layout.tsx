import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Randevu Yönetimi",
  description: "Studio Zenit personel randevu yönetim paneli.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
