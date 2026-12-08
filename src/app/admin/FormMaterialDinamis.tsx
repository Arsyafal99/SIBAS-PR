
"use client";

import { useState } from "react";

type MaterialItem = {
  namaMaterial: string;
  berat: string;
};

type FormMaterialDinamisProps = {
  lapak: string;
  tanggal: string;
  token?: string;
  onSukses?: () => void;
};

export default function FormMaterialDinamis({
  lapak,
  tanggal,
  token,
  onSukses,
}: FormMaterialDinamisProps) {
  const [items, setItems] = useState<MaterialItem[]>([
    { namaMaterial: "", berat: "" },
  ]);

  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState("");
  const [jenisPesan, setJenisPesan] = useState<
    "success" | "error" | ""
  >("");
  const [konfirmasi, setKonfirmasi] = useState(false);

  const tambahBaris = () => {
    setItems((prev) => [
      ...prev,
      { namaMaterial: "", berat: "" },
    ]);
  };

  const hapusBaris = (index: number) => {
    if (items.length <= 1) return;

    setItems((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  const ubahItem = (
    index: number,
    field: keyof MaterialItem,
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  const totalBerat = items.reduce(
    (total, item) =>
      total + (Number(item.berat) || 0),
    0
  );

  const formatAngka = (nilai: number) =>
    nilai.toLocaleString("id-ID", {
      maximumFractionDigits: 3,
    });

  const validasiData = () => {
    if (!tanggal || !lapak) {
      return "Tanggal dan lapak harus tersedia.";
    }

    if (items.length === 0) {
      return "Tambahkan minimal satu material.";
    }

    const dataValid = items.every((item) => {
      const berat = Number(item.berat);

      return (
        item.namaMaterial.trim() !== "" &&
        item.berat.trim() !== "" &&
        Number.isFinite(berat) &&
        berat > 0
      );
    });

    if (!dataValid) {
      return "Lengkapi nama material dan berat yang valid pada setiap baris.";
    }

    return "";
  };

  const bukaKonfirmasi = () => {
    setPesan("");
    setJenisPesan("");

    const error = validasiData();

    if (error) {
      setPesan(error);
      setJenisPesan("error");
      return;
    }

    setKonfirmasi(true);
  };

  const simpanData = async () => {
    if (loading) return;

    const error = validasiData();

    if (error) {
      setKonfirmasi(false);
      setPesan(error);
      setJenisPesan("error");
      return;
    }

    setLoading(true);
    setPesan("");
    setJenisPesan("");

    try {
      const response = await fetch(
        "/api/admin/penimbangan",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "saveData",
            tanggal,
            lapak,
            token,
            items: items.map((item) => ({
              namaMaterial: item.namaMaterial.trim(),
              berat: Number(item.berat),
            })),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Data gagal disimpan."
        );
      }

      setKonfirmasi(false);
      setItems([
        { namaMaterial: "", berat: "" },
      ]);

      setPesan(
        `Data berhasil disimpan. ${
          result.inserted || items.length
        } material tercatat.`
      );

      setJenisPesan("success");

      onSukses?.();
    } catch (error) {
      setPesan(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan data."
      );

      setJenisPesan("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-4">

      {/* FORM INPUT MATERIAL */}
      <div className="space-y-4">
        {items.map((item, index) => (
          <div
            key={index}
            className="grid grid-cols-1 items-end gap-3 rounded-xl border border-[#e3ebe5] bg-[#fbfdfb] p-3 sm:grid-cols-[minmax(0,1fr)_minmax(120px,180px)_auto] sm:p-4"
          >
            <div className="min-w-0">
              <label
                htmlFor={`material-${index}`}
                className="mb-2 block text-sm font-semibold text-[#193b2c]"
              >
                Nama Material
              </label>

              <input
                id={`material-${index}`}
                type="text"
                value={item.namaMaterial}
                onChange={(e) =>
                  ubahItem(
                    index,
                    "namaMaterial",
                    e.target.value
                  )
                }
                placeholder="Contoh: Botol aqua, kardus, besi..."
                disabled={loading}
                className="min-h-11 w-full min-w-0 rounded-lg border border-[#cbd9ce] bg-white px-3 py-2 text-sm outline-none transition focus:border-[#176b4b] focus:ring-2 focus:ring-[#176b4b]/10 disabled:bg-gray-100"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor={`berat-${index}`}
                className="mb-2 block text-sm font-semibold text-[#193b2c]"
              >
                Berat (kg)
              </label>

              <input
                id={`berat-${index}`}
                type="number"
                min="0"
                step="0.01"
                value={item.berat}
                onChange={(e) =>
                  ubahItem(
                    index,
                    "berat",
                    e.target.value
                  )
                }
                placeholder="0"
                disabled={loading}
                className="min-h-11 w-full min-w-0 rounded-lg border border-[#cbd9ce] bg-white px-3 py-2 text-sm outline-none transition focus:border-[#176b4b] focus:ring-2 focus:ring-[#176b4b]/10 disabled:bg-gray-100"
              />
            </div>

            <button
              type="button"
              onClick={() => hapusBaris(index)}
              disabled={items.length === 1 || loading}
              className="min-h-11 w-full rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              Hapus
            </button>
          </div>
        ))}
      </div>

      {/* TOTAL BERAT */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dfe9e2] bg-[#f5f8f5] px-4 py-3">
        <span className="text-sm font-semibold text-[#52675b]">
          Total Berat Sementara
        </span>

        <span className="text-base font-bold text-[#176b4b]">
          {formatAngka(totalBerat)} kg
        </span>
      </div>

      {/* TOMBOL FORM */}
      <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap">
        <button
          type="button"
          onClick={tambahBaris}
          disabled={loading}
          className="min-h-11 w-full rounded-lg border border-[#cbd9ce] bg-white px-4 py-2 text-sm font-semibold text-[#176b4b] transition hover:bg-[#f5f8f5] disabled:opacity-50 sm:w-auto"
        >
          + Tambah Material
        </button>

        <button
          type="button"
          onClick={bukaKonfirmasi}
          disabled={loading}
          className="min-h-11 w-full rounded-lg bg-[#176b4b] px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#105239] disabled:opacity-50 sm:w-auto"
        >
          Periksa dan Simpan Data
        </button>
      </div>

      {/* NOTIFIKASI */}
      {pesan && !konfirmasi && (
        <div
          className={`rounded-lg border p-3 text-sm ${
            jenisPesan === "success"
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
          role="status"
          aria-live="polite"
        >
          {pesan}
        </div>
      )}

      {/* MODAL KONFIRMASI RESPONSIF */}
      {konfirmasi && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/50 p-2 sm:items-center sm:p-4"
          onClick={(e) => {
            if (
              e.target === e.currentTarget &&
              !loading
            ) {
              setKonfirmasi(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="judul-konfirmasi"
            className="my-auto flex max-h-[calc(100vh-1rem)] max-h-[calc(100dvh-1rem)] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:max-h-[calc(100vh-2rem)] sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl"
          >

            {/* HEADER MODAL */}
            <div className="shrink-0 border-b border-[#e3ebe5] px-4 py-4 sm:px-6">
              <h2
                id="judul-konfirmasi"
                className="text-base font-bold text-[#193b2c] sm:text-lg"
              >
                Verifikasi Data Penimbangan
              </h2>

              <p className="mt-1 text-xs leading-5 text-[#718078] sm:text-sm">
                Periksa kembali seluruh data sebelum disimpan.
              </p>
            </div>

            {/* ISI MODAL: BAGIAN INI BISA DI-SCROLL */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">

              {/* INFORMASI PENIMBANGAN */}
              <div className="space-y-3 rounded-xl bg-[#f5f8f5] p-3 text-sm sm:p-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
                  <span className="shrink-0 text-[#718078]">
                    Tanggal
                  </span>

                  <span className="break-words font-semibold text-[#193b2c] sm:text-right">
                    {tanggal}
                  </span>
                </div>

                <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
                  <span className="shrink-0 text-[#718078]">
                    Lapak
                  </span>

                  <span className="break-words font-semibold text-[#193b2c] sm:text-right">
                    {lapak}
                  </span>
                </div>
              </div>

              {/* TABEL MATERIAL */}
              <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-[#dfe9e2]">
                <table className="w-full min-w-[420px] border-collapse text-xs sm:text-sm">
                  <thead className="bg-[#f5f8f5] text-[#193b2c]">
                    <tr>
                      <th className="w-14 px-3 py-3 text-left">
                        No.
                      </th>

                      <th className="px-3 py-3 text-left">
                        Material
                      </th>

                      <th className="w-28 px-3 py-3 text-right">
                        Berat (kg)
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {items.map((item, index) => (
                      <tr
                        key={index}
                        className="border-t border-[#e3ebe5]"
                      >
                        <td className="px-3 py-3 text-[#52675b]">
                          {index + 1}
                        </td>

                        <td className="max-w-[240px] break-words px-3 py-3 font-medium text-[#193b2c]">
                          {item.namaMaterial}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3 text-right text-[#193b2c]">
                          {Number(item.berat).toLocaleString(
                            "id-ID"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>

                  <tfoot>
                    <tr className="border-t border-[#dfe9e2] bg-[#f5f8f5] font-bold">
                      <td
                        colSpan={2}
                        className="px-3 py-3 text-[#193b2c]"
                      >
                        Total Berat
                      </td>

                      <td className="whitespace-nowrap px-3 py-3 text-right text-[#176b4b]">
                        {formatAngka(totalBerat)} kg
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* INFORMASI */}
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800 sm:text-sm">
                Pastikan nama material dan berat sudah benar.
                Data akan dikirim setelah menekan tombol
                Konfirmasi &amp; Simpan.
              </div>

              {/* STATUS PENYIMPANAN */}
              {loading && (
                <div
                  className="rounded-lg bg-[#f5f8f5] p-3 text-center text-sm text-[#52675b]"
                  role="status"
                  aria-live="polite"
                >
                  Sedang menyimpan data penimbangan...
                </div>
              )}

            </div>

            {/* FOOTER MODAL: TOMBOL SELALU TERJANGKAU */}
            <div className="z-10 grid shrink-0 grid-cols-1 gap-2 border-t border-[#e3ebe5] bg-white p-3 sm:flex sm:justify-end sm:gap-3 sm:px-6 sm:py-4">

              <button
                type="button"
                onClick={() => setKonfirmasi(false)}
                disabled={loading}
                className="min-h-11 w-full rounded-lg border border-[#cbd9ce] px-4 py-2 text-sm font-semibold text-[#52675b] transition hover:bg-[#f5f8f5] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                Batal / Periksa Lagi
              </button>

              <button
                type="button"
                onClick={simpanData}
                disabled={loading}
                className="min-h-11 w-full rounded-lg bg-[#176b4b] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#105239] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {loading
                  ? "Menyimpan..."
                  : "Konfirmasi & Simpan"}
              </button>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
