
import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = "https://bank-sampah-pinang-ranti.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "SIBAS PR | Sistem Informasi Bank Sampah Pinang Ranti",
    template: "%s | SIBAS PR",
  },

  description:
    "SIBAS PR (Sistem Informasi Bank Sampah Pinang Ranti) merupakan platform informasi dan monitoring pengelolaan sampah anorganik di Kelurahan Pinang Ranti, Jakarta Timur. Menyajikan informasi kategori material, kegiatan bank sampah, serta rekapitulasi data pengelolaan sampah.",

  applicationName: "SIBAS PR",

  verification: {
    google: "MJPmLqjxvyyHl94Yu-T8c796doI_lwtdyhHuTGxxHEQ",
  },

  keywords: [
    "SIBAS PR",
    "Sistem Informasi Bank Sampah Pinang Ranti",
    "Bank Sampah Pinang Ranti",
    "Bank Sampah Jakarta Timur",
    "Bank Sampah Kelurahan Pinang Ranti",
    "Pengelolaan Sampah Anorganik",
    "Monitoring Bank Sampah",
    "Digitalisasi Bank Sampah",
    "Informasi Bank Sampah",
    "Rekapitulasi Bank Sampah",
    "Pengelolaan Lingkungan",
  ],

  authors: [
    {
      name: "SIBAS PR",
    },
  ],

  creator: "SIBAS PR",
  publisher: "SIBAS PR",

  icons: {
    icon: "/images/Fav.svg",
    shortcut: "/images/Fav.svg",
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  openGraph: {
    title: "SIBAS PR | Sistem Informasi Bank Sampah Pinang Ranti",
    description:
      "Platform informasi dan monitoring pengelolaan sampah anorganik serta rekapitulasi bank sampah Kelurahan Pinang Ranti, Jakarta Timur.",
    siteName: "SIBAS PR",
    locale: "id_ID",
    type: "website",
    url: siteUrl,
  },

  twitter: {
    card: "summary_large_image",
    title: "SIBAS PR | Sistem Informasi Bank Sampah Pinang Ranti",
    description:
      "Platform informasi dan monitoring pengelolaan bank sampah anorganik Kelurahan Pinang Ranti, Jakarta Timur.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#176b4b",
};

type RootLayoutProps = Readonly<{
  children: React.ReactNode;
}>;

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="id">
      <body className={`${geist.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
