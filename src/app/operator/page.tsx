"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  LogOut, RefreshCw, Plus, Trash2, ClipboardList, ChartColumn,
  Leaf, LockKeyhole, AlertTriangle,
} from "lucide-react";

const KATEGORI = [
  { key: "plastik", label: "Plastik" },
  { key: "kertas", label: "Kertas" },
  { key: "logam", label: "Logam" },
  { key: "kaca", label: "Kaca" },
  { key: "residu", label: "Residu" },
  { key: "lainnya", label: "Lainnya" },
] as const;

type KategoriKey = (typeof KATEGORI)[number]["key"];
type StatusLapak = "aktif" | "nonaktif" | "belum diketahui";
type DataRecord = {
  tanggal: string;
  lapak: string;
  plastik?: number;
  kertas?: number;
  logam?: number;
  kaca?: number;
  residu?: number;
  lainnya?: number;
  totalBerat?: number;
  total?: number;
};
type Material = { namaMaterial: string; berat: string };
type DetailRecord = {
  idTransaksi?: string;
  tanggal: string;
  lapak: string;
  namaMaterial: string;
  kategoriGlobal: string;
  berat: number;
  statusMapping?: string;
};

const DAFTAR_LAPAK = [
  "Pinran Bersinar",
  "Melati",
  "Sumber Rejeki",
  "Suka Bersih",
  "Gotong Royong",
  "Alih Buang",
];

const fmt = (n: number) =>
  (Number(n) || 0).toLocaleString("id-ID", { maximumFractionDigits: 3 });

const totalData = (d: DataRecord) =>
  Number(d.totalBerat ?? d.total) ||
  KATEGORI.reduce((s, k) => s + (Number(d[k.key]) || 0), 0);

function normalisasiLapak(value: unknown) {
  const nama = String(value ?? "").trim().replace(/^Bank Sampah\s+/i, "");
  return DAFTAR_LAPAK.find((item) => item.toLowerCase() === nama.toLowerCase()) || nama;
}

