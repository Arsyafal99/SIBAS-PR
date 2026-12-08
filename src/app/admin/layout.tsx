
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin | SIBAS PR",
  description: "Halaman administrasi Sistem Informasi Bank Sampah Pinang Ranti.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
