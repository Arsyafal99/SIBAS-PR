
"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import FormMaterialDinamis from "./FormMaterialDinamis";

const LAPAK = [
  "Bank Sampah Melati",
  "Bank Sampah Suka Bersih",
  "Bank Sampah Gotong Royong",
  "Bank Sampah Alih Buang",
  "Bank Sampah Sumber Rejeki",
  "Bank Sampah Pinran Bersinar",
];

const KATEGORI = [
  { key: "plastik", label: "Plastik" },
  { key: "kertas", label: "Kertas" },
  { key: "logam", label: "Logam" },
  { key: "kaca", label: "Kaca" },
  { key: "residu", label: "Residu" },
  { key: "lainnya", label: "Lainnya" },
] as const;

const IKON_KATEGORI: Record<KategoriKey, string> = {
  plastik: "/images/kategori/sibas-kat-plastik.png",
  kertas: "/images/kategori/sibas-kat-kertas.png",
  logam: "/images/kategori/sibas-kat-logam.png",
  kaca: "/images/kategori/sibas-kat-kaca.png",
  lainnya: "/images/kategori/sibas-kat-lainnya.png",
  residu: "/images/kategori/sibas-kat-residu.png",
};

const WARNA_GRAFIK = [
  "#2563eb", "#f59e0b", "#0d9488", "#8b5cf6", "#e11d48", "#64748b",
  "#16a34a", "#ea580c", "#0891b2", "#a855f7", "#ca8a04", "#475569",
];

type KategoriKey = (typeof KATEGORI)[number]["key"];
type BeratSampah = Record<KategoriKey, string>;
type MenuAdmin = "ringkasan" | "input" | "rekap" | "grafik" | "status";

