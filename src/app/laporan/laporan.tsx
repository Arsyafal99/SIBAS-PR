
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Laporan Bank Sampah Anorganik | SIBAS PR",
  description:
    "Rekapitulasi data penimbangan sampah anorganik dari enam lapak di wilayah Kelurahan Pinang Ranti berdasarkan pencatatan yang tersedia.",
  alternates: {
    canonical: "/laporan",
  },
  openGraph: {
    title: "Laporan Bank Sampah Anorganik | SIBAS PR",
    description:
      "Informasi rekapitulasi dan berat sampah anorganik dari enam lapak Bank Sampah Kelurahan Pinang Ranti.",
    url: "/laporan",
    type: "website",
  },
};

export default function LaporanLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
