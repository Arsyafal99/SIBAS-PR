
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kategori Sampah Anorganik | SIBAS PR",
  description:
    "Kenali enam kategori sampah anorganik di Bank Sampah Kelurahan Pinang Ranti: Plastik, Kertas, Logam, Kaca, Residu, dan Lainnya. Pelajari contoh material dan panduan pemilahan.",
  alternates: {
    canonical: "/informasi",
  },
  openGraph: {
    title: "Kategori Sampah Anorganik | SIBAS PR",
    description:
      "Panduan mengenali kategori dan contoh material sampah anorganik di Kelurahan Pinang Ranti.",
    url: "/informasi",
    type: "website",
  },
};

export default function InformasiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
