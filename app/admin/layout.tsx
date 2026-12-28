import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "İşletme Yönetim Paneli",
  description: "Studio Zenit randevu, hizmet, çalışma takvimi ve iletişim yönetim paneli.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
