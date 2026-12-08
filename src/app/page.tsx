"use client";


import Image from "next/image";
import { Globe } from "lucide-react";

import { useEffect, useMemo, useState } from "react";


/* =====================================

   1. TIPE DATA BANK SAMPAH ANORGANIK

===================================== */



type Lapak = {

  number: string;

  name: string;

  description: string;

};



/* =====================================

   2. DATA ENAM LAPAK

===================================== */



const lapaks: Lapak[] = [

  {

    number: "01",

    name: "Bank Sampah Melati",

    description:

      "Bank sampah yang tercatat dalam wilayah Kelurahan Pinang Ranti.",

  },

  {

    number: "02",

    name: "Bank Sampah Suka Bersih",

    description:

      "Bank sampah yang tercatat dalam wilayah Kelurahan Pinang Ranti.",

  },

  {

    number: "03",

    name: "Bank Sampah Gotong Royong",

    description:

      "Bank sampah yang tercatat dalam wilayah Kelurahan Pinang Ranti.",

  },

  {

    number: "04",

    name: "Bank Sampah Alih Buang",

    description:

      "Bank sampah yang tercatat dalam wilayah Kelurahan Pinang Ranti.",

  },

  {

    number: "05",

    name: "Bank Sampah Sumber Rejeki",

    description:

      "Bank sampah yang tercatat dalam wilayah Kelurahan Pinang Ranti.",

  },

  {

    number: "06",

    name: "Bank Sampah Pinran Bersinar",

    description:

      "Melayani pengambilan sampah berdasarkan permintaan atau sistem jemput bola di wilayah Kelurahan Pinang Ranti, termasuk PPSU.",

  },

];



/* =====================================

   3. DATA KATEGORI DAN NAVIGASI

===================================== */



const categories = [

  "Plastik",

  "Kertas",

  "Logam",

  "Kaca",

  "Residu",

  "Lainnya",

];



const menus = [
  { label: "Beranda", href: "#beranda" },
  { label: "Profil", href: "#profil" },
  { label: "Informasi Lapak", href: "#lapak" },
  { label: "Grafik", href: "#monitoring" },
  { label: "Laporan", href: "#laporan" },
  { label: "Informasi Kategori", href: "/informasi" },
];

type PublicMonitoringRecord = {

  tanggal: string;

  lapak: string;

  plastik: number;

  kertas: number;

  logam: number;

  kaca: number;

  residu: number;

  lainnya: number;

  totalBerat: number;

};

type PublicLapakStatus = {
  lapak: string;
  aktif: boolean;
};



const monthNames = [

  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",

  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",

];



function numberFormat(value: number) {

  return (Number(value) || 0).toLocaleString("id-ID", {

    maximumFractionDigits: 2,

  });

}

function normalisasiNamaLapak(nama: unknown) {
  return String(nama ?? "")
    .normalize("NFKC")
    .toLocaleLowerCase("id-ID")
    .replace(/^bank\s*sampah\s*/i, "")
    .replace(/rejeki/g, "rezeki")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}



/* =====================================

   4. KOMPONEN IKON

===================================== */



function DatabaseIcon() {

  return (

    <svg

      aria-hidden="true"

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="1.7"

      className="h-6 w-6"

    >

      <ellipse cx="12" cy="5" rx="8" ry="3" />

      <path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5" />

      <path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />

    </svg>

  );

}



function ChartIcon() {

  return (

    <svg

      aria-hidden="true"

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="1.7"

      className="h-6 w-6"

    >

      <path d="M3 3v18h18" />

      <path d="m7 14 4-4 4 3 6-7" />

      <path d="M17 6h4v4" />

    </svg>

  );

}



function ReportIcon() {

  return (

    <svg

      aria-hidden="true"

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="1.7"

      className="h-6 w-6"

    >

      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />

      <path d="M14 2v6h6" />

      <path d="M8 13h8M8 17h8M8 9h2" />

    </svg>

  );

}



/* =====================================

   5. HALAMAN UTAMA

===================================== */