function normalisasiTanggal(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const match = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (match) {
    const [, day, month, year] = match;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? raw : `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
}

function normalisasiStatus(raw: unknown): StatusLapak {
  const value = String(raw ?? "").trim().toLowerCase();
  if (["aktif", "active", "true", "1"].includes(value)) return "aktif";
  if (["nonaktif", "inactive", "false", "0"].includes(value)) return "nonaktif";
  return "belum diketahui";
}

export default function OperatorPage() {
  const [pin, setPin] = useState("");
  const [token, setToken] = useState("");
  const [lapak, setLapak] = useState("Semua Lapak");
  const [data, setData] = useState<DataRecord[]>([]);
  const [detailData, setDetailData] = useState<DetailRecord[]>([]);
  const [statusLapak, setStatusLapak] = useState<Record<string, StatusLapak>>({});
  const [statusSudahDimuat, setStatusSudahDimuat] = useState(false);
  const [lapakInput, setLapakInput] = useState(DAFTAR_LAPAK[0]);
  const [menu, setMenu] = useState<"ringkasan" | "input" | "rekap" | "grafik">("ringkasan");
  const [tanggal, setTanggal] = useState("");
  const [material, setMaterial] = useState<Material[]>([{ namaMaterial: "", berat: "" }]);
  const [bulan, setBulan] = useState("");
  const [tahun, setTahun] = useState("");
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState("");
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const d = new Date();
    const bulanSekarang = String(d.getMonth() + 1).padStart(2, "0");
    const tahunSekarang = String(d.getFullYear());

    setTanggal(`${tahunSekarang}-${bulanSekarang}-${String(d.getDate()).padStart(2, "0")}`);
    setBulan(bulanSekarang);
    setTahun(tahunSekarang);
  }, []);

  async function api(body: Record<string, unknown>) {
    const res = await fetch("/api/operator", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const text = await res.text();
    if (!text.trim()) throw new Error(`API Operator mengembalikan respons kosong (HTTP ${res.status}).`);
    let json: any;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(`Respons API Operator bukan JSON valid (HTTP ${res.status}).`);
    }
    if (!res.ok || !json.success) throw new Error(json.message || "Permintaan gagal.");
    return json;
  }

  async function login(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setPesan("");
    try {
      const r = await api({ action: "verifyOperatorPin", pin });
      if (!r.token) throw new Error("Apps Script belum mengembalikan token Operator.");
      setToken(String(r.token));
      sessionStorage.setItem("sibasp_operator_token", String(r.token));
      sessionStorage.removeItem("sibasp_operator_lapak");
      setPin("");
      await muat(String(r.token));
    } catch (err) {
      setPesan(err instanceof Error ? err.message : "Login gagal.");
    } finally {
      setLoading(false);
    }
  }

  async function muat(session = token) {
    if (!session) return;
    setLoading(true);
    setStatusSudahDimuat(false);
    try {
      const r = await api({ action: "getOperatorData", token: session });
      setData(Array.isArray(r.data) ? r.data.map((d: DataRecord) => ({
        ...d,
        tanggal: normalisasiTanggal(d.tanggal),
        lapak: normalisasiLapak(d.lapak),
      })) : []);
      setDetailData(Array.isArray(r.detail) ? r.detail.map((d: DetailRecord) => ({
        ...d,
        tanggal: normalisasiTanggal(d.tanggal),
        lapak: normalisasiLapak(d.lapak),
        namaMaterial: String(d.namaMaterial ?? "").trim(),
        kategoriGlobal: String(d.kategoriGlobal ?? "").trim().toUpperCase(),
        berat: Number(d.berat) || 0,
      })) : []);

      const rawStatuses = r.statusLapak && typeof r.statusLapak === "object"
        ? r.statusLapak as Record<string, unknown>
        : {};
      const nextStatuses: Record<string, StatusLapak> = {};
      DAFTAR_LAPAK.forEach((nama) => {
        nextStatuses[nama] = normalisasiStatus(rawStatuses[nama]);
      });
      setStatusLapak(nextStatuses);
      setStatusSudahDimuat(Object.values(nextStatuses).every((s) => s !== "belum diketahui"));
      setPesan("");
    } catch (err) {
      setPesan(err instanceof Error ? err.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }

  const periode = useMemo(
    () => data.filter((d) => normalisasiTanggal(d.tanggal).startsWith(`${tahun}-${bulan}-`)),
    [data, bulan, tahun],
  );
  const detailPeriode = useMemo(
    () => detailData.filter((d) => d.tanggal.startsWith(`${tahun}-${bulan}-`)),
    [detailData, bulan, tahun],
  );
  const totalDetailPeriode = detailPeriode.reduce((s, d) => s + (Number(d.berat) || 0), 0);
  const totalPeriode = periode.reduce((s, d) => s + totalData(d), 0);
  const totalSemua = data.reduce((s, d) => s + totalData(d), 0);
  const kategori = KATEGORI.map((k) => ({
    ...k,
    total: periode.reduce((s, d) => s + (Number(d[k.key]) || 0), 0),
  }));
  const max = Math.max(...kategori.map((k) => k.total), 1);
  const tahunTersedia = Array.from(new Set([
    ...(tahun ? [tahun] : []),
    ...data.map((d) => normalisasiTanggal(d.tanggal).slice(0, 4)),
  ])).filter((y) => /^\d{4}$/.test(y)).sort().reverse();

  async function simpan(e: FormEvent) {
    e.preventDefault();
    if (!lapakInput) {
      setPesan("Pilih lapak terlebih dahulu.");
      setOk(false);
      return;
    }
    if (!statusSudahDimuat) {
      setPesan("Status lapak belum berhasil dimuat. Refresh data sebelum melakukan input.");
      setOk(false);
      return;
    }
    if (statusLapak[lapakInput] !== "aktif") {
      setPesan(`${lapakInput} berstatus ${statusLapak[lapakInput] === "nonaktif" ? "Nonaktif" : "belum diketahui"}. Input ditolak.`);
      setOk(false);
      return;
    }
    if (!tanggal || material.some((m) => !m.namaMaterial.trim() || !(Number(m.berat) > 0))) {
      setPesan("Lengkapi tanggal, nama material, dan berat lebih dari 0.");
      setOk(false);
      return;
    }

    setLoading(true);
    setPesan("");
    try {
      const r = await api({
        action: "saveOperatorData",
        token,
        tanggal,
        lapak: lapakInput,
        items: material.map((m) => ({
          namaMaterial: m.namaMaterial.trim(),
          berat: Number(m.berat),
        })),
      });
      setMaterial([{ namaMaterial: "", berat: "" }]);
      setPesan(r.message || "Data tersimpan.");
      setOk(true);
      await muat();
      setMenu("rekap");
    } catch (err) {
      setPesan(err instanceof Error ? err.message : "Gagal menyimpan.");
      setOk(false);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    setToken("");
    setLapak("Semua Lapak");
    setData([]);
    setStatusLapak({});
    setStatusSudahDimuat(false);
    setPesan("");
    setMenu("ringkasan");
    sessionStorage.removeItem("sibasp_operator_token");
    sessionStorage.removeItem("sibasp_operator_lapak");
  }

  if (!token) {
    return (
      <main className="min-h-screen bg-[#f2f7f3] px-4 py-10">
        <div className="mx-auto max-w-md overflow-hidden rounded-2xl border bg-white shadow-sm">
          <div className="bg-[#176b4b] p-6 text-white">
            <Leaf size={26} />
            <h1 className="mt-3 text-2xl font-bold">Operator SIBAS-PR</h1>
            <p className="mt-2 text-sm">Masuk menggunakan PIN Operator bersama.</p>
          </div>
          <form onSubmit={login} className="space-y-4 p-6">
            <label className="block text-sm font-semibold">
              PIN Operator
              <div className="mt-2 flex items-center gap-3 rounded-xl border px-3">
                <LockKeyhole size={18} />
                <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} required placeholder="Masukkan PIN" className="min-h-12 w-full outline-none" />
              </div>
            </label>
            {pesan && <p className="text-sm text-red-700">{pesan}</p>}
            <button disabled={loading} className="min-h-12 w-full rounded-xl bg-[#176b4b] font-semibold text-white disabled:opacity-60">
              {loading ? "Memeriksa PIN..." : "Masuk Dashboard"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f7f4] text-[#193b2c]">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#668071]">SIBAS-PR · Operator</p>
            <h1 className="text-xl font-bold">{lapak}</h1>
            <p className="text-sm text-gray-500">Dashboard penimbangan seluruh lapak</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-green-100 px-3 py-1.5 text-xs font-bold text-green-800">Operator Aktif</span>
            <button onClick={logout} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><LogOut size={16} /> Keluar</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6">
        <nav className="mb-6 flex flex-wrap gap-2">
          {([
            ["ringkasan", "Ringkasan"],
            ["input", "Input Penimbangan"],
            ["rekap", "Rekap Data"],
            ["grafik", "Grafik"],
          ] as const).map(([key, label]) => (
            <button key={key} onClick={() => { setMenu(key); setPesan(""); }} className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${menu === key ? "bg-[#176b4b] text-white" : "border bg-white"}`}>
              {label}
            </button>
          ))}
          <button onClick={() => void muat()} disabled={loading} className="ml-auto flex items-center gap-2 rounded-lg border bg-white px-3 py-2.5 text-sm disabled:opacity-50">
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Muat Ulang
          </button>
        </nav>

        {pesan && <div className={`mb-5 rounded-xl p-4 text-sm ${ok ? "bg-green-100 text-green-800" : "bg-amber-50 text-amber-800"}`}>{pesan}</div>}

        {!statusSudahDimuat && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            Status lapak belum lengkap diterima dari Apps Script. Input ditahan sampai status berhasil dimuat. Pastikan action getOperatorData mengembalikan statusLapak untuk keenam lapak.
          </div>
        )}

        {menu === "ringkasan" && (
          <section>
            <h2 className="mb-4 text-xl font-bold">Ringkasan Seluruh Lapak</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border bg-white p-5"><p className="text-sm text-gray-500">Total seluruh data</p><p className="mt-2 text-2xl font-bold">{fmt(totalSemua)} kg</p></div>
              <div className="rounded-xl border bg-white p-5"><p className="text-sm text-gray-500">Total periode terpilih</p><p className="mt-2 text-2xl font-bold">{fmt(totalPeriode)} kg</p></div>
              <div className="rounded-xl border bg-white p-5"><p className="text-sm text-gray-500">Jumlah data periode</p><p className="mt-2 text-2xl font-bold">{periode.length}</p></div>
            </div>
            <div className="mt-5 rounded-xl border bg-white p-5">
              <h3 className="mb-3 font-bold">Filter bulan dan tahun</h3>
              <div className="flex flex-wrap gap-3">
                <select aria-label="Filter bulan" value={bulan} onChange={(e) => setBulan(e.target.value)} className="min-h-11 rounded-lg border px-3">
                  {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map((v, i) => <option key={v} value={v}>{["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][i]}</option>)}
                </select>
                <select aria-label="Filter tahun" value={tahun} onChange={(e) => setTahun(e.target.value)} className="min-h-11 rounded-lg border px-3">
                  {tahunTersedia.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-5 rounded-xl border bg-white p-5">
              <h3 className="mb-3 font-bold">Status Lapak</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {DAFTAR_LAPAK.map((nama) => (
                  <div key={nama} className="flex items-center justify-between rounded-lg border p-3">
                    <span className="text-sm font-medium">{nama}</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusLapak[nama] === "aktif" ? "bg-green-100 text-green-800" : statusLapak[nama] === "nonaktif" ? "bg-red-100 text-red-800" : "bg-gray-100 text-gray-700"}`}>
                      {statusLapak[nama] === "aktif" ? "Aktif" : statusLapak[nama] === "nonaktif" ? "Nonaktif" : "Belum diketahui"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {menu === "input" && (
          <section className="rounded-xl border bg-white p-5">
            <h2 className="mb-4 text-xl font-bold">Input Penimbangan</h2>
            <form onSubmit={simpan} className="space-y-4">
              <label className="block text-sm font-semibold">
                Lapak
                <select value={lapakInput} onChange={(e) => setLapakInput(e.target.value)} required className="mt-2 min-h-11 w-full rounded-lg border px-3 sm:max-w-xs">
                  {DAFTAR_LAPAK.map((n) => (
                    <option key={n} value={n} disabled={!statusSudahDimuat || statusLapak[n] !== "aktif"}>
                      {n} ({!statusSudahDimuat ? "Status belum dimuat" : statusLapak[n] === "aktif" ? "Aktif" : statusLapak[n] === "nonaktif" ? "Nonaktif" : "Status tidak diketahui"})
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-gray-500">Lapak nonaktif tidak dapat dipilih untuk input baru. Status dibaca dari Apps Script.</p>
              </label>
              <label className="block text-sm font-semibold">
                Tanggal
                <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required className="mt-2 min-h-11 w-full rounded-lg border px-3 sm:max-w-xs" />
              </label>
              {material.map((m, i) => (
                <div key={i} className="grid gap-3 rounded-xl border p-3 sm:grid-cols-[1fr_160px_auto]">
                  <label className="text-sm font-semibold">Nama Material
                    <input value={m.namaMaterial} onChange={(e) => setMaterial((p) => p.map((x, j) => j === i ? { ...x, namaMaterial: e.target.value } : x))} required placeholder="Nama material" className="mt-2 min-h-11 w-full rounded-lg border px-3 font-normal" />
                  </label>
                  <label className="text-sm font-semibold">Berat (kg)
                    <input type="number" min="0.001" step="0.001" value={m.berat} onChange={(e) => setMaterial((p) => p.map((x, j) => j === i ? { ...x, berat: e.target.value } : x))} required className="mt-2 min-h-11 w-full rounded-lg border px-3 font-normal" />
                  </label>
                  <button type="button" disabled={material.length === 1} onClick={() => setMaterial((p) => p.filter((_, j) => j !== i))} className="flex items-center justify-center gap-2 rounded-lg border px-3 text-red-700 disabled:opacity-40"><Trash2 size={15} /> Hapus</button>
                </div>
              ))}
              <button type="button" onClick={() => setMaterial((p) => [...p, { namaMaterial: "", berat: "" }])} className="flex items-center gap-2 rounded-lg border border-[#176b4b] px-3 py-2 text-sm text-[#176b4b]"><Plus size={16} /> Tambah Material</button>
              <div className="flex flex-wrap justify-between gap-3 border-t pt-4">
                <strong>Total input: {fmt(material.reduce((s, m) => s + (Number(m.berat) || 0), 0))} kg</strong>
                <button disabled={loading || !statusSudahDimuat || statusLapak[lapakInput] !== "aktif"} className="min-h-11 rounded-lg bg-[#176b4b] px-5 font-semibold text-white disabled:opacity-50">Simpan Penimbangan</button>
              </div>
            </form>
          </section>
        )}

        {menu === "rekap" && (
          <section className="rounded-xl border bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2"><ClipboardList size={20} /><h2 className="text-xl font-bold">Riwayat Input Material · {bulan}/{tahun}</h2></div>
              <div className="text-sm text-gray-600">{detailPeriode.length} transaksi · Total {fmt(totalDetailPeriode)} kg</div>
            </div>
            <p className="mb-4 text-sm text-gray-600">Menampilkan nama material yang diinput operator beserta kategori global hasil pemetaan.</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-sm">
                <thead className="bg-[#edf5ef]"><tr><th className="p-3 text-left">Tanggal</th><th className="p-3 text-left">Lapak</th><th className="p-3 text-left">Material Asli</th><th className="p-3 text-left">Kategori Global</th><th className="p-3 text-right">Berat (kg)</th><th className="p-3 text-left">Status Mapping</th></tr></thead>
                <tbody>{detailPeriode.slice().sort((a, b) => b.tanggal.localeCompare(a.tanggal) || String(b.idTransaksi || "").localeCompare(String(a.idTransaksi || ""))).map((d, i) => <tr key={d.idTransaksi || `${d.tanggal}-${d.lapak}-${d.namaMaterial}-${i}`} className="border-b"><td className="p-3 whitespace-nowrap">{d.tanggal}</td><td className="p-3">{d.lapak || "-"}</td><td className="p-3 font-medium">{d.namaMaterial || "-"}</td><td className="p-3">{d.kategoriGlobal || "-"}</td><td className="p-3 text-right">{fmt(d.berat)}</td><td className="p-3">{d.statusMapping || "-"}</td></tr>)}</tbody>
              </table>
              {!detailPeriode.length && <p className="p-6 text-center text-sm text-gray-500">Belum ada riwayat material pada bulan dan tahun terpilih.</p>}
            </div>
          </section>
        )}

        {menu === "grafik" && (
          <section className="rounded-xl border bg-white p-5">
            <div className="mb-4 flex items-center gap-2"><ChartColumn size={20} /><h2 className="text-xl font-bold">Grafik Kategori · {bulan}/{tahun}</h2></div>
            <div className="space-y-4">{kategori.map((k) => <div key={k.key}><div className="mb-1 flex justify-between text-sm"><span>{k.label}</span><strong>{fmt(k.total)} kg</strong></div><div className="h-3 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-[#168052]" style={{ width: `${k.total / max * 100}%` }} /></div></div>)}</div>
          </section>
        )}

        <footer className="mt-8 text-center text-xs text-gray-500">SIBAS-PR · Sistem Informasi Bank Sampah Pinang Ranti</footer>
      </div>
    </main>
  );
}
