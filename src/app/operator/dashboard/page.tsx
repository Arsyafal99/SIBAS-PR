"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  RefreshCw, LogOut, ClipboardList, BarChart3,
  CalendarDays, Scale, Leaf, AlertTriangle,
} from "lucide-react";

type Kategori = "plastik" | "kertas" | "logam" | "kaca" | "residu" | "lainnya";
type StatusLapak = "aktif" | "nonaktif";
type DataTimbang = {
  tanggal: string;
  lapak?: string;
  plastik?: number;
  kertas?: number;
  logam?: number;
  kaca?: number;
  residu?: number;
  lainnya?: number;
  totalBerat?: number;
  total?: number;
  namaMaterial?: string;
  material?: string;
  berat?: number;
};

const kategori: { key: Kategori; label: string; warna: string }[] = [
  { key: "plastik", label: "Plastik", warna: "#2563eb" },
  { key: "kertas", label: "Kertas", warna: "#d97706" },
  { key: "logam", label: "Logam", warna: "#0d9488" },
  { key: "kaca", label: "Kaca", warna: "#7c3aed" },
  { key: "residu", label: "Residu", warna: "#dc2626" },
  { key: "lainnya", label: "Lainnya", warna: "#64748b" },
];

const daftarLapak = [
  "Pinran Bersinar", "Melati", "Sumber Rejeki",
  "Suka Bersih", "Gotong Royong", "Alih Buang",
];
const namaBulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const formatAngka = (n: number) =>
  (Number(n) || 0).toLocaleString("id-ID", { maximumFractionDigits: 3 });

const totalData = (row: DataTimbang) =>
  Number(row.totalBerat ?? row.total) ||
  kategori.reduce((sum, item) => sum + (Number(row[item.key]) || 0), 0);

const normalisasiLapak = (value: unknown) => {
  const nama = String(value ?? "").trim().replace(/^Bank Sampah\s+/i, "");
  return daftarLapak.find((item) => item.toLowerCase() === nama.toLowerCase()) || nama;
};

// Mendukung tanggal dari Apps Script dalam format yyyy-MM-dd, ISO, dd/MM/yyyy, atau dd-MM-yyyy.
function kunciTanggal(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  const lokal = raw.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/);
  if (lokal) return `${lokal[3]}-${lokal[2].padStart(2, "0")}-${lokal[1].padStart(2, "0")}`;
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
  }
  return "";
}

function tampilTanggal(value: unknown) {
  const key = kunciTanggal(value);
  if (!key) return String(value ?? "-");
  const [y, m, d] = key.split("-");
  return `${d}/${m}/${y}`;
}