export default function Home() {
  const [selectedLapak, setSelectedLapak] = useState("01");
  const [isLapakModalOpen, setIsLapakModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [publicRecords, setPublicRecords] = useState<PublicMonitoringRecord[]>([]);
  const [publicLapakStatus, setPublicLapakStatus] = useState<PublicLapakStatus[]>([]);
  const [publicLoading, setPublicLoading] = useState(true);
  const [publicError, setPublicError] = useState("");
  const [currentYear, setCurrentYear] = useState<number | null>(null);
  const [currentMonth, setCurrentMonth] = useState<number | null>(null);
  const [chartYear, setChartYear] = useState<number | null>(null);
  const [chartLapak, setChartLapak] = useState("SEMUA");

  useEffect(() => {
    const sekarang = new Date();

    setCurrentYear(sekarang.getFullYear());
    setCurrentMonth(sekarang.getMonth() + 1);
    setChartYear(sekarang.getFullYear());
  }, []);


  useEffect(() => {

    let active = true;



    async function loadPublicMonitoring() {

      try {

        const response = await fetch("/api/public/monitoring", {

          method: "GET",

          cache: "no-store",

          headers: { Accept: "application/json" },

        });



        const responseText = await response.text();

        let result: {

          success?: boolean;

          message?: string;

          data?: unknown[];

          statusLapak?: unknown[];

        };



        try {

          result = JSON.parse(responseText);

        } catch {

          if (response.status === 404) {

            throw new Error(

              "API Monitoring tidak ditemukan (404). Periksa lokasi src/app/api/public/monitoring/route.ts."

            );

          }

          if (response.status === 405) {

            throw new Error(

              "Metode API Monitoring salah (405). Endpoint harus menyediakan fungsi GET."

            );

          }

          throw new Error(

            `Server mengirim respons bukan JSON (HTTP ${response.status}). Periksa endpoint Monitoring dan deployment Apps Script.`

          );

        }



        if (!response.ok || !result.success) {

          throw new Error(

            result.message || `Data monitoring gagal dimuat (HTTP ${response.status}).`

          );

        }



        const rows = Array.isArray(result.data) ? result.data : [];

        const normalized: PublicMonitoringRecord[] = rows

          .map((value: unknown) => {

            const row = value as Record<string, unknown>;

            const plastik = Number(row.plastik) || 0;

            const kertas = Number(row.kertas) || 0;

            const logam = Number(row.logam) || 0;

            const kaca = Number(row.kaca) || 0;

            const residu = Number(row.residu) || 0;

            const lainnya = Number(row.lainnya) || 0;

            const suppliedTotal = Number(row.totalBerat ?? row.total);

            const totalBerat = Number.isFinite(suppliedTotal) && suppliedTotal > 0

              ? suppliedTotal

              : plastik + kertas + logam + kaca + residu + lainnya;



            return {

              tanggal: String(row.tanggal ?? ""),

              lapak: String(row.lapak ?? row.namaLapak ?? ""),

              plastik,

              kertas,

              logam,

              kaca,

              residu,

              lainnya,

              totalBerat,

            };

          })

          .filter((row) =>

            /^\d{4}-\d{2}-\d{2}/.test(row.tanggal) && row.lapak.length > 0

          );



        const rawStatus = Array.isArray(result.statusLapak)
          ? result.statusLapak
          : [];

        const normalizedStatus: PublicLapakStatus[] = rawStatus
          .map((value: unknown) => {
            const row = value as Record<string, unknown>;
            const lapak = String(row.lapak ?? row.namaLapak ?? row.nama ?? "").trim();
            const statusText = String(row.status ?? "").trim().toLowerCase();
            const aktif =
              typeof row.aktif === "boolean"
                ? row.aktif
                : typeof row.active === "boolean"
                  ? row.active
                  : statusText === "aktif" || statusText === "active";
            return { lapak, aktif };
          })
          .filter((item) => item.lapak.length > 0);

        if (active) {

          setPublicRecords(normalized);

          setPublicLapakStatus(normalizedStatus);

          setPublicError("");

        }

      } catch (error) {

        if (active) {

          setPublicError(

            error instanceof Error

              ? error.message

              : "Gagal memuat data monitoring."

          );

        }

      } finally {

        if (active) setPublicLoading(false);

      }

    }



    void loadPublicMonitoring();

    return () => {

      active = false;

    };

  }, []);



  const availableYears = useMemo(() => {
    const years = [...new Set(publicRecords
      .map((item) => Number(item.tanggal.slice(0, 4)))
      .filter((year) => Number.isFinite(year) && year > 0))].sort((a, b) => b - a);
    if (currentYear !== null && !years.includes(currentYear)) years.unshift(currentYear);
    return years;
  }, [publicRecords, currentYear]);

  const effectiveChartYear = chartYear ?? currentYear;

  const yearRecords = useMemo(
    () => effectiveChartYear === null
      ? []
      : publicRecords.filter((item) => item.tanggal.slice(0, 4) === String(effectiveChartYear)),
    [publicRecords, effectiveChartYear]
  );

  const filteredChartRecords = useMemo(() => {
    if (chartLapak === "SEMUA") return yearRecords;
    const selected = lapaks.find((item) => item.number === chartLapak);
    if (!selected) return yearRecords;
    return yearRecords.filter((item) =>
      normalisasiNamaLapak(item.lapak) === normalisasiNamaLapak(selected.name)
    );
  }, [yearRecords, chartLapak]);

  const publicTotal = yearRecords.reduce((sum, item) => sum + item.totalBerat, 0);
  const selectedLapakName = chartLapak === "SEMUA"
    ? "Seluruh lapak"
    : lapaks.find((item) => item.number === chartLapak)?.name ?? "Lapak terpilih";
  const chartScopeTotal = filteredChartRecords.reduce((sum, item) => sum + item.totalBerat, 0);

  const publicMonthly = monthNames.map((name, index) => ({

    name,

    total: filteredChartRecords
      .filter((item) => Number(item.tanggal.slice(5, 7)) === index + 1)
      .reduce((sum, item) => sum + item.totalBerat, 0),
    categories: [
      { name: "Plastik", total: filteredChartRecords.filter((item) => Number(item.tanggal.slice(5, 7)) === index + 1).reduce((sum, item) => sum + item.plastik, 0), color: "#16A34A" },
      { name: "Kertas", total: filteredChartRecords.filter((item) => Number(item.tanggal.slice(5, 7)) === index + 1).reduce((sum, item) => sum + item.kertas, 0), color: "#CA8A04" },
      { name: "Logam", total: filteredChartRecords.filter((item) => Number(item.tanggal.slice(5, 7)) === index + 1).reduce((sum, item) => sum + item.logam, 0), color: "#64748B" },
      { name: "Kaca", total: filteredChartRecords.filter((item) => Number(item.tanggal.slice(5, 7)) === index + 1).reduce((sum, item) => sum + item.kaca, 0), color: "#0284C7" },
      { name: "Residu", total: filteredChartRecords.filter((item) => Number(item.tanggal.slice(5, 7)) === index + 1).reduce((sum, item) => sum + item.residu, 0), color: "#8B5CF6" },
      { name: "Lainnya", total: filteredChartRecords.filter((item) => Number(item.tanggal.slice(5, 7)) === index + 1).reduce((sum, item) => sum + item.lainnya, 0), color: "#EC4899" },
    ],

  }));

  const highestMonth = publicMonthly.reduce((best, item) => item.total > best.total ? item : best, publicMonthly[0] ?? { name: "-", total: 0, categories: [] });

  const publicByLapak = lapaks.map((lapak) => {
    const records = yearRecords.filter(
      (item) =>
        Number(item.tanggal.slice(5, 7)) === currentMonth &&
        item.tanggal.slice(0, 4) === String(currentYear) &&
        normalisasiNamaLapak(item.lapak) === normalisasiNamaLapak(lapak.name)
    );
    return { name: lapak.name, total: records.reduce((sum, item) => sum + item.totalBerat, 0), recordCount: records.length };
  });

  const publicByCategory = [

    { name: "Plastik", total: filteredChartRecords.reduce((sum, item) => sum + item.plastik, 0) },

    { name: "Kertas", total: filteredChartRecords.reduce((sum, item) => sum + item.kertas, 0) },

    { name: "Logam", total: filteredChartRecords.reduce((sum, item) => sum + item.logam, 0) },

    { name: "Kaca", total: filteredChartRecords.reduce((sum, item) => sum + item.kaca, 0) },

    { name: "Residu", total: filteredChartRecords.reduce((sum, item) => sum + item.residu, 0) },

    { name: "Lainnya", total: filteredChartRecords.reduce((sum, item) => sum + item.lainnya, 0) },

  ];

  const statusLapakByNama = new Map(
    publicLapakStatus.map((item) => [normalisasiNamaLapak(item.lapak), item.aktif])
  );

  const publicLapakWithStatus = lapaks.map((lapak) => {
    const normalizedName = normalisasiNamaLapak(lapak.name);
    const statusMatch = [...statusLapakByNama.entries()].find(
      ([nama]) => nama === normalizedName || nama.includes(normalizedName) || normalizedName.includes(nama)
    );
    return {
      ...lapak,
      statusAktif: statusMatch ? statusMatch[1] : null,
    };
  });

  const publicMaxMonth = Math.max(...publicMonthly.map((item) => item.total), 1);

  const publicMaxLapak = Math.max(...publicByLapak.map((item) => item.total), 1);

  const publicMaxCategory = Math.max(...publicByCategory.map((item) => item.total), 1);



  const activeLapak =

    lapaks.find((lapak) => lapak.number === selectedLapak) ??

    lapaks[0];



  return (

    <main className="min-h-screen w-full overflow-x-clip bg-[#f8fbf8] text-[#193b2c]">



      {/* =====================================

          6. HEADER DAN NAVIGASI

      ===================================== */}



      <header className="sticky top-0 z-50 border-b border-[#dce9df] bg-white/90 shadow-[0_4px_24px_rgba(17,72,46,0.07)] backdrop-blur-xl">

        <div className="bg-[#11513d] px-4 py-2 text-[11px] text-white sm:px-6 lg:px-10 xl:px-12">

          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">

            <span>PEMERINTAH PROVINSI DKI JAKARTA&nbsp; / &nbsp;KOTA ADMINISTRASI JAKARTA TIMUR</span>

            <span className="hidden sm:inline">Kelurahan Pinang Ranti</span>

          </div>

        </div>

        <div className="mx-auto flex min-h-[76px] w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:min-h-[82px] sm:px-6 lg:min-h-[88px] lg:px-10 xl:px-12">



          {/* IDENTITAS RESMI SIBAS PR */}

          <a

            href="#beranda"

            aria-label="SIBAS PR - Beranda"

            className="flex min-w-0 shrink-0 items-center gap-2.5 sm:gap-3.5"

          >

            <Image

              src="/images/sibas-logo-clean.png"

              alt="Logo SIBAS PR"

              width={2172}

              height={724}

              priority

              className="h-auto w-[145px] max-w-[42vw] object-contain sm:w-[185px] lg:w-[210px]"

            />

          </a>



          {/* NAVIGASI DESKTOP */}

          <nav

            aria-label="Navigasi utama"

            className="hidden items-center gap-1 lg:flex xl:gap-2"

          >

            {menus.map((menu, index) => (

              <a

                key={menu.label}

                href={menu.href}

                className={`whitespace-nowrap border-b-2 px-3 py-3 text-xs font-semibold transition-all xl:px-4 xl:text-sm ${index === 0

                  ? "border-[#11513d] text-[#11513d]"

                  : "border-transparent text-[#52675b] hover:border-[#9dbdab] hover:text-[#11513d]"

                  }`}

              >

                {menu.label}

              </a>

            ))}

          </nav>



          <div className="flex shrink-0 items-center gap-2">

            <a

              href="/admin"

              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#087a4b] to-[#15965c] px-4 text-xs font-bold !text-white shadow-[0_8px_20px_rgba(8,122,75,0.18)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(8,122,75,0.24)] sm:min-h-11 sm:px-6 sm:text-sm"

            >

              <svg

                aria-hidden="true"

                viewBox="0 0 24 24"

                fill="none"

                stroke="currentColor"

                strokeWidth="2"

                className="h-4 w-4"

              >

                <path d="M20 21a8 8 0 0 0-16 0" />

                <circle cx="12" cy="7" r="4" />

              </svg>

              Masuk

            </a>



            {/* MENU SELULER */}

            <button

              type="button"

              aria-label={

                isMobileMenuOpen

                  ? "Tutup navigasi"

                  : "Buka navigasi"

              }

              aria-expanded={isMobileMenuOpen}

              aria-controls="navigasi-seluler"

              onClick={() =>

                setIsMobileMenuOpen((open) => !open)

              }

              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#cfe3d4] bg-white text-[#087a4b] shadow-sm transition hover:bg-[#f0f8f1] lg:hidden"

            >

              {isMobileMenuOpen ? (

                <svg

                  aria-hidden="true"

                  viewBox="0 0 24 24"

                  fill="none"

                  stroke="currentColor"

                  strokeWidth="2"

                  className="h-5 w-5"

                >

                  <path d="m18 6-12 12M6 6l12 12" />

                </svg>

              ) : (

                <svg

                  aria-hidden="true"

                  viewBox="0 0 24 24"

                  fill="none"

                  stroke="currentColor"

                  strokeWidth="2"

                  className="h-5 w-5"

                >

                  <path d="M4 6h16M4 12h16M4 18h16" />

                </svg>

              )}

            </button>

          </div>

        </div>



        {isMobileMenuOpen && (

          <nav

            id="navigasi-seluler"

            aria-label="Navigasi perangkat seluler"

            className="border-t border-[#e6efe8] bg-white px-4 py-3 shadow-[0_16px_28px_rgba(17,72,46,0.08)] lg:hidden sm:px-6"

          >

            <div className="mx-auto grid max-w-[1600px] gap-1">

              {menus.map((menu) => (

                <a

                  key={menu.label}

                  href={menu.href}

                  onClick={() => setIsMobileMenuOpen(false)}

                  className="rounded-xl px-4 py-3 text-sm font-semibold text-[#344b3d] transition hover:bg-[#edf7ef] hover:text-[#087a4b]"

                >

                  {menu.label}

                </a>

              ))}

            </div>

          </nav>

        )}

      </header>



      {/* =====================================

          7. BERANDA / HERO 

      ===================================== */}

      <section

        id="beranda"

        className="scroll-mt-32 border-b border-[#dce9df] bg-gradient-to-br from-[#eef7f1] via-[#f8fbf8] to-[#e6f2e9]"

      >

        <div className="mx-auto grid w-full max-w-[1440px] items-center gap-8 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:px-16 lg:py-20">

          <div className="max-w-[680px]">

            <p className="text-[11px] font-bold tracking-[0.16em] text-[#11513d] sm:text-xs">

              SIBAS PR&nbsp; / &nbsp;LINGKUNGAN &amp; PELAYANAN PUBLIK

            </p>

            <h1 className="mt-5 text-[clamp(2.5rem,5vw,4.25rem)] font-extrabold leading-[1.08] tracking-[-0.045em] text-[#123b2c]">

              Kelola sampah.

              <br />

              Pantau bersama.

            </h1>

            <p className="mt-4 max-w-[620px] text-base font-medium leading-7 text-[#15513d] sm:text-lg">

              Sistem Informasi Bank Sampah

            </p>

            <p className="mt-3 max-w-[590px] text-sm leading-6 text-[#65786d] sm:text-base">

              Satu akses untuk mengenal lapak, memantau pengelolaan,

              dan melihat rekapitulasi bank sampah di wilayah Kelurahan Pinang Ranti.

            </p>

            <div className="mt-6 flex flex-wrap gap-3">

              <a

                href="#monitoring"

                style={{ color: "#ffffff" }}

                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#11513d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0c3e2e] sm:px-6"

              >

                Lihat Grafik <span aria-hidden="true"></span>

              </a>

              <a

                href="#lapak"

                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#d4e1d8] bg-white px-5 py-3 text-sm font-semibold text-[#174c39] transition hover:bg-[#f8fbf9] sm:px-6"

              >

                Jelajahi Lapak

              </a>

            </div>

          </div>



          <div className="flex w-full items-center justify-center lg:justify-end">

            <div className="relative flex min-h-[280px] w-full max-w-[560px] items-center justify-center overflow-hidden rounded-[2rem] border border-[#dcebe0] bg-white p-8 shadow-[0_28px_80px_rgba(20,70,40,0.10)] sm:min-h-[360px] sm:p-12">

              <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#eaf5ee]" />

              <div className="absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-[#f0f6f2]" />

              <div className="relative flex w-full flex-col items-center text-center">

                <Image

                  src="/images/sibas-gren.png"

                  alt="Logo resmi SIBAS PR"

                  width={2172}

                  height={724}

                  priority

                  className="h-auto w-[min(100%,390px)] object-contain"

                />

                <p className="mt-6 text-sm font-semibold tracking-wide text-[#176b4b]">

                  Sistem Informasi Bank Sampah Pinang Ranti

                </p>

                <p className="mt-1 text-xs text-[#65786d]">

                  Sampah terpilah. Lingkungan terjaga.

                </p>

              </div>

              <img src="/images/sibas/sibas-oke.png" alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-1 -right-3 w-[78px] object-contain sm:-bottom-2 sm:-right-5 sm:w-[105px] lg:w-[125px]" />

            </div>

          </div>

        </div>

      </section>



      {/* STATISTIK */}

      <section aria-label="Ringkasan SIBAS PR" className="border-b border-[#e3ebe5] bg-white">

        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-2 gap-y-5 px-5 py-7 sm:px-8 lg:grid-cols-4 lg:px-16 lg:py-9">

          {[

            { value: "06", label: "Bank Sampah Terdata" },

            { value: "05", label: "Wilayah RW" },

            { value: "06", label: "Kategori Sampah" },

            { value: "01", label: "Sistem Informasi" },

          ].map((item, index) => (

            <div key={item.label} className={`flex items-center gap-3 px-2 sm:px-5 ${index % 2 === 1 ? "border-l border-[#e3ebe5] lg:border-l" : ""} ${index === 2 ? "lg:border-l" : ""}`}>

              <span className="text-3xl font-bold tracking-tight text-[#11513d] sm:text-4xl">{item.value}</span>

              <span className="text-xs leading-5 text-[#52675b] sm:text-sm">{item.label}</span>

            </div>

          ))}

        </div>

      </section>



      {/* =====================================

          8. PROFIL SISTEM

      ===================================== */}



      <section

        id="profil"

        className="scroll-mt-32 px-4 py-16 sm:px-6 sm:py-20 lg:px-10 lg:py-24 xl:px-12"

      >

        <div className="mx-auto w-full max-w-[1440px]">



          <div className="max-w-3xl">

            <p className="text-xs font-bold tracking-wider text-[#176b4b] sm:text-sm">

              PROFIL SISTEM

            </p>



            <h2 className="mt-3 text-2xl font-bold text-[#193b2c] sm:text-3xl">

              Sistem Informasi Pengelolaan Bank Sampah Anorganik

            </h2>



            <p className="mt-5 text-sm leading-7 text-[#52675b] sm:text-base sm:leading-8">

              SIBAS PR merupakan Sistem Informasi Bank Sampah Pinang Ranti yang dikembangkan untuk mendukung penyajian informasi dan rekapitulasi kegiatan pengelolaan sampah anorganik di wilayah Kelurahan Pinang Ranti.

            </p>

          </div>



          {/* KARTU PROFIL */}

          <div className="mt-8 grid gap-5 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">

            <article className="group rounded-3xl border border-[#dce9df] bg-white p-6 shadow-[0_8px_28px_rgba(20,70,40,0.05)] transition-all duration-300 hover:-translate-y-1 hover:border-[#b9d8c4] hover:shadow-[0_20px_48px_rgba(20,70,40,0.10)] sm:p-8">

              <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#eaf5ee] text-[#176b4b]">

                <DatabaseIcon />

              </div>



              <h3 className="mt-5 text-lg font-bold">

                Pengelolaan Data

              </h3>



              <p className="mt-3 text-sm leading-7 text-[#52675b]">

                Menghimpun dan menyusun informasi pengelolaan bank

                sampah anorganik dari enam lapak di wilayah kelurahan.

              </p>

            </article>



            <article className="group rounded-3xl border border-[#dce9df] bg-white p-6 shadow-[0_8px_28px_rgba(20,70,40,0.05)] transition-all duration-300 hover:-translate-y-1 hover:border-[#b9d8c4] hover:shadow-[0_20px_48px_rgba(20,70,40,0.10)] sm:p-8">

              <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#eaf5ee] text-[#176b4b]">

                <ChartIcon />

              </div>



              <h3 className="mt-5 text-lg font-bold">

                Pemantauan

              </h3>



              <p className="mt-3 text-sm leading-7 text-[#52675b]">

                Mendukung pemantauan perkembangan berat sampah dan

                aktivitas pelaporan secara berkala.

              </p>

            </article>



            <article className="group rounded-2xl border border-[#e0ece3] bg-white p-6 shadow-[0_10px_35px_rgba(20,70,40,0.045)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(20,70,40,0.10)] sm:col-span-2 lg:col-span-1 sm:p-8">

              <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#eaf5ee] text-[#176b4b]">

                <ReportIcon />

              </div>



              <h3 className="mt-5 text-lg font-bold">

                Informasi Laporan

              </h3>



              <p className="mt-3 text-sm leading-7 text-[#52675b]">

                Menyajikan informasi rekapitulasi pengelolaan

                bank sampah anorganik untuk kebutuhan pemantauan kelurahan.

              </p>

            </article>

          </div>

        </div>

      </section>



      {/* =====================================

          9. IDENTITAS ENAM LAPAK

          Peta kelurahan dan peta per lapak belum ditampilkan

          sampai data batas dan lokasi lapak tervalidasi.

      ===================================== */}


      <section
        id="lapak"
        className="scroll-mt-32 bg-gradient-to-b from-[#edf6f0] to-[#f8fbf8] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20 xl:px-12"
      >
        {(() => {
          const informasiLapak: Record<
            string,
            {
              wilayah: string;
              cakupanRT: string;
              jumlahPemilah: number | null;
              alamat: string;
              mapsEmbedUrl: string;
              mapsUrl: string;
              sistem?: string;
            }
          > = {
            "01": {
              wilayah: "RW 001",
              cakupanRT: "Seluruh RT di wilayah RW 001",
              jumlahPemilah: 233,
              alamat: "Jl. Pinang Ranti Barat, RT 017/RW 001",
              mapsEmbedUrl:
                "https://www.google.com/maps/embed?pb=!4v1795009764565!6m8!1m7!1sMtu6dHVPh-vqkJU3iVh3yw!2m2!1d-6.287474711881893!2d106.87883688573!3f177.52!4f-1.4599999999999937!5f0.7820865974627469",
              mapsUrl:
                "https://www.google.com/maps/search/?api=1&query=-6.287474711881893,106.87883688573",
            },
            "02": {
              wilayah: "RW 002",
              cakupanRT: "Seluruh RT di wilayah RW 002",
              jumlahPemilah: 323,
              alamat: "Jl. Puskesmas, RT 007/RW 002",
              mapsEmbedUrl:
                "https://www.google.com/maps/embed?pb=!4v1795009809707!6m8!1m7!1syQkoGEoSijIcfayoNCLJiw!2m2!1d-6.292603800327148!2d106.8849450819395!3f36.42!4f-22.540000000000006!5f0.7820865974627469",
              mapsUrl:
                "https://www.google.com/maps/search/?api=1&query=-6.292603800327148,106.8849450819395",
            },
            "03": {
              wilayah: "RW 003",
              cakupanRT: "Seluruh RT di wilayah RW 003",
              jumlahPemilah: 85,
              alamat: "Jl. Jembatan Bandung, RT 012/RW 003",
              mapsEmbedUrl:
                "https://www.google.com/maps/embed?pb=!4v1795009825127!6m8!1m7!1sIJnkRNTpeU1QK1gw-obU-w!2m2!1d-6.297749953669768!2d106.8899199866753!3f153.77!4f5.75!5f0.7820865974627469",
              mapsUrl:
                "https://www.google.com/maps/search/?api=1&query=-6.297749953669768,106.8899199866753",
            },
            "04": {
              wilayah: "RW 004",
              cakupanRT: "Seluruh RT di wilayah RW 004",
              jumlahPemilah: 206,
              alamat: "Jl. Pulo Gadel, RT 008/RW 004",
              mapsEmbedUrl:
                "https://www.google.com/maps/embed?pb=!4v1795010478038!6m8!1m7!1sMdeWQinUK668i8BqojwdhQ!2m2!1d-6.277493158087113!2d106.8830720128937!3f93.095634!4f0!5f0.7820865974627469",
              mapsUrl:
                "https://www.google.com/maps/search/?api=1&query=-6.277493158087113,106.8830720128937",
            },
            "05": {
              wilayah: "RW 005",
              cakupanRT: "Seluruh RT di wilayah RW 005",
              jumlahPemilah: 151,
              alamat: "Jl. Sumur Jambu, RT 001/RW 005",
              mapsEmbedUrl:
                "https://www.google.com/maps/embed?pb=!4v1795009886112!6m8!1m7!1s35PBUAuFx5dOZjzndC2Kww!2m2!1d-6.280387823589015!2d106.8825592875662!3f333.28856751946006!4f-20.317446782479635!5f0.7820865974627469",
              mapsUrl:
                "https://www.google.com/maps/search/?api=1&query=-6.280387823589015,106.8825592875662",
            },
            "06": {
              wilayah: "RW 001–005",
              cakupanRT:
                "Layanan jemput bola di wilayah RW 001 sampai RW 005 serta PPSU",
              jumlahPemilah: null,
              alamat: "Jl. SMA 48, RT 014/RW 001",
              mapsEmbedUrl:
                "https://www.google.com/maps/embed?pb=!4v1795010025683!6m8!1m7!1sJ2JZvPToJemRxEN7Lo_I4w!2m2!1d-6.287492571714139!2d106.8817045678152!3f257.2798840595353!4f2.241507082342011!5f0.7820865974627469",
              mapsUrl:
                "https://www.google.com/maps/search/?api=1&query=-6.287492571714139,106.8817045678152",
              sistem: "Jemput bola",
            },
          };

          const data = informasiLapak[activeLapak.number];

          return (
            <div className="mx-auto w-full max-w-[1440px]">
              {/* JUDUL */}
              <div className="mb-6 max-w-3xl">
                <p className="text-[10px] font-bold tracking-[0.14em] text-[#11513d] sm:text-xs">
                  DIREKTORI LAPAK
                </p>

                <h2 className="mt-2 text-xl font-bold text-[#193f32] sm:text-2xl">
                  Bank Sampah Pinang Ranti
                </h2>

                <p className="mt-2 text-xs leading-5 text-[#65786d] sm:text-sm">
                  Pilih salah satu lapak untuk melihat wilayah layanan, alamat, dan lokasi pada peta.
                </p>
              </div>

              {/* PILIHAN ENAM LAPAK */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                {lapaks.map((lapak) => (
                  <button
                    key={lapak.number}
                    type="button"
                    onClick={() => {
                      setSelectedLapak(lapak.number);
                      setIsLapakModalOpen(true);
                    }}
                    aria-label={`Lihat informasi ${lapak.name}`}
                    className={`group min-h-[76px] rounded-2xl border bg-white px-4 py-4 text-left transition ${selectedLapak === lapak.number
                      ? "border-[#11513d] ring-1 ring-[#11513d]/15"
                      : "border-[#d8e5dc] hover:border-[#80a995]"
                      }`}
                  >
                    <div className="flex items-center justify-end">
                      <span className="text-xs text-[#11513d]">↗</span>
                    </div>

                    <h3 className="mt-1.5 text-xs font-bold text-[#193f32] sm:text-sm">
                      {lapak.name}
                    </h3>

                    {lapak.number === "04" && (
                      <span className="mt-2 inline-flex rounded-md bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200">
                        Nonaktif sementara
                      </span>
                    )}

                    <p className="mt-1 text-[9px] text-[#718078]">
                      {lapak.number === "04" ? "Informasi lapak" : "Lihat informasi lapak"}
                    </p>
                  </button>
                ))}
              </div>

              {/* POP-UP INFORMASI LAPAK */}
              {isLapakModalOpen && (
              <div
                className="fixed inset-0 z-[100] flex items-center justify-center bg-[#10291d]/60 p-3 backdrop-blur-sm sm:p-6"
                role="presentation"
                onClick={() => setIsLapakModalOpen(false)}
              >
              <div
                className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#d8e5dc] bg-white shadow-2xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="judul-informasi-lapak"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="p-4 sm:p-5 lg:p-6">
                  <div className="mb-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIsLapakModalOpen(false)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d8e5dc] text-lg text-[#52675b] transition hover:bg-[#f1f7f3]"
                      aria-label="Tutup informasi lapak"
                    >
                      ×
                    </button>
                  </div>
                  <div className="flex items-start gap-3">
                    <div>
                      <p className="text-[10px] font-bold tracking-[0.12em] text-[#11513d]">
                        INFORMASI LAPAK
                      </p>

                      <h3 id="judul-informasi-lapak" className="mt-2 text-lg font-bold text-[#193f32] sm:text-xl">
                        {activeLapak.name}
                      </h3>

                      {activeLapak.number === "04" && (
                        <div className="mt-3 inline-flex w-fit max-w-full rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">
                          Lapak ini sedang tidak beroperasi sementara atas keputusan pengelola lapak.
                        </div>
                      )}

                      <p className="mt-1 text-xs text-[#65786d] sm:text-sm">
                        Pengelolaan sampah anorganik di wilayah Kelurahan Pinang Ranti.
                      </p>
                    </div>
                  </div>

                  {/* RINCIAN INFORMASI */}
                  <div className="mt-4 grid grid-cols-1 gap-4 border-y border-[#e1ebe4] py-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <p className="text-[10px] text-[#718078]">
                        Wilayah
                      </p>

                      <p className="mt-1.5 text-sm font-semibold text-[#193f32]">
                        {data.wilayah}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] text-[#718078]">
                        Jumlah pemilah
                      </p>

                      <p className="mt-1.5 text-sm font-semibold text-[#193f32]">
                        {data.jumlahPemilah !== null
                          ? `${data.jumlahPemilah.toLocaleString("id-ID")} orang`
                          : "Tidak digabung dengan data RW"}
                      </p>

                      {data.jumlahPemilah !== null && (
                        <p className="mt-1 text-[9px] text-[#718078]">
                          Jumlah pemilah berdasarkan data
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2 lg:col-span-1">
                      <p className="text-[10px] text-[#718078]">
                        Alamat
                      </p>

                      <p className="mt-1.5 text-sm font-semibold leading-5 text-[#193f32]">
                        {data.alamat}
                      </p>
                    </div>
                  </div>

                  {/* CAKUPAN WILAYAH */}
                  <div className="mt-4 rounded-md bg-[#f5f9f6] p-3.5 sm:p-4">
                    <p className="text-[10px] font-bold tracking-wide text-[#11513d]">
                      CAKUPAN WILAYAH LAYANAN
                    </p>

                    {activeLapak.number !== "06" ? (
                      <>
                        <p className="mt-1.5 text-sm font-semibold text-[#193f32]">
                          {data.cakupanRT}
                        </p>

                        <p className="mt-1 text-[10px] leading-5 text-[#718078]">
                          Pelayanan lapak mencakup wilayah RW tersebut. Rincian nomor RT mengikuti data wilayah yang telah dikonfirmasi.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="mt-1.5 text-sm font-semibold text-[#193f32]">
                          Wilayah RW 001–005 dan PPSU
                        </p>

                        <p className="mt-1 text-[10px] leading-5 text-[#718078]">
                          Sistem pengumpulan dilakukan melalui layanan jemput bola berdasarkan kebutuhan wilayah.
                        </p>

                        <span className="mt-2 inline-block rounded-sm bg-[#e3f1e8] px-2.5 py-1 text-[10px] font-semibold text-[#11513d]">
                          Sistem {data.sistem}
                        </span>
                      </>
                    )}
                  </div>

                  {/* PETA LOKASI */}
                  <div className="mt-5 border-t border-[#e1ebe4] pt-4">
                    <h4 className="mb-3 text-xs font-bold text-[#193f32]">
                      Lokasi {activeLapak.name}
                    </h4>

                    <div className="overflow-hidden rounded-2xl border border-[#d8e5dc]">
                      <iframe
                        src={data.mapsEmbedUrl}
                        width="100%"
                        height="320"
                        style={{ border: 0 }}
                        allowFullScreen
                        loading="lazy"
                        referrerPolicy="strict-origin-when-cross-origin"
                        title={`Lokasi ${activeLapak.name}`}
                        className="h-[240px] w-full sm:h-[300px] lg:h-[340px]"
                      />
                    </div>

                    <p className="mt-2 text-[9px] text-[#718078]">
                      Peta lokasi berdasarkan titik yang diberikan oleh pengelola.
                    </p>
                  </div>
                </div>
              </div>
              </div>
              )}
              <p className="mt-4 text-[9px] leading-5 text-[#718078]">
                Informasi lapak berdasarkan data Kelurahan Pinang Ranti.
              </p>
            </div>
          );
        })()}
      </section>

      {/* =====================================

          10. MONITORING PUBLIK

      ===================================== */}

      <section

        id="monitoring"

        className="scroll-mt-32 px-4 py-16 sm:px-6 sm:py-20 lg:px-10 lg:py-24 xl:px-12"

      >

        <div className="mx-auto w-full max-w-[1440px]">

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">

            <div className="max-w-3xl">

              <p className="text-xs font-bold tracking-wider text-[#176b4b] sm:text-sm">

                GRAFIK PENGELOLAAN

              </p>

              <h2 className="mt-3 text-2xl font-bold text-[#193b2c] sm:text-3xl">

                Grafik Rekapitulasi Bank Sampah Anorganik

              </h2>

              <p className="mt-4 text-sm leading-7 text-[#52675b] sm:text-base sm:leading-8">

                Menyajikan rekapitulasi berat sampah berdasarkan kategori global yang telah ditetapkan untuk membantu melihat perkembangan data kegiatan bank sampah.

              </p>
              <p className="mt-3 text-xs leading-6 text-[#718078]">
                Pilih tahun dan lapak untuk melihat tren serta komposisi data. Tanpa memilih lapak, grafik merangkum seluruh lapak. Data mengikuti laporan yang telah diterima.
              </p>

            </div>

          </div>



          <div className="mt-6 flex w-fit max-w-full flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#52675b]">
              Tahun grafik
              <select value={effectiveChartYear ?? ""} onChange={(event) => setChartYear(Number(event.target.value))} className="min-h-10 min-w-[140px] rounded-lg border border-[#d5e3d9] bg-white px-3 text-sm text-[#193b2c] outline-none focus:border-[#176b4b]">
                {availableYears.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#52675b]">
              Lapak
              <select value={chartLapak} onChange={(event) => setChartLapak(event.target.value)} className="min-h-10 min-w-[220px] rounded-lg border border-[#d5e3d9] bg-white px-3 text-sm text-[#193b2c] outline-none focus:border-[#176b4b]">
                <option value="SEMUA">Semua lapak</option>
                {lapaks.map((lapak) => <option key={lapak.number} value={lapak.number}>{lapak.name}</option>)}
              </select>
            </label>
          </div>

          {!publicLoading && !publicError && publicRecords.length > 0 && (
            <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#d9e9de] bg-[linear-gradient(110deg,#eaf5ee,#f8fbf8)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#176b4b]">Ringkasan periode {effectiveChartYear}</p>
                <p className="mt-1 text-sm text-[#40564a]">{selectedLapakName} mencatat total <strong>{numberFormat(chartScopeTotal)} Kg</strong> pada tahun terpilih.</p>
              </div>
              <div className="rounded-xl bg-white/80 px-4 py-3 sm:min-w-[190px]">
                <p className="text-[11px] text-[#718078]">Bulan dengan berat tertinggi</p>
                <p className="mt-1 font-bold text-[#193b2c]">{highestMonth.name} · {numberFormat(highestMonth.total)} Kg</p>
              </div>
            </div>
          )}

          {publicLoading ? (

            <div className="mt-8 rounded-xl border border-[#dfe9e2] bg-white p-10 text-center text-sm text-[#65786d]">

              Memuat data monitoring...

            </div>

          ) : (

            <>

              {publicError && (

                <div className="mt-8 rounded-xl border border-amber-200 bg-[#fffaf0] p-6">

                  <h3 className="font-bold text-[#193b2c]">

                    Data monitoring belum dapat dimuat

                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#65786d]">

                    {publicError}

                  </p>

                  <p className="mt-2 text-xs leading-5 text-[#65786d]">

                    Periksa endpoint API dan layanan baca publik Apps Script. Pengambilan data publik tidak seharusnya memerlukan akses ke menu Admin.

                  </p>

                </div>

              )}

              {publicRecords.length === 0 && (

                <div className="mt-8 rounded-xl border border-[#dfe9e2] bg-[#fbfdfb] p-5 text-sm text-[#65786d]">

                  Belum ada data laporan yang dapat ditampilkan untuk periode ini. Grafik akan terisi setelah laporan lapak diterima dan layanan baca publik tersedia.

                </div>

              )}

              <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <article className="rounded-xl border border-[#dfe9e2] bg-white p-5">

                  <p className="text-sm text-[#65786d]">Total Berat Sampah Tercatat Tahun {currentYear ?? "Memuat..."} (Semua Lapak)</p>

                  <p className="mt-2 text-3xl font-bold text-[#176b4b]">{numberFormat(publicTotal)} <span className="text-base">Kg</span></p>

                </article>

                <article className="rounded-xl border border-[#dfe9e2] bg-white p-5">

                  <p className="text-sm text-[#65786d]">Jumlah Catatan Laporan</p>

                  <p className="mt-2 text-3xl font-bold text-[#176b4b]">{numberFormat(yearRecords.length)}</p>

                </article>

                <article className="rounded-xl border border-[#dfe9e2] bg-white p-5">

                  <p className="text-sm text-[#65786d]">Lapak dengan Data Laporan</p>

                  <p className="mt-2 text-3xl font-bold text-[#176b4b]">{publicByLapak.filter((item) => item.recordCount > 0).length} <span className="text-base">/ 6</span></p>

                </article>

                <article className="rounded-xl border border-[#dfe9e2] bg-white p-5">

                  <p className="text-sm text-[#65786d]">Kategori Sampah</p>

                  <p className="mt-2 text-3xl font-bold text-[#176b4b]">6</p>

                </article>

              </div>



                <article className="mt-6 rounded-xl border border-[#dfe9e2] bg-white p-5 sm:p-7 xl:col-span-2">

                  <h3 className="text-lg font-bold text-[#193b2c]">Komposisi Berat Berdasarkan Kategori</h3>

                  <p className="mt-1 text-xs text-[#718078]">Akumulasi enam kategori pada tahun {effectiveChartYear ?? "Memuat..."}, mengikuti pilihan lapak di filter</p>

                  <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
                    {publicByCategory.map((item) => {
                      const categoryInfo: Record<string, { icon: string; color: string; bg: string; examples: string }> = {
                        Plastik: { icon: "/images/kategori/sibas-kat-plastik.png", color: "#16A34A", bg: "#F0FDF4", examples: "Botol, gelas dan kemasan plastik" },
                        Kertas: { icon: "/images/kategori/sibas-kat-kertas.png", color: "#CA8A04", bg: "#FEFCE8", examples: "Kardus, koran dan kertas bekas" },
                        Logam: { icon: "/images/kategori/sibas-kat-logam.png", color: "#64748B", bg: "#F1F5F9", examples: "Kaleng, besi dan aluminium" },
                        Kaca: { icon: "/images/kategori/sibas-kat-kaca.png", color: "#0284C7", bg: "#F0F9FF", examples: "Botol dan kemasan kaca" },
                        Residu: { icon: "/images/kategori/sibas-kat-residu.png", color: "#64748B", bg: "#F1F5F9", examples: "Material sisa yang tidak masuk kategori utama" },
                        Lainnya: { icon: "/images/kategori/sibas-kat-lainnya.png", color: "#8B5CF6", bg: "#F5F3FF", examples: "Material lain yang belum masuk kategori utama" },
                      };
                      const info = categoryInfo[item.name] ?? categoryInfo.Lainnya;
                      return (
                        <div key={item.name} className="group rounded-2xl border border-[#e5eee7] bg-white p-2 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:p-3">
                          <div className="flex flex-col items-center text-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-xl sm:h-16 sm:w-16" style={{ backgroundColor: info.bg }}>
                              <img src={info.icon} alt="" aria-hidden="true" className="h-[50px] w-[50px] object-contain sm:h-[56px] sm:w-[56px]" />
                            </div>
                            <p className="mt-3 text-sm font-bold text-[#193b2c] sm:text-base">{item.name}</p>
                            <p className="mt-1 min-h-[36px] text-[10px] leading-4 text-[#718078] sm:text-xs">{info.examples}</p>
                          </div>
                          <div className="mt-3 text-center">
                            <p className="text-xl font-bold sm:text-2xl" style={{ color: info.color }}>{numberFormat(item.total)} <span className="text-xs font-medium">Kg</span></p>
                          </div>
                          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#edf2ee]">
                            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${item.total > 0 ? (item.total / publicMaxCategory) * 100 : 0}%`, backgroundColor: info.color }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                </article>

              <div className="mt-6 grid gap-5 xl:grid-cols-2">

                <article className="rounded-xl border border-[#dfe9e2] bg-white p-5 sm:p-7">

                  <div>

                    <h3 className="text-lg font-bold text-[#193b2c]">Tren Berat Sampah Bulanan</h3>

                    <p className="mt-1 text-xs text-[#718078]">Tren Januari–Desember {effectiveChartYear ?? "Memuat..."} berdasarkan pilihan lapak di filter</p>

                  </div>

                  <div className="mt-7 grid grid-cols-[42px_minmax(0,1fr)] gap-2">
                    <div className="flex h-56 flex-col justify-between pb-7 text-right text-[10px] text-[#718078] sm:text-xs">
                      {[100, 75, 50, 25, 0].map((percent) => (
                        <span key={percent}>{numberFormat((publicMaxMonth * percent) / 100)}</span>
                      ))}
                    </div>
                    <div className="relative h-56">
                      <div className="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between">
                        {[0, 1, 2, 3, 4].map((line) => (
                          <div key={line} className="border-t border-dashed border-[#dfe9e2]" />
                        ))}
                      </div>
                      <div className="relative grid h-full grid-cols-12 items-end gap-1.5 border-b border-[#e5eee7] pb-2 sm:gap-2">
                        {publicMonthly.map((item, index) => {
                          const barHeight = item.total > 0 ? Math.max(3, (item.total / publicMaxMonth) * 100) : 0;
                          return (
                            <div key={item.name} className="flex h-full min-w-0 flex-col items-center justify-end gap-1">
                              {item.total > 0 ? <span className="max-w-full truncate text-[9px] font-semibold text-[#40564a] sm:text-[10px]" title={`${item.name}: ${numberFormat(item.total)} Kg`}>{numberFormat(item.total)}</span> : <span className="h-3" />}
                              <div title={`${item.name}: ${numberFormat(item.total)} Kg`} className="flex w-full max-w-8 flex-col-reverse overflow-hidden rounded-t-md transition-all" style={{ height: `${barHeight}%` }}>
                                {item.categories.map((category) => (
                                  <div key={category.name} title={`${category.name}: ${numberFormat(category.total)} Kg`} style={{ height: item.total > 0 ? `${(category.total / item.total) * 100}%` : "0%", backgroundColor: category.color }} />
                                ))}
                              </div>
                              <span className="text-[10px] text-[#718078] sm:text-xs">{item.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-[#718078]">Satuan: kilogram (Kg)</p>

                </article>


                <article className="rounded-xl border border-[#dfe9e2] bg-white p-5 sm:p-7">
                  <h3 className="text-lg font-bold text-[#193b2c]">
                    Distribusi Berat Sampah per Lapak
                  </h3>

                  <p className="mt-1 text-xs text-[#718078]">
                    Total laporan masing-masing lapak pada bulan{" "}
                    {currentMonth !== null
                      ? `${monthNames[currentMonth - 1]} ${currentYear}`
                      : "Memuat..."} (semua lapak)
                  </p>

                  <div className="mt-6 space-y-4">
                    {publicByLapak.map((item, index) => {
                      const lapakStatus = publicLapakWithStatus.find(
                        (lapak) => normalisasiNamaLapak(lapak.name) === normalisasiNamaLapak(item.name)
                      )?.statusAktif;

                      return (
                        <div key={item.name}>
                          <div className="mb-1 flex items-center justify-between gap-3 text-xs sm:text-sm">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium text-[#40564a]">
                                {item.name}
                              </span>

                              {lapakStatus === null || lapakStatus === undefined ? (
                                <span className="inline-flex rounded bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                  Status belum tersedia
                                </span>
                              ) : lapakStatus ? (
                                <span className="inline-flex rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                  Aktif
                                </span>
                              ) : (
                                <span className="inline-flex rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                  Nonaktif
                                </span>
                              )}
                            </div>

                            <span className="shrink-0 font-bold text-[#193b2c]">
                              {numberFormat(item.total)} Kg
                            </span>
                          </div>

                          <div className="h-2.5 overflow-hidden rounded-full bg-[#edf3ee]">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${item.total > 0
                                  ? (item.total / publicMaxLapak) * 100
                                  : 0
                                  }%`,
                                backgroundColor: [
                                  "#0D9488",
                                  "#3B82F6",
                                  "#F59E0B",
                                  "#8B5CF6",
                                  "#EC4899",
                                  "#64748B",
                                ][index % 6],
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="mt-4 border-t border-[#e5eee7] pt-3 text-xs leading-5 text-[#718078]">
                    Status Aktif/Nonaktif mengikuti pengaturan Admin. Nilai berat tetap berdasarkan laporan yang telah tercatat; lapak nonaktif dapat saja memiliki data historis.
                  </p>
                </article>




              </div>

              <p className="mt-4 text-xs leading-5 text-[#718078]">

                Dashboard ini menyajikan rekapitulasi data laporan pengelolaan sampah anorganik dari lapak di Kelurahan Pinang Ranti. Data yang ditampilkan mengikuti laporan yang telah diterima dan dapat digunakan untuk mendukung pemantauan serta pelaporan tingkat kelurahan.

              </p>

            </>

          )}

        </div>

      </section>

      {/* =====================================
    11. INFORMASI LAPORAN
===================================== */}

      <section
        id="laporan"
        className="scroll-mt-32 border-t border-[#e3ebe5] bg-[linear-gradient(180deg,#f2f9f3_0%,#eaf5ed_100%)] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20 xl:px-12"
      >
        <div className="mx-auto w-full max-w-[1440px]">
          <div className="relative overflow-hidden rounded-3xl border border-[#e0ece3] bg-white p-5 pb-24 shadow-[0_18px_55px_rgba(20,70,40,0.06)] sm:p-9 sm:pb-28 lg:p-10 lg:pb-10">
            <div className="relative z-10 max-w-full sm:max-w-3xl">
              <p className="text-xs font-bold tracking-wider text-[#176b4b] sm:text-sm">
                INFORMASI PELAPORAN
              </p>

              <h2 className="mt-3 text-2xl font-bold text-[#193b2c] sm:text-3xl">
                Rekapitulasi Laporan Bank Sampah Anorganik
              </h2>

              <p className="mt-4 max-w-3xl text-sm leading-6 text-[#52675b] sm:text-base sm:leading-8">
                Lihat ringkasan rekapitulasi penimbangan sampah anorganik dari enam lapak
                di wilayah Kelurahan Pinang Ranti berdasarkan data yang telah dicatat.
              </p>

              <a
                href="/laporan"
                className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-[#176b4b] px-4 py-3 text-center text-sm font-semibold !text-white transition-colors hover:bg-[#105239] sm:w-auto sm:px-6"
              >
                Lihat Rekapitulasi Data
              </a>
            </div>

            {/* Maskot SIBAS - Responsif */}
            {/* HP dan Tablet */}
            <img
              src="/images/sibas/sibas-ngintip2.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-1 w-[92px] object-contain object-bottom sm:-bottom-2 sm:right-2 sm:w-[140px] md:w-[160px] lg:hidden"
            />

            {/* Laptop dan Desktop */}
            <img
              src="/images/sibas/sibas-ngintip1.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 -right-20 hidden w-[230px] object-contain object-bottom lg:block"
            />
          </div>
        </div>
      </section>

      {/* =====================================
    12. FOOTER DAN MEDIA SOSIAL
===================================== */}

      <footer className="bg-[#0b3a2d] text-white">
        <div className="mx-auto w-full max-w-[1440px] px-5 py-9 sm:px-8 sm:py-10 lg:px-12">
          <div className="grid grid-cols-1 gap-x-8 gap-y-9 border-b border-white/15 pb-8 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-10 xl:grid-cols-[1.25fr_0.65fr_1fr_0.8fr] xl:gap-x-12 xl:gap-y-8">

            {/* IDENTITAS SIBAS PR */}
            <div className="min-w-0 sm:col-span-2 xl:col-span-1">
              <Image
                src="/images/sibas-pr-new.png"
                alt="SIBAS PR - Kelurahan Pinang Ranti"
                width={420}
                height={120}
                className="h-auto w-[190px] max-w-full object-contain object-left sm:w-[210px]"
              />

              <p className="mt-4 max-w-[300px] text-xs leading-6 text-[#c5d8cf]">
                Sistem Informasi Bank Sampah Kelurahan Pinang Ranti.
              </p>

              <p className="mt-2 max-w-[300px] text-[11px] leading-5 text-[#9fb9ac]">
                Pencatatan terpadu untuk pengelolaan lingkungan yang lebih terarah.
              </p>
            </div>

            {/* NAVIGASI */}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white">Navigasi</h3>

              <nav className="mt-4 flex flex-col items-start gap-3 text-xs text-[#c5d8cf]">
                <a href="#beranda" className="transition hover:text-white">
                  Beranda &amp; profil
                </a>

                <a href="#lapak" className="transition hover:text-white">
                  Direktori lapak
                </a>

                <a href="#monitoring" className="transition hover:text-white">
                  Grafik
                </a>

                <a href="#laporan" className="transition hover:text-white">
                  Laporan
                </a>

                <a href="/informasi" className="transition hover:text-white">
                  Informasi kategori
                </a>
              </nav>
            </div>

            {/* KANTOR KELURAHAN */}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white">
                Kantor kelurahan
              </h3>

              <address className="mt-4 space-y-3 text-xs leading-6 text-[#c5d8cf] not-italic">
                <p>
                  Jl. SMA 48 RT 14/RW 01
                  <br />
                  Kelurahan Pinang Ranti, Kecamatan Makasar
                  <br />
                  Jakarta Timur, DKI Jakarta
                </p>

                <p>
                  <span className="font-semibold text-white">Telepon:</span>{" "}
                  <a href="tel:0218001403" className="hover:text-white">
                    (021) 8001403
                  </a>
                </p>

                <a
                  href="https://www.google.com/maps/search/?api=1&query=-6.288704899203381%2C106.87506529766574"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-white hover:text-[#c5d8cf]"
                >
                  Lihat lokasi kantor
                  <span aria-hidden="true">↗</span>
                </a>
              </address>
            </div>

            {/* MEDIA SOSIAL DAN INFORMASI */}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white">
                Media Sosial &amp; Informasi
              </h3>

              <p className="mt-4 text-xs leading-6 text-[#c5d8cf]">
                Kunjungi kanal resmi Kelurahan Pinang Ranti untuk mendapatkan informasi dan layanan.
              </p>

              <div className="mt-5 flex items-center gap-3">
                <a
                  href="https://timur.jakarta.go.id/kelurahan/pinang-ranti"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Website resmi Kelurahan Pinang Ranti"
                  title="Website resmi"
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
                >
                  <Globe size={20} />
                </a>

                <a
                  href="https://www.instagram.com/kel.pinangranti/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram Kelurahan Pinang Ranti"
                  title="Instagram"
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
                  </svg>
                </a>
              </div>

              <p className="mt-3 text-[10px] text-[#9fb9ac]">
                Website resmi dan Instagram
              </p>
            </div>
          </div>

          {/* HAK CIPTA */}
          <div className="flex flex-col gap-2 pt-5 text-[10px] leading-5 text-[#a9c1b5] sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 SIBAS PR · Kelurahan Pinang Ranti</p>
            <p>Sistem informasi bank sampah anorganik</p>
          </div>
        </div>
      </footer>

    </main>

  );

}