type DataRekap = {
  nomor: number;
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

type DataDetail = {
  idTransaksi?: string;
  tanggal: string;
  lapak: string;
  namaMaterial: string;
  kategoriGlobal: string;
  berat: number;
  statusMapping?: string;
};

const BERAT_KOSONG: BeratSampah = {
  plastik: "",
  kertas: "",
  logam: "",
  kaca: "",
  lainnya: "",
  residu: "",
};

function formatAngka(nilai: number) {
  return (Number(nilai) || 0).toLocaleString("id-ID", {
    maximumFractionDigits: 3,
  });
}

function formatTanggal(nilai: string) {
  if (!nilai) return "-";

  const tanggal = nilai.slice(0, 10);
  const bagian = tanggal.split("-");

  return bagian.length === 3
    ? `${bagian[2]}/${bagian[1]}/${bagian[0]}`
    : tanggal;
}

// Menyamakan variasi penulisan nama lapak agar pencocokan data konsisten.
function normalisasiNamaLapak(nama: unknown) {
  return String(nama ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("id-ID")
    .replace(/^bank sampah\s+/, "")
    .replace(/rejeki/g, "rezeki");
}

const DAFTAR_BULAN = [
  ["01", "Januari"],
  ["02", "Februari"],
  ["03", "Maret"],
  ["04", "April"],
  ["05", "Mei"],
  ["06", "Juni"],
  ["07", "Juli"],
  ["08", "Agustus"],
  ["09", "September"],
  ["10", "Oktober"],
  ["11", "November"],
  ["12", "Desember"],
];

export default function AdminPage() {
  const [pin, setPin] = useState("");
  const [token, setToken] = useState("");
  const [sudahLogin, setSudahLogin] = useState(false);
  const [statusLapak, setStatusLapak] = useState<Record<string, boolean>>(
    Object.fromEntries(LAPAK.map((nama) => [nama, nama !== "Bank Sampah Alih Buang"]))
  );
  const [menyimpanStatus, setMenyimpanStatus] = useState(false);

  const [menuAktif, setMenuAktif] =
    useState<MenuAdmin>("ringkasan");

  const [tanggal, setTanggal] = useState("");
  const [lapak, setLapak] = useState(LAPAK[0]);
  const [berat, setBerat] =
    useState<BeratSampah>(BERAT_KOSONG);

  const [tahapKonfirmasi, setTahapKonfirmasi] =
    useState(false);

  const [dataRekap, setDataRekap] =
    useState<DataRekap[]>([]);

  const [dataDetail, setDataDetail] =
    useState<DataDetail[]>([]);

  const [filterLapak, setFilterLapak] =
    useState("Semua Lapak");

  const [filterBulan, setFilterBulan] = useState("");
  const [filterTahun, setFilterTahun] = useState("");

  // Periode Ringkasan
  const [periodeBulan, setPeriodeBulan] =
    useState("10");

  const [periodeTahun, setPeriodeTahun] =
    useState("2026");

  // Tahun yang ditampilkan pada Grafik Monitoring
  const [grafikTahun, setGrafikTahun] = useState("2026");
  const [grafikBulanLapak, setGrafikBulanLapak] = useState("semua");

  // Periode unduh laporan Excel
  const [exportMode, setExportMode] = useState<"bulanan" | "tahunan">("bulanan");
  const [exportBulan, setExportBulan] = useState("11");
  const [exportTahun, setExportTahun] = useState("2026");
  const [sedangExport, setSedangExport] = useState(false);

  const [loading, setLoading] = useState(false);
  const [memuatRekap, setMemuatRekap] = useState(false);

  const [pesan, setPesan] = useState("");
  const [berhasil, setBerhasil] = useState(false);

  // Mengisi tanggal setelah komponen dimuat di browser
  useEffect(() => {
    const sekarang = new Date();

    const tahun = sekarang.getFullYear();
    const bulan = String(
      sekarang.getMonth() + 1
    ).padStart(2, "0");

    const hari = String(
      sekarang.getDate()
    ).padStart(2, "0");

    setTanggal(`${tahun}-${bulan}-${hari}`);
    setFilterTahun(String(tahun));
    setExportBulan(bulan);
    setExportTahun(String(tahun));
  }, []);

  const totalBeratInput = Object.values(berat).reduce(
    (total, nilai) => total + (Number(nilai) || 0),
    0
  );

  // Mengirim permintaan ke API Next.js dan menangani respons kosong/non-JSON.
  async function kirimPermintaan(
    data: Record<string, unknown>
  ) {
    const response = await fetch("/api/admin/penimbangan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
      cache: "no-store",
    });

    const responseText = await response.text();

    if (!responseText.trim()) {
      throw new Error(
        `API mengembalikan respons kosong (HTTP ${response.status}). Periksa Apps Script dan API Next.js.`
      );
    }

    let result: any;

    try {
      result = JSON.parse(responseText);
    } catch {
      console.error(
        "Respons API bukan JSON:",
        responseText.slice(0, 500)
      );

      throw new Error(
        `Respons API bukan JSON yang valid (HTTP ${response.status}). Periksa log server.`
      );
    }

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || `Permintaan gagal (HTTP ${response.status}).`
      );
    }

    return result;
  }

  // Membaca status lapak dari sheet Apps Script agar tampilan tidak hanya memakai state lokal.
  async function muatStatusLapak(tokenAktif: string) {
    const result = await kirimPermintaan({ action: "getLapakStatus", token: tokenAktif });
    const daftar = Array.isArray(result.data) ? result.data : [];
    const statusServer: Record<string, boolean> = {};
    LAPAK.forEach((nama) => {
      const namaNormal = normalisasiNamaLapak(nama);
      const item = daftar.find((row: any) => normalisasiNamaLapak(row.lapak) === namaNormal);
      statusServer[nama] = item ? String(item.status).toLowerCase() === "aktif" : nama !== "Bank Sampah Alih Buang";
    });
    setStatusLapak(statusServer);
  }

  // Login Admin
  async function masukAdmin(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setPesan("");
    setBerhasil(false);
    setLoading(true);

    try {
      const result = await kirimPermintaan({
        action: "verifyPin",
        pin,
      });

      if (!result.token) {
        throw new Error(
          "Token sesi tidak diterima."
        );
      }

      await muatStatusLapak(String(result.token));
      setToken(result.token);
      setSudahLogin(true);
      setPin("");
      setMenuAktif("ringkasan");
    } catch (error) {
      setPesan(
        error instanceof Error
          ? error.message
          : "PIN tidak dapat diperiksa. Coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }

  // Mengambil data dari Spreadsheet
  async function muatRekap() {
    if (!token) return;

    setMemuatRekap(true);

    try {
      const result = await kirimPermintaan({
        action: "getData",
        token,
      });

      setDataRekap(
        Array.isArray(result.data)
          ? result.data
          : []
      );

      setDataDetail(
        Array.isArray(result.detail)
          ? result.detail
          : []
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Data penimbangan belum dapat dimuat. Coba muat ulang.";

      setPesan(message);

      if (
        message.toLowerCase().includes("sesi")
      ) {
        keluarAdmin();
      }
    } finally {
      setMemuatRekap(false);
    }
  }

  // Mengambil data setelah Admin berhasil login
  useEffect(() => {
    if (sudahLogin && token) {
      void muatRekap();
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sudahLogin, token]);

  // Data sesuai periode Ringkasan
  const dataPeriode = useMemo(() => {
    return dataRekap.filter((item) => {
      const tanggalData = String(
        item.tanggal || ""
      ).slice(0, 10);

      return (
        tanggalData.slice(5, 7) === periodeBulan &&
        tanggalData.slice(0, 4) === periodeTahun
      );
    });
  }, [dataRekap, periodeBulan, periodeTahun]);

  const lapakSudahAdaData = LAPAK.filter((nama) =>
    dataPeriode.some(
      (item) =>
        normalisasiNamaLapak(item.lapak) ===
        normalisasiNamaLapak(nama)
    )
  );

  const jumlahBelumAdaData =
    LAPAK.length - lapakSudahAdaData.length;

  const totalBeratPeriode = dataPeriode.reduce(
    (total, item) =>
      total + (Number(item.totalBerat) || 0),
    0
  );

  // Filter Rekap Data
  const dataTerfilter = useMemo(() => {
    return dataRekap.filter((item) => {
      const tanggalData = String(
        item.tanggal || ""
      ).slice(0, 10);

      const sesuaiLapak =
        filterLapak === "Semua Lapak" ||
        item.lapak === filterLapak;

      const sesuaiBulan =
        !filterBulan ||
        tanggalData.slice(5, 7) === filterBulan;

      const sesuaiTahun =
        !filterTahun ||
        tanggalData.slice(0, 4) === filterTahun;

      return (
        sesuaiLapak &&
        sesuaiBulan &&
        sesuaiTahun
      );
    });
  }, [
    dataRekap,
    filterLapak,
    filterBulan,
    filterTahun,
  ]);

  const totalRekap = dataTerfilter.reduce(
    (total, item) =>
      total + (Number(item.totalBerat) || 0),
    0
  );

  // Seluruh grafik menggunakan data asli dari Data Keseluruhan
  const dataGrafikTahun = useMemo(
    () =>
      dataRekap.filter(
        (item) => String(item.tanggal || "").slice(0, 4) === grafikTahun
      ),
    [dataRekap, grafikTahun]
  );

  const grafikBulanan = useMemo(
    () =>
      DAFTAR_BULAN.map(([kode, nama]) => ({
        kode,
        nama,
        total: dataGrafikTahun
          .filter((item) => String(item.tanggal || "").slice(5, 7) === kode)
          .reduce((total, item) => total + (Number(item.totalBerat) || 0), 0),
      })),
    [dataGrafikTahun]
  );

  const grafikLapak = useMemo(() => {
    const dataLapakPeriode = dataGrafikTahun.filter((item) => {
      const bulanData = String(item.tanggal || "").slice(5, 7);
      return grafikBulanLapak === "semua" || bulanData === grafikBulanLapak;
    });

    return LAPAK.map((nama) => ({
      nama,
      total: dataLapakPeriode
        .filter(
          (item) =>
            normalisasiNamaLapak(item.lapak) ===
            normalisasiNamaLapak(nama)
        )
        .reduce((total, item) => total + (Number(item.totalBerat) || 0), 0),
    }));
  }, [dataGrafikTahun, grafikBulanLapak]);

  const grafikKategori = useMemo(
    () =>
      KATEGORI.map((kategori) => ({
        ...kategori,
        total: dataGrafikTahun.reduce(
          (total, item) => total + (Number(item[kategori.key]) || 0),
          0
        ),
      })),
    [dataGrafikTahun]
  );

  const grafikTahunan = useMemo(
    () =>
      [2026, 2027, 2028, 2029, 2030].map((tahun) => ({
        tahun: String(tahun),
        total: dataRekap
          .filter((item) => String(item.tanggal || "").slice(0, 4) === String(tahun))
          .reduce((total, item) => total + (Number(item.totalBerat) || 0), 0),
      })),
    [dataRekap]
  );

  const totalGrafikTahun = dataGrafikTahun.reduce(
    (total, item) => total + (Number(item.totalBerat) || 0),
    0
  );

  // Analisis perubahan bulan ke bulan: hanya membandingkan pasangan bulan
  // yang keduanya memiliki data, agar bulan kosong tidak dianggap penurunan.
  const analisisPerubahanBulanan = useMemo(() => {
    const tersedia = grafikBulanan.filter((item) => item.total > 0);
    const tertinggi = tersedia.length
      ? tersedia.reduce((best, item) => item.total > best.total ? item : best)
      : null;
    const terendah = tersedia.length
      ? tersedia.reduce((best, item) => item.total < best.total ? item : best)
      : null;

    const perubahan = grafikBulanan.slice(1).map((item, index) => {
      const sebelumnya = grafikBulanan[index];
      return {
        dari: sebelumnya,
        ke: item,
        selisih: item.total - sebelumnya.total,
        persen: sebelumnya.total > 0
          ? ((item.total - sebelumnya.total) / sebelumnya.total) * 100
          : null,
      };
    }).filter((item) => item.dari.total > 0 && item.ke.total > 0);

    const peningkatan = perubahan.filter((item) => item.selisih > 0)
      .reduce((best, item) => !best || item.selisih > best.selisih ? item : best, null as (typeof perubahan)[number] | null);
    const penurunan = perubahan.filter((item) => item.selisih < 0)
      .reduce((best, item) => !best || item.selisih < best.selisih ? item : best, null as (typeof perubahan)[number] | null);

    return { tertinggi, terendah, peningkatan, penurunan };
  }, [grafikBulanan]);

  const formatKgAdmin = (nilai: number) =>
    `${nilai.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kg`;
  const formatPersenAdmin = (nilai: number | null) =>
    nilai === null ? "—" : `${nilai > 0 ? "+" : ""}${nilai.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
  const maksimumBulanan = Math.max(...grafikBulanan.map((item) => item.total), 1);
  const maksimumLapak = Math.max(...grafikLapak.map((item) => item.total), 1);
  const maksimumKategori = Math.max(...grafikKategori.map((item) => item.total), 1);
  const maksimumTahunan = Math.max(...grafikTahunan.map((item) => item.total), 1);

  // Membuat laporan Excel bulanan atau tahunan dengan struktur 7 sheet.
  async function unduhLaporanExcel() {
    if (sedangExport) return;

    const bulanDipilih = exportBulan;
    const tahunDipilih = exportTahun.trim();
    if ((exportMode === "bulanan" && !bulanDipilih) || !/^\d{4}$/.test(tahunDipilih)) {
      setPesan("Pilih periode laporan dan masukkan tahun yang benar.");
      setBerhasil(false);
      return;
    }

    setSedangExport(true);
    setPesan("");
    setBerhasil(false);

    try {
      const result = await kirimPermintaan({ action: "getRawData", token });
      if (!result?.success) {
        throw new Error(result?.message || "Data transaksi gagal diambil dari server.");
      }

      const dataRaw = Array.isArray(result.data) ? result.data : [];
      const dataPeriode = dataRaw.filter((item: any) => {
        const tanggalData = String(item.tanggal || "").slice(0, 10);
        const tahunData = tanggalData.slice(0, 4);
        const bulanData = tanggalData.slice(5, 7);
        return tahunData === tahunDipilih &&
          (exportMode === "tahunan" || bulanData === bulanDipilih);
      });

      // Perilaku laporan bulanan dipertahankan: periode tanpa transaksi memberi pesan.
      if (exportMode === "bulanan" && dataPeriode.length === 0) {
        setPesan("Tidak ada data penimbangan pada bulan dan tahun yang dipilih.");
        setBerhasil(false);
        return;
      }

      const ExcelJS = (await import("exceljs")).default;
      const workbook = new ExcelJS.Workbook();
      workbook.creator = "SIBAS-PR - Kelurahan Pinang Ranti";
      workbook.subject = "Laporan Penimbangan Bank Sampah";
      workbook.title = `Laporan Penimbangan ${exportMode === "tahunan" ? tahunDipilih : `${bulanDipilih}-${tahunDipilih}`}`;
      workbook.company = "Kelurahan Pinang Ranti";
      workbook.created = new Date();

      const namaBulan = DAFTAR_BULAN.find(([kode]) => kode === bulanDipilih)?.[1] || bulanDipilih;
      const periode = exportMode === "tahunan" ? `TAHUN ${tahunDipilih}` : `${namaBulan.toUpperCase()} ${tahunDipilih}`;
      const bulanKeys = DAFTAR_BULAN.map(([kode]) => kode);
      const bulanLabels = DAFTAR_BULAN.map(([, label]) => label);

      function kategoriGlobal(item: any) {
        const kategori = String(item.kategoriGlobal || item.kategori || "").trim();
        return kategori || "Belum Terpetakan";
      }

      function buatSheetLaporan(namaSheet: string, transaksi: any[]) {
        const sheet = workbook.addWorksheet(namaSheet.slice(0, 31));
        const rekap = new Map<string, { material: string; kategori: string; bulanan: Record<string, number>; total: number }>();

        transaksi.forEach((item: any) => {
          const material = String(item.namaMaterial || "").trim() || "Material tidak tercatat";
          const kategori = kategoriGlobal(item);
          const tanggalData = String(item.tanggal || "").slice(0, 10);
          const bulan = tanggalData.slice(5, 7);
          const berat = Number(item.berat) || 0;
          if (berat <= 0) return;

          // Kelompokkan berdasarkan Material Asli dan Kategori Global agar mapping tidak hilang.
          const key = `${material.toLocaleLowerCase("id-ID")}||${kategori.toLocaleLowerCase("id-ID")}`;
          if (!rekap.has(key)) {
            rekap.set(key, { material, kategori, bulanan: Object.fromEntries(bulanKeys.map((kode) => [kode, 0])), total: 0 });
          }
          const itemRekap = rekap.get(key)!;
          if (bulanKeys.includes(bulan)) itemRekap.bulanan[bulan] += berat;
          itemRekap.total += berat;
        });

        const materialSorted = Array.from(rekap.values()).sort((a, b) =>
          a.material.localeCompare(b.material, "id") || a.kategori.localeCompare(b.kategori, "id")
        );
        const jumlahKolom = exportMode === "tahunan" ? 16 : 4;
        const kolomTerakhir = exportMode === "tahunan" ? "P" : "D";

        sheet.mergeCells(`A1:${kolomTerakhir}1`);
        sheet.getCell("A1").value = "LAPORAN PENIMBANGAN BANK SAMPAH";
        sheet.mergeCells(`A2:${kolomTerakhir}2`);
        sheet.getCell("A2").value = "SIBAS-PR | KELURAHAN PINANG RANTI";
        sheet.mergeCells(`A3:${kolomTerakhir}3`);
        sheet.getCell("A3").value = `PERIODE ${periode}`;
        ["A1", "A2", "A3"].forEach((addr) => {
          const cell = sheet.getCell(addr);
          cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
          cell.font = { name: "Arial", bold: true, size: addr === "A1" ? 13 : 12, color: { argb: "FF193B2C" } };
        });
        sheet.getRow(1).height = 32;
        sheet.getRow(2).height = 27;
        sheet.getRow(3).height = 27;

        const header = exportMode === "tahunan"
          ? ["NO", "MATERIAL ASLI", "KATEGORI GLOBAL", ...bulanLabels.map((label) => label.toUpperCase()), "TOTAL (Kg)"]
          : ["NO", "MATERIAL ASLI", "KATEGORI GLOBAL", "BERAT (Kg)"];
        sheet.getRow(5).values = header;
        sheet.getRow(5).height = 34;
        sheet.getRow(5).eachCell((cell) => {
          cell.font = { name: "Arial", bold: true, size: 9, color: { argb: "FF193B2C" } };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEAF5EE" } };
          cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        });

        const totalBulanan = Object.fromEntries(bulanKeys.map((kode) => [kode, 0])) as Record<string, number>;
        let totalKeseluruhan = 0;
        materialSorted.forEach((item, index) => {
          const row = 6 + index;
          const nilaiBulanan = bulanKeys.map((kode) => item.bulanan[kode] || 0);
          const values = exportMode === "tahunan"
            ? [index + 1, item.material, item.kategori, ...nilaiBulanan, item.total]
            : [index + 1, item.material, item.kategori, item.total];
          sheet.getRow(row).values = values;
          sheet.getCell(row, 1).alignment = { horizontal: "center", vertical: "middle" };
          for (let col = exportMode === "tahunan" ? 4 : 4; col <= jumlahKolom; col++) {
            sheet.getCell(row, col).numFmt = "#,##0.###";
            sheet.getCell(row, col).alignment = { horizontal: "right", vertical: "middle" };
          }
          bulanKeys.forEach((kode) => { totalBulanan[kode] += item.bulanan[kode] || 0; });
          totalKeseluruhan += item.total;
        });

        const rowTotal = 6 + materialSorted.length;
        const totalValues = exportMode === "tahunan"
          ? ["", "TOTAL", "", ...bulanKeys.map((kode) => totalBulanan[kode]), totalKeseluruhan]
          : ["", "TOTAL", "", totalKeseluruhan];
        sheet.getRow(rowTotal).values = totalValues;
        sheet.getRow(rowTotal).eachCell((cell, colNumber) => {
          cell.font = { name: "Arial", bold: true, size: 10 };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEAF5EE" } };
          // Format numerik dengan pemisah ribuan dan desimal.
          // Excel akan menampilkan mengikuti regional Indonesia: 1.234,6
          if (colNumber >= 4 && colNumber <= jumlahKolom) {
            cell.numFmt = "#,##0.###";
            cell.alignment = { horizontal: "right", vertical: "middle" };
          }
        });

        const lastRow = Math.max(rowTotal, 5);
        for (let row = 5; row <= lastRow; row++) {
          for (let col = 1; col <= jumlahKolom; col++) {
            sheet.getCell(row, col).border = {
              top: { style: "thin", color: { argb: "FFB7C9BC" } },
              left: { style: "thin", color: { argb: "FFB7C9BC" } },
              bottom: { style: "thin", color: { argb: "FFB7C9BC" } },
              right: { style: "thin", color: { argb: "FFB7C9BC" } },
            };
          }
        }
        sheet.getColumn(1).width = 7;
        sheet.getColumn(2).width = 30;
        sheet.getColumn(3).width = 20;
        if (exportMode === "tahunan") {
          for (let col = 4; col <= 15; col++) sheet.getColumn(col).width = 12;
          sheet.getColumn(16).width = 15;
        } else {
          sheet.getColumn(4).width = 18;
        }
        sheet.views = [{ state: "normal", showGridLines: false }];
        sheet.pageSetup = {
          orientation: exportMode === "tahunan" ? "landscape" : "portrait",
          fitToPage: true,
          fitToWidth: 1,
          fitToHeight: 0,
          paperSize: 9,
          margins: { left: 0.4, right: 0.4, top: 0.55, bottom: 0.55, header: 0.25, footer: 0.25 },
        };
        sheet.pageSetup.printArea = `A1:${kolomTerakhir}${lastRow}`;
        sheet.pageSetup.horizontalCentered = true;
        sheet.pageSetup.verticalCentered = false;
        sheet.pageSetup.printTitlesRow = "1:5";
        for (let row = 6; row <= rowTotal; row++) {
          sheet.getRow(row).height = 20;
          sheet.getCell(row, 2).alignment = { vertical: "middle", wrapText: true };
          sheet.getCell(row, 3).alignment = { vertical: "middle", wrapText: true };
        }
        sheet.getRow(rowTotal).height = 22;
      }

      buatSheetLaporan("Data Keseluruhan Kelurahan", dataPeriode);
      for (const namaLapak of LAPAK) {
        const transaksiLapak = dataPeriode.filter((item: any) =>
          normalisasiNamaLapak(item.lapak) === normalisasiNamaLapak(namaLapak)
        );
        buatSheetLaporan(namaLapak.replace(/^Bank Sampah /, "Lapak "), transaksiLapak);
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const tautan = document.createElement("a");
      tautan.href = url;
      tautan.download = exportMode === "tahunan"
        ? `Laporan_Penimbangan_SIBAS_PR_Pinang_Ranti_Tahunan_${tahunDipilih}.xlsx`
        : `Laporan_Penimbangan_SIBAS_PR_Pinang_Ranti_${bulanDipilih}_${tahunDipilih}.xlsx`;
      document.body.appendChild(tautan);
      tautan.click();
      tautan.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBerhasil(true);
      setPesan(exportMode === "tahunan"
        ? `Laporan tahunan ${tahunDipilih} berhasil dibuat dengan 7 sheet. Bulan tanpa data berisi 0, tanpa transaksi tambahan.`
        : `Laporan Excel ${namaBulan} ${tahunDipilih} berhasil dibuat dengan 7 sheet.`);
    } catch (error) {
      console.error("Gagal membuat laporan Excel:", error);
      setBerhasil(false);
      setPesan(error instanceof Error ? error.message : "Gagal membuat Excel. Coba lagi.");
    } finally {
      setSedangExport(false);
    }
  }

  // Mengubah berat kategori
  function ubahBerat(
    key: KategoriKey,
    value: string
  ) {
    setBerat((sebelumnya) => ({
      ...sebelumnya,
      [key]: value,
    }));

    setPesan("");
  }

  // Memeriksa data sebelum konfirmasi
  function periksaData(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setPesan("");
    setBerhasil(false);

    if (!tanggal) {
      setPesan(
        "Tanggal penimbangan belum diisi."
      );
      return;
    }

    for (const item of KATEGORI) {
      const nilai = berat[item.key];

      if (nilai.trim() === "") continue;

      const angka = Number(nilai);

      if (!Number.isFinite(angka) || angka < 0) {
        setPesan(
          `Nilai berat ${item.label} harus berupa angka nol atau lebih.`
        );
        return;
      }
    }

    if (totalBeratInput <= 0) {
      setPesan(
        "Masukkan berat pada setidaknya satu kategori sampah."
      );
      return;
    }

    setTahapKonfirmasi(true);
  }

  // Menyimpan data setelah dikonfirmasi
  async function simpanData() {
    if (!tahapKonfirmasi || loading) return;

    setPesan("");
    setBerhasil(false);
    setLoading(true);

    try {
      const result = await kirimPermintaan({
        action: "saveData",
        token,
        tanggal,
        lapak,
        plastik: Number(berat.plastik) || 0,
        kertas: Number(berat.kertas) || 0,
        logam: Number(berat.logam) || 0,
        kaca: Number(berat.kaca) || 0,
        lainnya: Number(berat.lainnya) || 0,
        residu: Number(berat.residu) || 0,
      });

      setBerhasil(true);

      setPesan(
        `Data ${result.lapak} berhasil disimpan. Total ${formatAngka(
          Number(result.totalBerat)
        )} kg.`
      );

      setBerat(BERAT_KOSONG);
      setTahapKonfirmasi(false);

      // Perbarui ringkasan dan rekap setelah penyimpanan
      await muatRekap();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Data belum berhasil disimpan. Coba lagi.";

      setPesan(message);

      if (
        message.toLowerCase().includes("sesi")
      ) {
        keluarAdmin();
      }
    } finally {
      setLoading(false);
    }
  }

  // Kembali ke formulir tanpa menghapus input
  function kembaliKeFormulir() {
    setTahapKonfirmasi(false);
    setPesan("");
    setBerhasil(false);
  }

  // Keluar dari halaman Admin dan cabut token di Apps Script
  async function keluarAdmin() {
    const tokenAktif = token;

    // Bersihkan tampilan lokal terlebih dahulu agar sesi langsung tertutup.
    setToken("");
    setPin("");
    setSudahLogin(false);
    setTahapKonfirmasi(false);
    setMenuAktif("ringkasan");
    setPesan("");
    setBerhasil(false);
    setBerat(BERAT_KOSONG);
    setDataRekap([]);
    setDataDetail([]);

    // Cabut token di server. Jika token sudah kedaluwarsa,
    // sesi lokal tetap ditutup dan tidak perlu menghalangi logout.
    if (tokenAktif) {
      try {
        await fetch("/api/admin/penimbangan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "logout",
            token: tokenAktif,
          }),
          cache: "no-store",
        });
      } catch (error) {
        console.error("Gagal mencabut token admin:", error);
      }
    }
  }

  const tombolMenu =
    "w-full rounded-xl px-4 py-3 text-left text-sm font-semibold transition";

  const tombolAktif =
    "bg-[#176b4b] text-white shadow-[0_8px_18px_rgba(23,107,75,0.16)]";

  const tombolNonaktif =
    "border border-transparent bg-transparent text-[#416052] hover:border-[#dfe9e2] hover:bg-[#f3f8f4]";

  return (
    <main className="admin-content min-h-screen bg-[#f4f7f4] px-3 py-5 text-[#193b2c] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-[1440px]">
        {/* HALAMAN LOGIN */}
        {!sudahLogin ? (
          <section
            className="admin-login-bg fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden overflow-y-auto px-4 py-6 sm:px-6"
          >
            {/* Overlay lembut */}
            <div className="absolute inset-0 bg-white/10" />

            {/* Konten Login */}
            <div className="relative z-10 mx-auto w-full max-w-[420px]">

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

              {/* Card Login */}
              <div className="overflow-hidden rounded-[24px] border border-white/80 bg-white/95 p-6 shadow-[0_20px_50px_rgba(20,80,50,0.14)] backdrop-blur-sm sm:p-8">

                {/* Logo */}
                <div className="flex flex-col items-center">
                  <a href="/" aria-label="SIBAS PR Beranda">
                    <img
                      src="/images/sibas-logo-clean.png"
                      alt="SIBAS PR Kelurahan Pinang Ranti"
                      className="h-auto w-full max-w-[240px] object-contain"
                    />
                  </a>

                  {/* Identitas */}
                  <p className="mt-2 text-center text-sm font-medium tracking-wide text-[#587366]">
                    Sistem Informasi Bank Sampah
                  </p>
                </div>

                {/* Garis Pemisah */}
                <div className="relative my-6 h-[2px] w-full rounded-full bg-[#dce9e1]">
                  <div className="absolute left-1/2 top-0 h-full w-20 -translate-x-1/2 rounded-full bg-[#27834f]" />
                </div>

                {/* Judul */}
                <div className="mb-6 text-center">
                  <h1 className="text-2xl font-bold tracking-tight text-[#124b36] sm:text-3xl">
                    Selamat Datang
                  </h1>

                  <p className="mt-2 text-sm leading-relaxed text-gray-600">
                    Masuk ke sistem pengelolaan Bank Sampah Anorganik.
                  </p>
                </div>

                {/* Form Login */}
                <form onSubmit={masukAdmin} className="space-y-4">

                  {/* Label PIN */}
                  <label
                    htmlFor="pin"
                    className="block text-sm font-semibold text-[#175b3c]"
                  >
                    PIN Akses
                  </label>

                  {/* Input PIN */}
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[#23774c]">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="21"
                        height="21"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="3" y="11" width="18" height="11" rx="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        <path d="M12 15v3" />
                      </svg>
                    </div>

                    <input
                      id="pin"
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      value={pin}
                      onChange={(event) => setPin(event.target.value)}
                      placeholder="Masukkan PIN"
                      required
                      className="w-full rounded-xl border border-[#b8d4c3] bg-white py-3.5 pl-12 pr-4 text-base text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#23774c] focus:ring-4 focus:ring-[#23774c]/10"
                    />
                  </div>

                  {/* Pesan */}
                  {pesan && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                      {pesan}
                    </div>
                  )}

                  {/* Tombol Masuk */}
                  <button
                    type="submit"
                    disabled={loading || !pin.trim()}
                    className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#14663f] to-[#18804c] py-3.5 text-base font-semibold text-white shadow-sm transition duration-200 hover:from-[#105735] hover:to-[#146b40] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      "Memeriksa PIN..."
                    ) : (
                      <>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="22"
                          height="22"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                          <path d="M10 17l5-5-5-5" />
                          <path d="M15 12H3" />
                        </svg>
                        Masuk
                      </>
                    )}
                  </button>
                </form>

              </div>
            </div>
          </section>
        ) : (
          <>

            {/* HEADER DASHBOARD ADMIN */}
            <div className="mb-5 rounded-xl border border-[#e1eae3] bg-white px-5 py-4 shadow-[0_4px_16px_rgba(20,70,40,0.04)] sm:px-7 sm:py-5">
              <div className="flex items-center justify-between gap-4">
                <a
                  href="/"
                  aria-label="SIBAS PR - Beranda"
                  className="inline-flex shrink-0 items-center"
                >
                  <img
                    src="/images/sibas-logo-clean.png"
                    alt="Logo SIBAS PR"
                    className="h-auto w-[165px] object-contain sm:w-[190px]"
                  />
                </a>

                <button
                  type="button"
                  onClick={() => window.location.href = "/"}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 sm:px-5"
                >
                  Keluar
                </button>
              </div>

              <div className="my-4 border-t border-[#e1eae3]" />

              <div>
                <p className="text-sm font-bold text-[#176b4b] sm:text-base">
                  Dashboard Pengelolaan
                </p>

                <p className="mt-1 text-xs text-[#718078] sm:text-sm">
                  Sesi aktif selama maksimal 6 jam.
                </p>
              </div>
            </div>


            <div className="grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)] lg:items-start">
              <aside className="rounded-2xl border border-[#e1eae3] bg-white p-3 shadow-[0_8px_28px_rgba(20,70,40,0.04)] lg:sticky lg:top-5">
                <p className="px-3 pb-3 pt-2 text-[10px] font-bold tracking-[0.16em] text-[#819187]">MENU PENGELOLAAN</p>
                {/* NAVIGASI ADMIN */}
                <nav className="grid grid-cols-2 gap-2 lg:flex lg:flex-col">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuAktif("ringkasan");
                      setPesan("");
                    }}
                    className={`${tombolMenu} ${menuAktif === "ringkasan"
                      ? tombolAktif
                      : tombolNonaktif
                      }`}
                  >
                    Ringkasan
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuAktif("input");
                      setPesan("");
                    }}
                    className={`${tombolMenu} ${menuAktif === "input"
                      ? tombolAktif
                      : tombolNonaktif
                      }`}
                  >
                    Input Penimbangan
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuAktif("rekap");
                      setPesan("");
                    }}
                    className={`${tombolMenu} ${menuAktif === "rekap"
                      ? tombolAktif
                      : tombolNonaktif
                      }`}
                  >
                    Rekap Data
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuAktif("grafik");
                      setPesan("");
                    }}
                    className={`${tombolMenu} ${menuAktif === "grafik"
                      ? tombolAktif
                      : tombolNonaktif
                      }`}
                  >
                    Grafik
                  </button>
                  <button
                    onClick={() => { setMenuAktif("status"); setPesan(""); }}
                    className={`${tombolMenu} ${menuAktif === "status" ? tombolAktif : tombolNonaktif}`}
                  >
                    Status Lapak
                  </button>
                </nav>
              </aside>
              <div className="min-w-0">
                {/* NOTIFIKASI */}
                {pesan && (
                  <div
                    role={berhasil ? "status" : "alert"}
                    className={`mb-5 flex items-start gap-3 rounded-xl border p-4 ${berhasil
                      ? "border-green-200 bg-green-50 text-green-800"
                      : "border-red-200 bg-red-50 text-red-800"
                      }`}
                  >
                    {berhasil ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="mt-0.5 h-6 w-6 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <path d="m8 12 3 3 5-6" />
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="mt-0.5 h-6 w-6 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 8v4" />
                        <path d="M12 16h.01" />
                      </svg>
                    )}

                    <div>
                      <p className="font-bold">
                        {berhasil
                          ? "Data Penimbangan Berhasil Disimpan"
                          : "Penyimpanan Gagal"}
                      </p>

                      <p className="mt-1 text-sm leading-6">
                        {pesan}
                      </p>

                      {berhasil && (
                        <p className="mt-2 text-xs font-medium">
                          Data telah tersimpan dan rekapitulasi sedang diperbarui.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* PENGATURAN STATUS LAPAK */}
                {menuAktif === "status" && (
                  <section className="space-y-5">
                    <div className="rounded-xl border border-[#dfe9e2] bg-white p-6 shadow-sm">
                      <h2 className="text-lg font-bold">Pengaturan Status Lapak</h2>
                      <p className="mt-2 text-sm text-[#718078]">
                        Aktifkan atau nonaktifkan lapak. Status disimpan di Apps Script dan digunakan sebagai acuan input Operator. Lapak nonaktif tidak menerima input baru, tetapi data historisnya tetap tersedia di rekap dan grafik.
                      </p>
                      <div className="mt-5 space-y-3">
                        {LAPAK.map((nama) => (
                          <div key={nama} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dfe9e2] p-4">
                            <div>
                              <p className="font-semibold">{nama}</p>
                              <p className={`mt-1 text-xs font-semibold ${statusLapak[nama] ? "text-green-700" : "text-red-700"}`}>
                                {statusLapak[nama] ? "Aktif" : "Nonaktif"}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setStatusLapak((prev) => ({ ...prev, [nama]: !prev[nama] }))}
                              className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${statusLapak[nama] ? "bg-red-600 hover:bg-red-700" : "bg-green-700 hover:bg-green-800"}`}
                            >
                              {statusLapak[nama] ? "Nonaktifkan Lapak" : "Aktifkan Lapak"}
                            </button>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={menyimpanStatus}
                        onClick={async () => {
                          setMenyimpanStatus(true);
                          setPesan("");
                          try {
                            for (const nama of LAPAK) {
                              await kirimPermintaan({
                                action: "updateLapakStatus",
                                token,
                                lapak: normalisasiNamaLapak(nama) === "pinran bersinar" ? "Pinran Bersinar" : nama.replace(/^Bank Sampah /, ""),
                                status: statusLapak[nama] ? "Aktif" : "Nonaktif",
                              });
                            }
                            await muatStatusLapak(token);
                            setBerhasil(true);
                            setPesan("Status keenam lapak berhasil disimpan ke sheet Status Lapak Apps Script.");
                          } catch (error) {
                            setBerhasil(false);
                            setPesan(error instanceof Error ? error.message : "Status gagal disimpan.");
                          } finally {
                            setMenyimpanStatus(false);
                          }
                        }}
                        className="mt-5 rounded-xl bg-[#176b4b] px-5 py-3 font-semibold text-white disabled:opacity-60"
                      >
                        {menyimpanStatus ? "Menyimpan..." : "Simpan Status Lapak"}
                      </button>
                    </div>
                  </section>
                )}

                {/* RINGKASAN ADMIN */}
                {menuAktif === "ringkasan" && (
                  <section className="space-y-5">

                    <div className="rounded-xl border border-[#dfe9e2] bg-white p-6 shadow-sm">
                      <h2 className="text-lg font-bold">
                        Ringkasan Penimbangan
                      </h2>

                      <p className="mt-2 text-sm text-[#718078]">
                        Data berdasarkan pencatatan yang telah
                        diterima Kelurahan.
                      </p>

                      <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            className="mb-2 block text-sm font-semibold"
                            htmlFor="periodeBulan"
                          >
                            Bulan
                          </label>

                          <select
                            id="periodeBulan"
                            value={periodeBulan}
                            onChange={(event) =>
                              setPeriodeBulan(event.target.value)
                            }
                            className="min-h-11 w-full rounded-lg border border-[#cbd9ce] bg-white px-3 text-sm"
                          >
                            {DAFTAR_BULAN.map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            className="mb-2 block text-sm font-semibold"
                            htmlFor="periodeTahun"
                          >
                            Tahun
                          </label>

                          <input
                            id="periodeTahun"
                            type="number"
                            min="2020"
                            max="2100"
                            value={periodeTahun}
                            onChange={(event) =>
                              setPeriodeTahun(event.target.value)
                            }
                            className="min-h-11 w-full rounded-lg border border-[#cbd9ce] px-3 text-sm"
                          />
                        </div>
                      </div>
                    </div>

                    {/* KARTU STATISTIK */}
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <div className="rounded-xl border border-[#dfe9e2] bg-white p-5">
                        <p className="text-sm text-[#718078]">
                          Jumlah Lapak
                        </p>

                        <p className="mt-2 text-3xl font-bold text-[#176b4b]">
                          6
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#dfe9e2] bg-white p-5">
                        <p className="text-sm text-[#718078]">
                          Sudah Ada Data
                        </p>

                        <p className="mt-2 text-3xl font-bold text-[#176b4b]">
                          {lapakSudahAdaData.length}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#dfe9e2] bg-white p-5">
                        <p className="text-sm text-[#718078]">
                          Belum Ada Data
                        </p>

                        <p className="mt-2 text-3xl font-bold text-[#176b4b]">
                          {jumlahBelumAdaData}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#dfe9e2] bg-white p-5">
                        <p className="text-sm text-[#718078]">
                          Jumlah Catatan Penimbangan
                        </p>

                        <p className="mt-2 text-3xl font-bold text-[#176b4b]">
                          {dataPeriode.length.toLocaleString("id-ID")}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#dfe9e2] bg-white p-5 sm:col-span-2">
                        <p className="text-sm text-[#718078]">
                          Total Berat Sampah
                        </p>

                        <p className="mt-2 text-3xl font-bold text-[#176b4b]">
                          {formatAngka(totalBeratPeriode)} Kg
                        </p>
                      </div>
                    </div>

                    {/* STATUS PENCATATAN LAPAK */}
                    <div className="rounded-xl border border-[#dfe9e2] bg-white p-6">
                      <h3 className="font-bold">
                        Status Pencatatan Lapak
                      </h3>

                      <p className="mt-1 text-sm text-[#718078]">
                        Periode {periodeBulan}/{periodeTahun}
                      </p>

                      <div className="mt-4 space-y-3">
                        {LAPAK.map((nama) => {
                          const adaData =
                            lapakSudahAdaData.includes(nama);

                          return (
                            <div
                              key={nama}
                              className="flex flex-col gap-2 rounded-lg bg-[#f5f8f5] p-4 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <span className="text-sm font-semibold">
                                {nama}
                              </span>

                              <span
                                className={`text-sm font-semibold ${!statusLapak[nama] ? "text-red-700" : adaData ? "text-[#176b4b]" : "text-[#9a6b25]"}`}
                              >
                                {!statusLapak[nama] ? "Nonaktif" : adaData ? "Sudah Ada Data" : "Belum Ada Data"}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <p className="mt-4 text-xs leading-5 text-[#718078]">
                        Status hanya menunjukkan data yang sudah
                        diterima dan dicatat oleh Kelurahan.
                        Belum ada data bukan berarti lapak tidak
                        aktif atau tidak melakukan penimbangan.
                      </p>
                    </div>

                    {memuatRekap && (
                      <p className="text-center text-sm text-[#718078]">
                        Sedang memperbarui data monitoring...
                      </p>
                    )}
                  </section>
                )}

                {/* INPUT PENIMBANGAN */}
                {menuAktif === "input" && (
                  <section className="space-y-6">
                    <section className="rounded-xl border border-[#dfe9e2] bg-white p-5 shadow-sm sm:p-7">
                      <h2 className="text-lg font-bold">Informasi Penimbangan</h2>
                      <p className="mt-1 text-sm text-[#718078]">Lengkapi tanggal dan pilih bank sampah yang melaporkan data.</p>
                      <div className="mt-6 grid gap-5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="tanggal" className="mb-2 block text-sm font-semibold">Tanggal Penimbangan</label>
                          <input id="tanggal" type="date" value={tanggal} onChange={(event) => setTanggal(event.target.value)} required className="min-h-12 w-full rounded-lg border border-[#cbd9ce] px-4 text-sm outline-none focus:border-[#176b4b]" />
                        </div>
                        <div>
                          <label htmlFor="lapak" className="mb-2 block text-sm font-semibold">Nama Bank Sampah</label>
                          <select id="lapak" value={lapak} onChange={(event) => setLapak(event.target.value)} className="min-h-12 w-full rounded-lg border border-[#cbd9ce] bg-white px-4 text-sm outline-none focus:border-[#176b4b]">
                            {LAPAK.map((nama) => <option key={nama} value={nama} disabled={!statusLapak[nama]}>{nama}{!statusLapak[nama] ? " (Nonaktif)" : ""}</option>)}
                          </select>
                          <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">Lapak yang berstatus nonaktif tidak dapat dipilih untuk input penimbangan.</p>
                        </div>
                      </div>
                    </section>
                    <section className="rounded-xl border border-[#dfe9e2] bg-white p-5 shadow-sm sm:p-7">
                      <h2 className="text-lg font-bold">Input Material Penimbangan</h2>
                      <p className="mt-1 text-sm leading-6 text-[#718078]">Masukkan nama material sesuai pencatatan lapak beserta beratnya. Tambahkan baris jika terdapat material lainnya.</p>
                      <div className="mt-6"><FormMaterialDinamis lapak={lapak} tanggal={tanggal} token={token} onSukses={() => { void muatRekap(); }} /></div>
                    </section>
                                        <section className="rounded-xl border border-[#dfe9e2] bg-white p-5 shadow-sm sm:p-7">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h2 className="text-lg font-bold">Riwayat Input Penimbangan</h2>
                          <p className="mt-1 text-sm text-[#718078]">
                            Setiap material ditampilkan satu baris dengan nama asli dan kategori hasil mapping.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={muatRekap}
                          disabled={memuatRekap}
                          className="rounded-lg border border-[#cbd9ce] px-4 py-2 text-sm font-semibold text-[#176b4b] hover:bg-[#f5f8f5] disabled:opacity-60"
                        >
                          {memuatRekap ? "Memuat..." : "Perbarui Riwayat"}
                        </button>
                      </div>

                      {memuatRekap ? (
                        <p className="mt-5 text-sm text-[#718078]">Memuat riwayat input...</p>
                      ) : dataDetail.length === 0 ? (
                        <p className="mt-5 rounded-lg bg-[#f5f8f5] p-4 text-sm text-[#718078]">
                          Belum ada detail transaksi material yang diterima dari Apps Script.
                        </p>
                      ) : (
                        <div className="mt-5 overflow-x-auto rounded-lg border border-[#dfe9e2]">
                          <table className="min-w-[720px] w-full text-sm">
                            <thead className="bg-[#176b4b] text-white">
                              <tr>
                                <th className="px-3 py-3 text-left">Tanggal</th>
                                <th className="px-3 py-3 text-left">Nama Lapak</th>
                                <th className="px-3 py-3 text-left">Material Asli</th>
                                <th className="px-3 py-3 text-left">Kategori Global</th>
                                <th className="px-3 py-3 text-right">Berat (Kg)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {[...dataDetail]
                                .sort((a, b) =>
                                  String(b.tanggal || "").localeCompare(String(a.tanggal || "")) ||
                                  String(b.idTransaksi || "").localeCompare(String(a.idTransaksi || ""))
                                )
                                .map((item, index) => (
                                  <tr
                                    key={item.idTransaksi || `${item.tanggal}-${item.lapak}-${item.namaMaterial}-${index}`}
                                    className="border-t border-[#edf1ed] odd:bg-white even:bg-[#f8faf8]"
                                  >
                                    <td className="whitespace-nowrap px-3 py-3">{formatTanggal(item.tanggal)}</td>
                                    <td className="whitespace-nowrap px-3 py-3 font-medium">{item.lapak || "-"}</td>
                                    <td className="px-3 py-3 font-semibold">{item.namaMaterial || "-"}</td>
                                    <td className="whitespace-nowrap px-3 py-3">
                                      <span className="inline-flex rounded-full bg-[#eaf5ee] px-2.5 py-1 text-xs font-semibold text-[#176b4b]">
                                        {item.kategoriGlobal || "Belum Terpetakan"}
                                      </span>
                                    </td>
                                    <td className="px-3 py-3 text-right tabular-nums">{formatAngka(Number(item.berat) || 0)}</td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>
                  </section>
                )}

                {/* MONITORING ADMIN — VISUAL SAMA DENGAN MONITORING PUBLIK */}
                {menuAktif === "grafik" && (
                  <section className="space-y-8">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                      <div className="max-w-3xl">
                        <p className="text-xs font-bold tracking-wider text-[#176b4b] sm:text-sm">
                          GRAFIK PENGELOLAAN
                        </p>
                        <h2 className="mt-3 text-2xl font-bold text-[#193b2c] sm:text-3xl">
                          Grafik Bank Sampah Anorganik
                        </h2>
                        <p className="mt-4 text-sm leading-7 text-[#52675b] sm:text-base sm:leading-8">
                          Ringkasan berat sampah yang tercatat di seluruh lapak pada tahun yang dipilih.
                        </p>
                      </div>
                      <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-44">
                        <label htmlFor="grafikTahun" className="text-xs font-semibold text-[#52675b]">
                          Periode Monitoring
                        </label>
                        <select
                          id="grafikTahun"
                          value={grafikTahun}
                          onChange={(event) => setGrafikTahun(event.target.value)}
                          className="min-h-10 rounded-full border border-[#dfe9e2] bg-[#eaf5ee] px-4 py-2 text-xs font-bold text-[#176b4b] outline-none focus:ring-2 focus:ring-[#8bbda0]"
                        >
                          {[2026, 2027, 2028, 2029, 2030].map((tahun) => (
                            <option key={tahun} value={tahun}>{tahun}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {memuatRekap ? (
                      <div className="rounded-xl border border-[#dfe9e2] bg-white p-10 text-center text-sm text-[#65786d]">
                        Memuat data monitoring...
                      </div>
                    ) : (
                      <>
                        {dataRekap.length === 0 && (
                          <div className="rounded-xl border border-amber-200 bg-[#fffaf0] p-6">
                            <h3 className="font-bold text-[#193b2c]">
                              Data monitoring belum tersedia
                            </h3>
                            <p className="mt-2 text-sm leading-6 text-[#65786d]">
                              Belum ada data penimbangan yang dapat ditampilkan. Grafik
                              akan terisi setelah data tersedia di Data Keseluruhan.
                            </p>
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                          <article className="rounded-xl border border-[#dfe9e2] bg-white p-5">
                            <p className="text-sm text-[#65786d]">Total Berat Tahun {grafikTahun}</p>
                            <p className="mt-2 text-3xl font-bold text-[#176b4b]">
                              {formatAngka(totalGrafikTahun)} <span className="text-base">Kg</span>
                            </p>
                          </article>
                          <article className="rounded-xl border border-[#dfe9e2] bg-white p-5">
                            <p className="text-sm text-[#65786d]">Catatan Penimbangan</p>
                            <p className="mt-2 text-3xl font-bold text-[#176b4b]">
                              {formatAngka(dataGrafikTahun.length)}
                            </p>
                          </article>
                          <article className="rounded-xl border border-[#dfe9e2] bg-white p-5">
                            <p className="text-sm text-[#65786d]">Lapak dengan Catatan</p>
                            <p className="mt-2 text-3xl font-bold text-[#176b4b]">
                              {grafikLapak.filter((item) => item.total > 0).length} <span className="text-base">/ 6</span>
                            </p>
                          </article>
                          <article className="rounded-xl border border-[#dfe9e2] bg-white p-5">
                            <p className="text-sm text-[#65786d]">Kategori Sampah</p>
                            <p className="mt-2 text-3xl font-bold text-[#176b4b]">5</p>
                          </article>
                        </div>

                          <article className="rounded-xl border border-[#dfe9e2] bg-white p-5 sm:p-7 xl:col-span-2">
                            <h3 className="break-words text-lg font-bold text-[#193b2c]">Komposisi Berat Berdasarkan Kategori</h3>
                            <p className="mt-1 text-xs text-[#718078]">Jumlah berat dari masing-masing kategori berdasarkan data tahun {grafikTahun}</p>
                            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                              {grafikKategori.map((item) => (
                                <div key={item.key} className="rounded-lg bg-[#f5f8f5] p-4">
                                  <div className="flex items-center gap-2">
                                    <img src={IKON_KATEGORI[item.key]} alt="" className="h-9 w-9 shrink-0 object-contain" />
                                    <p className="text-sm font-semibold text-[#40564a]">{item.label}</p>
                                  </div>
                                  <p className="mt-2 text-xl font-bold" style={{ color: WARNA_GRAFIK[KATEGORI.findIndex((kategori) => kategori.key === item.key)] }}>{formatAngka(item.total)} <span className="text-xs">Kg</span></p>
                                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e2ebe4]">
                                    <div className="h-full rounded-full" style={{ width: `${item.total > 0 ? (item.total / maksimumKategori) * 100 : 0}%`, backgroundColor: WARNA_GRAFIK[KATEGORI.findIndex((kategori) => kategori.key === item.key)] }} />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </article>

                            <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <h3 className="text-base font-bold text-slate-800">Ringkasan Analisis Tahunan</h3>
                                  <p className="text-xs text-slate-500">Perbandingan bulan dalam tahun dan filter yang dipilih</p>
                                </div>
                                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Satuan: Kg</span>
                              </div>
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                                  <p className="text-sm font-medium text-slate-600">Bulan Tertinggi</p>
                                  <p className="mt-2 text-xl font-bold text-emerald-800">{analisisPerubahanBulanan.tertinggi?.nama ?? "Belum ada data"}</p>
                                  <p className="mt-1 text-sm font-semibold text-slate-700">{analisisPerubahanBulanan.tertinggi ? formatKgAdmin(analisisPerubahanBulanan.tertinggi.total) : "—"}</p>
                                </div>
                                <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
                                  <p className="text-sm font-medium text-slate-600">Bulan Terendah (ada data)</p>
                                  <p className="mt-2 text-xl font-bold text-rose-700">{analisisPerubahanBulanan.terendah?.nama ?? "Belum ada data"}</p>
                                  <p className="mt-1 text-sm font-semibold text-slate-700">{analisisPerubahanBulanan.terendah ? formatKgAdmin(analisisPerubahanBulanan.terendah.total) : "—"}</p>
                                </div>
                                <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                                  <p className="text-sm font-medium text-slate-600">Peningkatan Terbesar</p>
                                  <p className="mt-2 text-lg font-bold text-teal-800">{analisisPerubahanBulanan.peningkatan ? `${analisisPerubahanBulanan.peningkatan.dari.nama} → ${analisisPerubahanBulanan.peningkatan.ke.nama}` : "Belum ada kenaikan"}</p>
                                  <p className="mt-1 text-sm font-semibold text-teal-800">{analisisPerubahanBulanan.peningkatan ? `+${formatKgAdmin(analisisPerubahanBulanan.peningkatan.selisih)} (${formatPersenAdmin(analisisPerubahanBulanan.peningkatan.persen)})` : "—"}</p>
                                </div>
                                <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-4">
                                  <p className="text-sm font-medium text-slate-600">Penurunan Terbesar</p>
                                  <p className="mt-2 text-lg font-bold text-orange-800">{analisisPerubahanBulanan.penurunan ? `${analisisPerubahanBulanan.penurunan.dari.nama} → ${analisisPerubahanBulanan.penurunan.ke.nama}` : "Belum ada penurunan"}</p>
                                  <p className="mt-1 text-sm font-semibold text-orange-800">{analisisPerubahanBulanan.penurunan ? `${formatKgAdmin(analisisPerubahanBulanan.penurunan.selisih)} (${formatPersenAdmin(analisisPerubahanBulanan.penurunan.persen)})` : "—"}</p>
                                </div>
                              </div>
                              <p className="mt-3 text-xs text-slate-500">Perubahan dibanding bulan sebelumnya. Bulan tanpa data tidak dianggap sebagai penurunan ke 0.</p>
                            </section>

                        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                          <article className="rounded-xl border border-[#dfe9e2] bg-white p-5 sm:p-7">
                            <div>

                              <h3 className="break-words text-lg font-bold text-[#193b2c]">Tren Berat Sampah Bulanan</h3>
                              <p className="mt-1 text-xs text-[#718078]">Jumlah berat sampah yang tercatat setiap bulan pada tahun {grafikTahun}</p>
                            </div>
                            <div className="mt-5 flex gap-2">
                              <div className="flex h-48 w-10 shrink-0 flex-col justify-between pb-1 text-right text-[10px] text-[#718078]">
                                <span>{formatAngka(maksimumBulanan)}</span>
                                <span>{formatAngka(maksimumBulanan / 2)}</span>
                                <span>0</span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="relative h-48 border-b border-[#dce7df]">
                                  <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                                    <div className="border-t border-dashed border-[#dce7df]" />
                                    <div className="border-t border-dashed border-[#dce7df]" />
                                    <div className="border-t border-[#dce7df]" />
                                  </div>
                                  <div className="relative grid h-full grid-cols-12 items-end gap-1.5 sm:gap-2">
                                    {grafikBulanan.map((item) => (
                                      <div key={item.kode} className="flex h-full min-w-0 flex-col items-center justify-end">
                                        {item.total > 0 && (
                                          <span className="mb-1 max-w-full truncate text-[8px] font-semibold leading-none text-[#40564a] sm:text-[10px]" title={`${formatAngka(item.total)} Kg`}>
                                            {formatAngka(item.total)}
                                          </span>
                                        )}
                                        <div
                                          title={`${item.nama}: ${formatAngka(item.total)} Kg`}
                                          className="w-full max-w-8 rounded-t-md transition-all"
                                          style={{ height: `${item.total > 0 ? Math.max(2, (item.total / maksimumBulanan) * 100) : 0}%`, backgroundColor: WARNA_GRAFIK[Number(item.kode) - 1] }}
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                                <div className="grid grid-cols-12 gap-1.5 pt-2 text-center text-[10px] text-[#718078] sm:gap-2 sm:text-xs">
                                  {grafikBulanan.map((item) => (
                                    <span key={item.kode}>{item.nama.slice(0, 3)}</span>
                                  ))}
                                </div>
                              </div>
                            </div>
                            <p className="mt-3 text-xs text-[#718078]">Satuan: kilogram (Kg)</p>
                          </article>

                          <article className="rounded-xl border border-[#dfe9e2] bg-white p-5 sm:p-7">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                              <div>
                                <h3 className="break-words text-lg font-bold text-[#193b2c]">
                                  Distribusi Berat Sampah per Lapak
                                </h3>

                                <p className="mt-1 text-xs text-[#718078]">
                                  Perbandingan berat sampah dari tiap lapak berdasarkan periode yang dipilih
                                </p>
                              </div>

                              <div className="flex w-fit shrink-0 flex-col gap-2">
                                <label
                                  htmlFor="grafikBulanLapak"
                                  className="text-xs font-semibold text-[#52675b]"
                                >
                                  Filter Bulan
                                </label>

                                <select
                                  id="grafikBulanLapak"
                                  value={grafikBulanLapak}
                                  onChange={(event) => setGrafikBulanLapak(event.target.value)}
                                  className="min-h-10 w-auto min-w-[145px] rounded-lg border border-[#dfe9e2] bg-[#eaf5ee] px-3 py-2 text-sm font-semibold text-[#176b4b] outline-none focus:ring-2 focus:ring-[#8bbda0]"
                                >
                                  <option value="semua">Semua Bulan</option>
                                  {DAFTAR_BULAN.map(([kode, nama]) => (
                                    <option key={kode} value={kode}>
                                      {nama}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="mt-6 space-y-4">
                              {grafikLapak.map((item, grafikIndex) => (
                                <div key={item.nama}>
                                  <div className="mb-1 flex items-center justify-between gap-3 text-xs sm:text-sm">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-medium text-[#40564a]">
                                        {item.nama}
                                      </span>

                                      {item.nama.toLowerCase().includes("alih buang") && (
                                        <span className="inline-flex rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                          Nonaktif sementara
                                        </span>
                                      )}
                                    </div>

                                    <span className="shrink-0 font-bold text-[#193b2c]">
                                      {formatAngka(item.total)} Kg
                                    </span>
                                  </div>

                                  <div className="h-2.5 overflow-hidden rounded-full bg-[#edf3ee]">
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${item.total > 0 ? (item.total / maksimumLapak) * 100 : 0}%`,
                                        backgroundColor: WARNA_GRAFIK[grafikIndex],
                                      }}
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </article>


                        </div>
                        <p className="text-xs leading-5 text-[#718078]">
                          Grafik dihitung dari catatan penimbangan yang tersimpan. Data ini dapat dikelola melalui menu operator.
                        </p>
                      </>
                    )}
                  </section>
                )}

                {/* REKAP DATA */}
                {menuAktif === "rekap" && (
                  <section className="rounded-xl border border-[#dfe9e2] bg-white p-5 shadow-sm sm:p-7">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="text-lg font-bold">
                          Rekap Data Penimbangan
                        </h2>

                        <p className="mt-1 text-sm text-[#718078]">
                          Data penimbangan yang tercatat untuk seluruh lapak.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={muatRekap}
                        disabled={memuatRekap}
                        className="rounded-lg border border-[#cbd9ce] px-4 py-2 text-sm font-semibold text-[#176b4b] hover:bg-[#f5f8f5] disabled:opacity-60"
                      >
                        {memuatRekap
                          ? "Memuat..."
                          : "Perbarui Data"}
                      </button>
                    </div>

                    {/* UNDUH LAPORAN EXCEL 7 SHEET */}
                    <div className="mt-6 rounded-xl border border-[#cfe2d4] bg-[#f5faf6] p-5">
                      <div>
                        <h3 className="font-bold text-[#176b4b]">Unduh Laporan Excel</h3>
                        <p className="mt-1 text-sm leading-6 text-[#718078]">
                          File berisi 7 sheet: rekap Kelurahan dan enam lapak. Laporan menampilkan Material Asli, Kategori Global hasil Kamus Material, dan berat. Laporan tahunan mencakup Januari–Desember; bulan tanpa data bernilai 0 tanpa transaksi palsu.
                        </p>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
                        <div>
                          <label htmlFor="exportMode" className="mb-2 block text-sm font-semibold">Jenis Laporan</label>
                          <select id="exportMode" value={exportMode} onChange={(event) => setExportMode(event.target.value as "bulanan" | "tahunan")} className="min-h-11 w-full rounded-lg border border-[#cbd9ce] bg-white px-3 text-sm">
                            <option value="bulanan">Laporan Bulanan</option>
                            <option value="tahunan">Laporan Tahunan</option>
                          </select>
                        </div>
                        {exportMode === "bulanan" && <div>
                          <label htmlFor="exportBulan" className="mb-2 block text-sm font-semibold">Bulan Laporan</label>
                          <select
                            id="exportBulan"
                            value={exportBulan}
                            onChange={(event) => setExportBulan(event.target.value)}
                            className="min-h-11 w-full rounded-lg border border-[#cbd9ce] bg-white px-3 text-sm"
                          >
                            {DAFTAR_BULAN.map(([value, label]) => (
                              <option key={value} value={value}>{label}</option>
                            ))}
                          </select>
                        </div>}
                        <div>
                          <label htmlFor="exportTahun" className="mb-2 block text-sm font-semibold">Tahun</label>
                          <input
                            id="exportTahun"
                            type="number"
                            min="2020"
                            max="2100"
                            value={exportTahun}
                            onChange={(event) => setExportTahun(event.target.value)}
                            className="min-h-11 w-full rounded-lg border border-[#cbd9ce] bg-white px-3 text-sm"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={unduhLaporanExcel}
                          disabled={sedangExport || memuatRekap}
                          className="min-h-11 rounded-lg bg-[#176b4b] px-5 py-3 text-sm font-bold text-white hover:bg-[#105239] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {sedangExport ? "Membuat Excel..." : exportMode === "tahunan" ? "Unduh Laporan Tahunan" : "Unduh Laporan Bulanan"}
                        </button>
                      </div>
                      <p className="mt-3 text-xs text-[#718078]">
                        Format tanggal tanpa nama hari. Tabel penimbangan disusun berdampingan seperti contoh MOREGO.
                      </p>
                    </div>

                    {/* FILTER */}
                    <div className="mt-6 grid gap-3 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="filterLapak"
                          className="mb-2 block text-sm font-semibold"
                        >
                          Pilih Lapak
                        </label>

                        <select
                          id="filterLapak"
                          value={filterLapak}
                          onChange={(event) =>
                            setFilterLapak(event.target.value)
                          }
                          className="min-h-11 w-full rounded-lg border border-[#cbd9ce] bg-white px-3 text-sm"
                        >
                          <option>Semua Lapak</option>

                          {LAPAK.map((nama) => (
                            <option key={nama}>{nama}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="filterBulan"
                          className="mb-2 block text-sm font-semibold"
                        >
                          Bulan
                        </label>

                        <select
                          id="filterBulan"
                          value={filterBulan}
                          onChange={(event) =>
                            setFilterBulan(event.target.value)
                          }
                          className="min-h-11 w-full rounded-lg border border-[#cbd9ce] bg-white px-3 text-sm"
                        >
                          <option value="">Semua Bulan</option>

                          {DAFTAR_BULAN.map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="filterTahun"
                          className="mb-2 block text-sm font-semibold"
                        >
                          Tahun
                        </label>

                        <input
                          id="filterTahun"
                          type="number"
                          min="2020"
                          max="2100"
                          placeholder="Semua Tahun"
                          value={filterTahun}
                          onChange={(event) =>
                            setFilterTahun(event.target.value)
                          }
                          className="min-h-11 w-full rounded-lg border border-[#cbd9ce] px-3 text-sm"
                        />
                      </div>
                    </div>

                    {/* TOTAL REKAP */}
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-lg bg-[#eaf5ee] p-4">
                        <p className="text-sm text-[#52675b]">
                          Jumlah Catatan
                        </p>

                        <p className="mt-1 text-2xl font-bold text-[#176b4b]">
                          {dataTerfilter.length.toLocaleString("id-ID")}
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#eaf5ee] p-4">
                        <p className="text-sm text-[#52675b]">
                          Total Berat
                        </p>

                        <p className="mt-1 text-2xl font-bold text-[#176b4b]">
                          {formatAngka(totalRekap)} Kg
                        </p>
                      </div>
                    </div>

                    {/* TABEL */}
                    <div className="mt-6 overflow-x-auto rounded-lg border border-[#dfe9e2]">
                      <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                        <thead className="bg-[#176b4b] text-white">
                          <tr>
                            {[
                              "No",
                              "Tanggal",
                              "Nama Lapak",
                              "Plastik",
                              "Kertas",
                              "Logam",
                              "Kaca",
                              "Residu",
                              "Lainnya",
                              "Total (Kg)",
                            ].map((judul) => (
                              <th
                                key={judul}
                                className="whitespace-nowrap px-3 py-3 font-semibold"
                              >
                                {judul}
                              </th>
                            ))}
                          </tr>
                        </thead>

                        <tbody>
                          {memuatRekap ? (
                            <tr>
                              <td
                                colSpan={10}
                                className="px-3 py-8 text-center text-[#718078]"
                              >
                                Sedang mengambil data...
                              </td>
                            </tr>
                          ) : dataTerfilter.length === 0 ? (
                            <tr>
                              <td
                                colSpan={10}
                                className="px-3 py-8 text-center text-[#718078]"
                              >
                                Belum ada data untuk filter ini.
                              </td>
                            </tr>
                          ) : (
                            dataTerfilter.map((item, index) => (
                              <tr
                                key={`${item.nomor}-${item.tanggal}-${index}`}
                                className="border-t border-[#edf1ed] even:bg-[#f8faf8]"
                              >
                                <td className="px-3 py-3">
                                  {item.nomor ?? index + 1}
                                </td>

                                <td className="whitespace-nowrap px-3 py-3">
                                  {formatTanggal(item.tanggal)}
                                </td>

                                <td className="px-3 py-3">
                                  {item.lapak}
                                </td>

                                <td className="px-3 py-3">
                                  {formatAngka(Number(item.plastik))}
                                </td>

                                <td className="px-3 py-3">
                                  {formatAngka(Number(item.kertas))}
                                </td>

                                <td className="px-3 py-3">
                                  {formatAngka(Number(item.logam))}
                                </td>

                                <td className="px-3 py-3">
                                  {formatAngka(Number(item.kaca))}
                                </td>

                                <td className="px-3 py-3">
                                  {formatAngka(Number(item.residu))}
                                </td>

                                <td className="px-3 py-3">
                                  {formatAngka(Number(item.lainnya))}
                                </td>

                                <td className="px-3 py-3 font-bold">
                                  {formatAngka(
                                    Number(item.totalBerat)
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    <p className="mt-3 text-xs leading-5 text-[#718078]">
                      Rekap ini membaca data dari Data Keseluruhan,
                      bukan memasukkan ulang data ke Spreadsheet.
                    </p>
                  </section>
                )}
              </div>
            </div>
          </>
        )}

        <footer className="mt-8 text-center text-xs leading-6 text-[#718078]">
          SIBAS PR · Sistem Informasi dan Rekapitulasi
          <br />
          Bank Sampah Anorganik Pinang Ranti
        </footer>
      </div>
    </main >
  );
}