export default function OperatorDashboardPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [statusLapak, setStatusLapak] = useState<Record<string, StatusLapak>>({});
  const [data, setData] = useState<DataTimbang[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"ringkasan" | "rekap" | "grafik">("ringkasan");
  const [filterLapak, setFilterLapak] = useState("semua");
  // Default selalu bulan dan tahun saat dashboard dibuka.
  const [bulan, setBulan] = useState("");
  const [tahun, setTahun] = useState("");
  const [tahunSekarang, setTahunSekarang] = useState("");

  useEffect(() => {
    const sekarang = new Date();
    setBulan(String(sekarang.getMonth() + 1).padStart(2, "0"));
    setTahun(String(sekarang.getFullYear()));
    setTahunSekarang(String(sekarang.getFullYear()));

    const savedToken = sessionStorage.getItem("sibasp_operator_token");
    if (!savedToken) {
      router.replace("/operator");
      return;
    }
    setToken(savedToken);
    void muatData(savedToken);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function muatData(session: string) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/operator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "getOperatorData", token: session }),
        cache: "no-store",
      });
      const responseText = await response.text();
      let result: any;
      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(`Respons API Operator bukan JSON valid (HTTP ${response.status}).`);
      }

      if (!response.ok || !result.success) {
        if (response.status === 401 || response.status === 403) {
          sessionStorage.removeItem("sibasp_operator_token");
          sessionStorage.removeItem("sibasp_operator_lapak");
          router.replace("/operator");
          return;
        }
        throw new Error(result.message || "Data operator gagal dimuat.");
      }

      setData(Array.isArray(result.data) ? result.data.map((row: DataTimbang) => ({
        ...row,
        lapak: normalisasiLapak(row.lapak),
      })) : []);

      const statuses = result.statusLapak && typeof result.statusLapak === "object"
        ? result.statusLapak as Record<string, string>
        : {};
      const normalizedStatuses: Record<string, StatusLapak> = {};
      daftarLapak.forEach((nama) => {
        const raw = statuses[nama] ?? statuses[`Bank Sampah ${nama}`];
        normalizedStatuses[nama] = String(raw ?? "aktif").toLowerCase() === "aktif"
          ? "aktif"
          : "nonaktif";
      });
      setStatusLapak(normalizedStatuses);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan saat memuat data.");
    } finally {
      setLoading(false);
    }
  }

  function keluar() {
    sessionStorage.removeItem("sibasp_operator_token");
    sessionStorage.removeItem("sibasp_operator_lapak");
    router.replace("/operator");
  }

  const dataLapak = useMemo(() => filterLapak === "semua"
    ? data
    : data.filter((row) => normalisasiLapak(row.lapak) === filterLapak), [data, filterLapak]);

  // Filter periode memakai tanggal yang sudah dinormalisasi, bukan format mentah dari Sheets.
  const dataTahun = useMemo(() => dataLapak.filter((row) => kunciTanggal(row.tanggal).startsWith(`${tahun}-`)), [dataLapak, tahun]);
  const periode = useMemo(() => dataTahun.filter((row) => kunciTanggal(row.tanggal).slice(5, 7) === bulan), [dataTahun, bulan]);

  const totalKeseluruhan = dataLapak.reduce((sum, row) => sum + totalData(row), 0);
  const totalPeriode = periode.reduce((sum, row) => sum + totalData(row), 0);
  const totalKategori = kategori.map((item) => ({
    ...item,
    berat: periode.reduce((sum, row) => sum + (Number(row[item.key]) || 0), 0),
  }));
  const maxKategori = Math.max(...totalKategori.map((item) => item.berat), 1);
  const tahunTersedia = Array.from(new Set([
    tahunSekarang,
    ...data.map((row) => kunciTanggal(row.tanggal).slice(0, 4)),
  ])).filter((y) => /^\d{4}$/.test(y)).sort().reverse();

  // Tren bulanan untuk tahun yang dipilih, dengan filter lapak tetap diterapkan.
  const trenBulanan = namaBulan.map((nama, index) => {
    const kode = String(index + 1).padStart(2, "0");
    const rows = dataTahun.filter((row) => kunciTanggal(row.tanggal).slice(5, 7) === kode);
    return { nama, total: rows.reduce((sum, row) => sum + totalData(row), 0), jumlah: rows.length };
  });
  const maxTren = Math.max(...trenBulanan.map((item) => item.total), 1);
  const perbandinganLapak = daftarLapak.map((nama) => {
    const rows = dataTahun.filter((row) => normalisasiLapak(row.lapak) === nama);
    return { nama, total: rows.reduce((sum, row) => sum + totalData(row), 0), status: statusLapak[nama] ?? "aktif" };
  });
  const maxLapak = Math.max(...perbandinganLapak.map((item) => item.total), 1);

  return (
    <main className="min-h-screen bg-[#f3f7f4] text-[#193b2c]">
      <header className="border-b border-[#dce8df] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#668071]">SIBAS-PR · Dashboard Operator</p>
            <h1 className="text-xl font-bold">Semua Lapak</h1>
            <p className="text-sm text-[#718078]">Rekap dan grafik penimbangan seluruh lapak</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => token && void muatData(token)} disabled={loading || !token} className="flex min-h-10 items-center gap-2 rounded-lg border border-[#dce8df] px-3 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"><RefreshCw size={15} className={loading ? "animate-spin" : ""}/> Refresh</button>
            <button onClick={keluar} className="flex min-h-10 items-center gap-2 rounded-lg border border-[#dce8df] px-3 text-sm font-semibold hover:bg-gray-50"><LogOut size={15}/> Keluar</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <nav className="mb-6 flex flex-wrap gap-2">
          {([["ringkasan", "Ringkasan", Leaf], ["rekap", "Rekap Data", ClipboardList], ["grafik", "Grafik", BarChart3]] as const).map(([key, label, Icon]) => (
            <button key={key} onClick={() => setTab(key)} className={`flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold ${tab === key ? "bg-[#176b4b] text-white" : "border border-[#dce8df] bg-white hover:bg-green-50"}`}><Icon size={16}/>{label}</button>
          ))}
        </nav>

        {error && <div className="mb-5 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><AlertTriangle size={18}/><span>{error}</span></div>}

        <section className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-[#dce8df] bg-white p-4">
          <div className="mr-auto"><p className="text-sm font-bold">Filter laporan</p><p className="text-xs text-[#718078]">Default bulan berjalan. Filter memengaruhi ringkasan, rekap, dan grafik.</p></div>
          <label className="text-sm font-semibold">Lapak<select value={filterLapak} onChange={(e) => setFilterLapak(e.target.value)} className="mt-1 block min-h-10 rounded-lg border border-[#cbd9ce] px-3"><option value="semua">Semua Lapak</option>{daftarLapak.map((nama) => <option key={nama} value={nama}>{nama} ({statusLapak[nama] === "nonaktif" ? "Nonaktif" : "Aktif"})</option>)}</select></label>
          <label className="text-sm font-semibold">Bulan<select value={bulan} onChange={(e) => setBulan(e.target.value)} className="mt-1 block min-h-10 rounded-lg border border-[#cbd9ce] px-3">{Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map((value, i) => <option key={value} value={value}>{namaBulan[i]}</option>)}</select></label>
          <label className="text-sm font-semibold">Tahun<select value={tahun} onChange={(e) => setTahun(e.target.value)} className="mt-1 block min-h-10 rounded-lg border border-[#cbd9ce] px-3">{tahunTersedia.map((year) => <option key={year} value={year}>{year}</option>)}</select></label>
        </section>

        {filterLapak !== "semua" && statusLapak[filterLapak] === "nonaktif" && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><strong>{filterLapak} nonaktif.</strong> Data historis tetap dapat dilihat; input baru seharusnya divalidasi dan ditolak oleh Apps Script.</div>}

        {tab === "ringkasan" && <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <article className="rounded-xl border border-[#dce8df] bg-white p-5"><div className="flex items-center gap-2 text-sm text-[#718078]"><Scale size={17}/> Total berat {namaBulan[Number(bulan) - 1]} {tahun}</div><p className="mt-3 text-2xl font-bold">{formatAngka(totalPeriode)} kg</p></article>
            <article className="rounded-xl border border-[#dce8df] bg-white p-5"><div className="flex items-center gap-2 text-sm text-[#718078]"><ClipboardList size={17}/> Catatan penimbangan periode</div><p className="mt-3 text-2xl font-bold">{periode.length}</p></article>
            <article className="rounded-xl border border-[#dce8df] bg-white p-5"><div className="flex items-center gap-2 text-sm text-[#718078]"><CalendarDays size={17}/> Total tahun {tahun} (lapak terfilter)</div><p className="mt-3 text-2xl font-bold">{formatAngka(dataTahun.reduce((sum, row) => sum + totalData(row), 0))} kg</p></article>
          </div>
          <article className="mt-5 rounded-xl border border-[#dce8df] bg-white p-5"><h2 className="mb-3 font-bold">Rekap berat per kategori · {namaBulan[Number(bulan) - 1]} {tahun}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{totalKategori.map((item) => <div key={item.key} className="rounded-lg bg-[#f6faf7] p-4"><p className="text-sm text-[#718078]">{item.label}</p><p className="mt-1 text-lg font-bold">{formatAngka(item.berat)} kg</p></div>)}</div></article>
        </>}

        {tab === "rekap" && <article className="rounded-xl border border-[#dce8df] bg-white p-5">
          <h2 className="mb-4 text-lg font-bold">Riwayat Penimbangan · {filterLapak === "semua" ? "Semua Lapak" : filterLapak} · {namaBulan[Number(bulan) - 1]} {tahun}</h2>
          {loading ? <p className="p-5 text-center text-sm text-[#718078]">Memuat data...</p> : periode.length === 0 ? <p className="p-5 text-center text-sm text-[#718078]">Belum ada data pada filter yang dipilih.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] border-collapse text-sm"><thead className="bg-[#edf5ef]"><tr><th className="p-3 text-left">Tanggal</th><th className="p-3 text-left">Lapak</th>{kategori.map((item) => <th key={item.key} className="p-3 text-right">{item.label} (Kg)</th>)}<th className="p-3 text-right">Total (Kg)</th></tr></thead><tbody>{periode.slice().sort((a,b)=>kunciTanggal(b.tanggal).localeCompare(kunciTanggal(a.tanggal))).map((row,i)=><tr key={`${row.tanggal}-${row.lapak}-${i}`} className="border-b border-[#e3ebe5]"><td className="p-3">{tampilTanggal(row.tanggal)}</td><td className="p-3">{row.lapak || "-"}</td>{kategori.map((item)=><td key={item.key} className="p-3 text-right">{formatAngka(Number(row[item.key])||0)}</td>)}<td className="p-3 text-right font-bold">{formatAngka(totalData(row))}</td></tr>)}</tbody></table></div>}
        </article>}

        {tab === "grafik" && <div className="grid gap-5 lg:grid-cols-2">
          <article className="rounded-xl border border-[#dce8df] bg-white p-5"><h2 className="mb-1 text-lg font-bold">Tren Berat Sampah Bulanan</h2><p className="mb-5 text-sm text-[#718078]">Tahun {tahun} · {filterLapak === "semua" ? "Semua lapak" : filterLapak}</p>
            <div className="flex h-64 items-end gap-2 border-b border-[#dce8df] px-1 pb-2">{trenBulanan.map((item) => <div key={item.nama} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"><span className="text-[10px] text-[#718078]">{item.total ? formatAngka(item.total) : ""}</span><div title={`${item.nama}: ${formatAngka(item.total)} kg`} className="w-full max-w-8 rounded-t-md bg-[#168052]" style={{ height: `${item.total / maxTren * 78}%`, minHeight: item.total > 0 ? "3px" : "0" }}/><span className="text-[10px] text-[#718078]">{item.nama.slice(0, 3)}</span></div>)}</div>
            <p className="mt-3 text-xs text-[#718078]">Satuan kilogram (kg). Bulan tanpa catatan ditampilkan 0.</p>
          </article>
          <article className="rounded-xl border border-[#dce8df] bg-white p-5"><h2 className="mb-1 text-lg font-bold">Perbandingan Enam Lapak</h2><p className="mb-5 text-sm text-[#718078]">Total berat tercatat sepanjang {tahun}</p>
            {perbandinganLapak.map((item) => <div key={item.nama} className="mb-4"><div className="mb-1 flex flex-wrap justify-between gap-2 text-sm"><span>{item.nama} <span className={`ml-1 text-xs ${item.status === "nonaktif" ? "text-amber-700" : "text-green-700"}`}>{item.status === "nonaktif" ? "Nonaktif" : "Aktif"}</span></span><strong>{formatAngka(item.total)} kg</strong></div><div className="h-2.5 overflow-hidden rounded-full bg-[#e8eee9]"><div className="h-full rounded-full bg-[#64748b]" style={{ width: `${item.total / maxLapak * 100}%` }}/></div></div>)}
          </article>
          <article className="rounded-xl border border-[#dce8df] bg-white p-5 lg:col-span-2"><h2 className="mb-1 text-lg font-bold">Komposisi Berat Berdasarkan Kategori</h2><p className="mb-5 text-sm text-[#718078]">{namaBulan[Number(bulan) - 1]} {tahun} · {filterLapak === "semua" ? "Semua lapak" : filterLapak}</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{totalKategori.map((item) => <div key={item.key} className="rounded-lg bg-[#f6faf7] p-4"><div className="mb-2 flex items-center justify-between"><span className="text-sm font-medium">{item.label}</span><strong style={{ color: item.warna }}>{formatAngka(item.berat)} kg</strong></div><div className="h-2.5 overflow-hidden rounded-full bg-[#e8eee9]"><div className="h-full rounded-full" style={{ width: `${item.berat / maxKategori * 100}%`, backgroundColor: item.warna }}/></div></div>)}</div>
          </article>
        </div>}

        <footer className="mt-8 text-center text-xs text-[#718078]">SIBAS-PR · Sistem Informasi Bank Sampah Pinang Ranti</footer>
      </div>
    </main>
  );
}
