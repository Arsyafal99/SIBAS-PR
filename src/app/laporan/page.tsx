"use client";

import Image from "next/image";
import { Globe } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type MonitoringRecord = {
  tanggal: string;
  lapak: string;
  plastik: number;
  kertas: number;
  logam: number;
  kaca: number;
  lainnya: number;
  residu: number;
  totalBerat: number;
};

const LAPAK = [
  "Bank Sampah Melati",
  "Bank Sampah Suka Bersih",
  "Bank Sampah Gotong Royong",
  "Bank Sampah Alih Buang",
  "Bank Sampah Sumber Rejeki",
  "Bank Sampah Pinran Bersinar",
];

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];


function formatAngka(value: number) {
  return (Number(value) || 0).toLocaleString("id-ID", {
    maximumFractionDigits: 2,
  });
}

function formatTanggal(value: string) {
  const dateValue = value.slice(0, 10);
  if (!isTanggalValid(dateValue)) return value;

  const [year, month, day] = dateValue.split("-");
  return `${day} ${BULAN[Number(month) - 1]} ${year}`;
}

function isTanggalValid(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function toBerat(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : 0;
}

function normalisasiNamaLapak(value: string) {
  return value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("id-ID")
    .replace(/^bank sampah\s+/i, "")
    .replace(/rejeki/g, "rezeki")
    .replace(/pirnan bersinar/g, "pinran bersinar")
    .replace(/pinran\s*bersinar/g, "pinran bersinar")
    .replace(/sumber\s*rezeki/g, "sumber rezeki");
}

function cocokNamaLapak(a: string, b: string) {
  return normalisasiNamaLapak(a) === normalisasiNamaLapak(b);
}


export default function LaporanPage() {
  const [records, setRecords] = useState<MonitoringRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("semua");

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const response = await fetch("/api/public/monitoring", {
          method: "GET",
          cache: "no-store",
          headers: { Accept: "application/json" },
        });

        const responseText = await response.text();
        let result: { success?: boolean; message?: string; data?: unknown[] };

        try {
          result = JSON.parse(responseText);
        } catch {
          throw new Error(
            `Server mengirim respons yang tidak valid (HTTP ${response.status}). Periksa layanan Monitoring.`
          );
        }

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || `Data laporan gagal dimuat (HTTP ${response.status}).`
          );
        }

        const rows = Array.isArray(result.data) ? result.data : [];
        const normalized = rows
          .map((value: unknown): MonitoringRecord => {
            const row = value as Record<string, unknown>;
            const plastik = toBerat(row.plastik);
            const kertas = toBerat(row.kertas);
            const logam = toBerat(row.logam);
            const kaca = toBerat(row.kaca);
            const lainnya = toBerat(row.lainnya);
            const residu = toBerat(row.residu);
            const suppliedTotal = toBerat(row.totalBerat ?? row.total);
            const totalBerat =
              suppliedTotal > 0
                ? suppliedTotal
                : plastik + kertas + logam + kaca + lainnya + residu;

            return {
              tanggal: String(row.tanggal ?? ""),
              lapak: String(row.lapak ?? row.namaLapak ?? ""),
              plastik,
              kertas,
              logam,
              kaca,
              lainnya,
              residu,
              totalBerat,
            };
          })
          .filter(
            (row) =>
              isTanggalValid(row.tanggal.slice(0, 10)) &&
              row.lapak.trim().length > 0
          );

        if (active) {
          setRecords(normalized);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat data laporan."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, []);

  const availableYears = useMemo(
    () =>
      Array.from(new Set(records.map((item) => item.tanggal.slice(0, 4))))
        .filter((year) => /^\d{4}$/.test(year))
        .sort((a, b) => Number(b) - Number(a)),
    [records]
  );

  useEffect(() => {
    if (availableYears.length === 0) return;
    setSelectedYear((current) =>
      current && availableYears.includes(current)
        ? current
        : availableYears[0]
    );
  }, [availableYears]);

  const filteredRecords = useMemo(
    () =>
      records.filter((item) => {
        const yearMatch = item.tanggal.slice(0, 4) === selectedYear;
        const monthMatch =
          selectedMonth === "semua" ||
          Number(item.tanggal.slice(5, 7)) === Number(selectedMonth);
        return yearMatch && monthMatch;
      }),
    [records, selectedYear, selectedMonth]
  );

  const latestDate = filteredRecords
    .map((item) => item.tanggal.slice(0, 10))
    .sort((a, b) => b.localeCompare(a))[0] ?? "";

  const periodLabel = selectedYear
    ? selectedMonth === "semua"
      ? `Januari–Desember ${selectedYear}`
      : `${BULAN[Number(selectedMonth) - 1] ?? selectedMonth} ${selectedYear}`
    : "Memuat periode";

  const knownLapakSummary = LAPAK.map((nama) => {
    const dataLapak = filteredRecords.filter((item) =>
      cocokNamaLapak(item.lapak, nama)
    );

    return {
      nama,
      jumlahCatatan: dataLapak.length,
      total: dataLapak.reduce((sum, item) => sum + item.totalBerat, 0),
      plastik: dataLapak.reduce((sum, item) => sum + item.plastik, 0),
      kertas: dataLapak.reduce((sum, item) => sum + item.kertas, 0),
      logam: dataLapak.reduce((sum, item) => sum + item.logam, 0),
      kaca: dataLapak.reduce((sum, item) => sum + item.kaca, 0),
      lainnya: dataLapak.reduce((sum, item) => sum + item.lainnya, 0),
      residu: dataLapak.reduce((sum, item) => sum + item.residu, 0),
    };
  });

  // Catatan dengan nama lapak di luar daftar utama tetap ditampilkan agar tidak hilang dari rekap.
  const unknownLapakNames = Array.from(
    new Set(
      filteredRecords
        .map((item) => item.lapak.trim())
        .filter(
          (nama) =>
            nama.length > 0 &&
            !LAPAK.some((knownName) => cocokNamaLapak(nama, knownName))
        )
    )
  );

  const unknownLapakSummary = unknownLapakNames.map((nama) => {
    const dataLapak = filteredRecords.filter(
      (item) => normalisasiNamaLapak(item.lapak) === normalisasiNamaLapak(nama)
    );

    return {
      nama: `${nama} (nama belum terdaftar)`,
      jumlahCatatan: dataLapak.length,
      total: dataLapak.reduce((sum, item) => sum + item.totalBerat, 0),
      plastik: dataLapak.reduce((sum, item) => sum + item.plastik, 0),
      kertas: dataLapak.reduce((sum, item) => sum + item.kertas, 0),
      logam: dataLapak.reduce((sum, item) => sum + item.logam, 0),
      kaca: dataLapak.reduce((sum, item) => sum + item.kaca, 0),
      lainnya: dataLapak.reduce((sum, item) => sum + item.lainnya, 0),
      residu: dataLapak.reduce((sum, item) => sum + item.residu, 0),
    };
  });

  const lapakSummary = [...knownLapakSummary, ...unknownLapakSummary];
  const totalBerat = lapakSummary.reduce((sum, item) => sum + item.total, 0);

  return (
    <main className="min-h-screen w-full overflow-x-clip bg-white text-[#193b2c]">
      {/* IDENTITAS PEMERINTAHAN */}
      <header className="sticky top-0 z-50 border-b border-[#e5eee7] bg-white/95 shadow-[0_8px_30px_rgba(17,72,46,0.06)] backdrop-blur-xl">
        <div className="bg-[#11513d] px-4 py-2 text-[11px] text-white sm:px-6 lg:px-10 xl:px-12">
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
            <span>PEMERINTAH PROVINSI DKI JAKARTA&nbsp; / &nbsp;KOTA ADMINISTRASI JAKARTA TIMUR</span>
            <span className="hidden sm:inline">Kelurahan Pinang Ranti</span>
          </div>
        </div>
        <div className="mx-auto flex min-h-[76px] w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:min-h-[82px] sm:px-6 lg:min-h-[88px] lg:px-10 xl:px-12">
          <a href="/" aria-label="SIBAS PR - Beranda" className="flex shrink-0 items-center">
            <Image
              src="/images/sibas-logo-clean.png"
              alt="Logo SIBAS PR"
              width={2172}
              height={724}
              priority
              className="h-auto w-[145px] max-w-[42vw] object-contain sm:w-[185px] lg:w-[210px]"
            />
          </a>
          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex xl:gap-2">
            <a href="/#beranda" className="whitespace-nowrap border-b-2 border-transparent px-3 py-3 text-xs font-semibold text-[#52675b] transition hover:border-[#9dbdab] hover:text-[#11513d] xl:px-4 xl:text-sm">Beranda</a>
            <a href="/#profil" className="whitespace-nowrap border-b-2 border-transparent px-3 py-3 text-xs font-semibold text-[#52675b] transition hover:border-[#9dbdab] hover:text-[#11513d] xl:px-4 xl:text-sm">Profil</a>
            <a href="/#lapak" className="whitespace-nowrap border-b-2 border-transparent px-3 py-3 text-xs font-semibold text-[#52675b] transition hover:border-[#9dbdab] hover:text-[#11513d] xl:px-4 xl:text-sm">Informasi Lapak</a>
            <a href="/#monitoring" className="whitespace-nowrap border-b-2 border-transparent px-3 py-3 text-xs font-semibold text-[#52675b] transition hover:border-[#9dbdab] hover:text-[#11513d] xl:px-4 xl:text-sm">Monitoring</a>
            <a href="/laporan" aria-current="page" className="whitespace-nowrap border-b-2 border-[#11513d] px-3 py-3 text-xs font-semibold text-[#11513d] xl:px-4 xl:text-sm">Laporan</a>
          </nav>
          <a
            href="/admin"
            style={{ color: "#ffffff" }}
            className="!text-white inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#087a4b] to-[#15965c] px-4 text-xs font-bold shadow-[0_8px_20px_rgba(8,122,75,0.18)] transition-all hover:-translate-y-0.5 sm:min-h-11 sm:px-6 sm:text-sm"
          >
            <span style={{ color: "#ffffff" }}>Masuk</span>
          </a>
        </div>
      </header>

      {/* JUDUL HALAMAN */}
      <section className="border-b border-[#e3ebe5] bg-[#f0f6f2] px-4 py-12 sm:px-6 sm:py-14 lg:px-10 lg:py-16 xl:px-12">
        <div className="mx-auto w-full max-w-[1600px]">
          <p className="text-[11px] font-bold tracking-[0.16em] text-[#11513d] sm:text-xs">
            SIBAS PR&nbsp; / &nbsp;INFORMASI PELAPORAN
          </p>
          <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="text-3xl font-bold leading-tight tracking-[-0.025em] text-[#193f32] sm:text-4xl">
                Laporan Bank Sampah Anorganik
              </h1>
              <p className="mt-4 text-sm leading-7 text-[#52675b] sm:text-base">
                Rekapitulasi data penimbangan sampah anorganik dari enam lapak
                di wilayah Kelurahan Pinang Ranti berdasarkan pencatatan yang tersedia.
              </p>
            </div>
            {/* Tombol Kembali */}
            <div className="mb-4">
              <a
                href="/"
                className="inline-flex items-center gap-2 rounded-xl border border-[#b8d4c3] bg-white/90 px-4 py-2.5 text-sm font-semibold text-[#145c3b] shadow-sm backdrop-blur-sm transition hover:bg-white hover:shadow-md"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 12H5" />
                  <path d="m12 19-7-7 7-7" />
                </svg>
                Kembali ke Beranda
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1600px] px-4 py-10 sm:px-6 sm:py-12 lg:px-10 xl:px-12">
        {/* FILTER PERIODE */}
        <section className="rounded-xl border border-[#dfe9e2] bg-white p-5 shadow-[0_4px_16px_rgba(20,70,40,0.04)] sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-[#176b4b]">PERIODE LAPORAN</p>
              <h2 className="mt-2 text-lg font-bold text-[#193b2c]">Pilih periode rekapitulasi</h2>
              <p className="mt-1 text-sm text-[#718078]">Data akan disesuaikan dengan tahun dan bulan yang dipilih.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:min-w-[420px]">
              <label className="text-xs font-semibold text-[#40564a]">
                Tahun
                <select
                  value={selectedYear}
                  onChange={(event) => setSelectedYear(event.target.value)}
                  disabled={availableYears.length === 0}
                  className="mt-2 min-h-11 w-full rounded-lg border border-[#d5e2d8] bg-white px-3 text-sm font-medium text-[#193b2c] outline-none transition focus:border-[#27845d] focus:ring-2 focus:ring-[#27845d]/15 disabled:bg-[#f5f8f5]"
                >
                  {availableYears.length === 0 ? (
                    <option value="">Belum tersedia</option>
                  ) : (
                    availableYears.map((year) => <option key={year} value={year}>{year}</option>)
                  )}
                </select>
              </label>
              <label className="text-xs font-semibold text-[#40564a]">
                Bulan
                <select
                  value={selectedMonth}
                  onChange={(event) => setSelectedMonth(event.target.value)}
                  className="mt-2 min-h-11 w-full rounded-lg border border-[#d5e2d8] bg-white px-3 text-sm font-medium text-[#193b2c] outline-none transition focus:border-[#27845d] focus:ring-2 focus:ring-[#27845d]/15"
                >
                  <option value="semua">Semua bulan</option>
                  {BULAN.map((month, index) => (
                    <option key={month} value={String(index + 1).padStart(2, "0")}>{month}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </section>

        {/* KETERANGAN LAPORAN */}
        {!loading && !error && filteredRecords.length > 0 && (
          <section className="mt-6 rounded-xl border border-[#dfe9e2] bg-[#f7faf7] p-5 sm:p-6">
            <h2 className="text-sm font-bold text-[#193b2c]">Keterangan Laporan</h2>
            <div className="mt-4 grid gap-3 text-xs leading-6 text-[#52675b] sm:grid-cols-2">
              <p>Periode laporan: <strong className="text-[#294b3b]">{periodLabel}</strong></p>
              <p>Jumlah catatan: <strong className="text-[#294b3b]">{filteredRecords.length} pencatatan</strong></p>
              <p>Data terbaru pada periode: <strong className="text-[#294b3b]">{latestDate ? formatTanggal(latestDate) : "-"}</strong></p>
              <p>Sumber informasi: <strong className="text-[#294b3b]">Pencatatan dari lapak yang mengirimkan laporan</strong></p>
            </div>
            <div className="mt-4 border-t border-[#dfe9e2] pt-4 text-xs leading-6 text-[#65786d]">
              Rekapitulasi mengikuti data laporan yang tersedia dari lapak. Lapak yang belum mengirimkan pencatatan pada periode ini tidak menambah angka rekap.
            </div>
          </section>
        )}

        {/* STATUS DATA */}
        {loading ? (
          <div className="mt-6 rounded-xl border border-[#dfe9e2] bg-white p-10 text-center text-sm text-[#65786d]">
            Memuat data laporan...
          </div>
        ) : error ? (
          <div className="mt-6 rounded-xl border border-amber-200 bg-[#fffaf0] p-6">
            <h2 className="font-bold text-[#193b2c]">Data laporan belum dapat dimuat</h2>
            <p className="mt-2 text-sm leading-6 text-[#65786d]">{error}</p>
          </div>
        ) : records.length === 0 ? (
          <div className="mt-6 rounded-xl border border-[#dfe9e2] bg-[#fbfdfb] p-6 text-sm leading-6 text-[#65786d]">
            Belum ada data penimbangan publik yang dapat ditampilkan. Data akan muncul setelah tersedia pada layanan Monitoring.
          </div>
        ) : (
          <>
            {filteredRecords.length === 0 && (
              <div className="mt-6 rounded-xl border border-[#dfe9e2] bg-[#fbfdfb] p-5 text-sm text-[#65786d]">
                Tidak ada pencatatan pada periode yang dipilih. Silakan pilih periode lainnya.
              </div>
            )}

            {/* TABEL REKAPITULASI */}
            <section className="mt-8">
              <div className="mb-4">
                <p className="text-xs font-bold tracking-wider text-[#176b4b]">REKAPITULASI DATA</p>
                <h2 className="mt-2 text-xl font-bold text-[#193b2c]">Rincian Berdasarkan Lapak</h2>
                <p className="mt-1 text-sm text-[#718078]">Berat sampah ditampilkan dalam satuan kilogram (Kg).</p>
              </div>
              <div className="overflow-hidden rounded-xl border border-[#dfe9e2] bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] border-collapse text-left text-sm">
                    <thead className="bg-[#f0f6f2] text-xs font-bold text-[#40564a]">
                      <tr>
                        <th className="px-4 py-4">No.</th>
                        <th className="px-4 py-4">Nama Lapak</th>
                        <th className="px-4 py-4 text-right">Plastik</th>
                        <th className="px-4 py-4 text-right">Kertas</th>
                        <th className="px-4 py-4 text-right">Logam</th>
                        <th className="px-4 py-4 text-right">Kaca</th>
                        <th className="px-4 py-4 text-right">Residu</th>
                        <th className="px-4 py-4 text-right">Lainnya</th>
                        <th className="px-4 py-4 text-right">Total (Kg)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#edf2ee]">
                      {lapakSummary.map((item, index) => (
                        <tr key={item.nama} className="transition hover:bg-[#fbfdfb]">
                          <td className="px-4 py-4 text-[#718078]">{String(index + 1).padStart(2, "0")}</td>
                          <td className="px-4 py-4 font-semibold text-[#294b3b]">{item.nama}</td>
                          <td className="px-4 py-4 text-right text-[#52675b]">{formatAngka(item.plastik)}</td>
                          <td className="px-4 py-4 text-right text-[#52675b]">{formatAngka(item.kertas)}</td>
                          <td className="px-4 py-4 text-right text-[#52675b]">{formatAngka(item.logam)}</td>
                          <td className="px-4 py-4 text-right text-[#52675b]">{formatAngka(item.kaca)}</td>
                          <td className="px-4 py-4 text-right text-[#52675b]">{formatAngka(item.residu)}</td>
                          <td className="px-4 py-4 text-right text-[#52675b]">{formatAngka(item.lainnya)}</td>
                          <td className="px-4 py-4 text-right font-bold text-[#176b4b]">{formatAngka(item.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-[#f7faf7] font-bold text-[#193b2c]">
                      <tr>
                        <td colSpan={2} className="px-4 py-4">Total keseluruhan</td>
                        <td className="px-4 py-4 text-right">{formatAngka(lapakSummary.reduce((sum, item) => sum + item.plastik, 0))}</td>
                        <td className="px-4 py-4 text-right">{formatAngka(lapakSummary.reduce((sum, item) => sum + item.kertas, 0))}</td>
                        <td className="px-4 py-4 text-right">{formatAngka(lapakSummary.reduce((sum, item) => sum + item.logam, 0))}</td>
                        <td className="px-4 py-4 text-right">{formatAngka(lapakSummary.reduce((sum, item) => sum + item.kaca, 0))}</td>
                        <td className="px-4 py-4 text-right">{formatAngka(lapakSummary.reduce((sum, item) => sum + item.residu, 0))}</td>
                        <td className="px-4 py-4 text-right">{formatAngka(lapakSummary.reduce((sum, item) => sum + item.lainnya, 0))}</td>
                        <td className="px-4 py-4 text-right text-[#176b4b]">{formatAngka(totalBerat)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </section>

          </>
        )}
      </div>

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
                <a href="/#beranda" className="transition hover:text-white">
                  Beranda &amp; profil
                </a>

                <a href="/#lapak" className="transition hover:text-white">
                  Direktori lapak
                </a>

                <a href="/#monitoring" className="transition hover:text-white">
                  Grafik
                </a>

                <a href="/#laporan" className="transition hover:text-white">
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
