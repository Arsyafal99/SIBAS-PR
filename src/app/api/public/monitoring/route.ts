
import { NextResponse, connection } from "next/server";

const GOOGLE_SCRIPT_URL = process.env.GOOGLE_SCRIPT_URL;

type StatusLapak = {
  lapak: string;
  aktif: boolean;
};

function normalisasiStatusLapak(result: any): StatusLapak[] {
  const data = Array.isArray(result?.data) ? result.data : [];

  return data
    .filter((item: any) => item && typeof item === "object")
    .map((item: any) => {
      const lapak = String(
        item.lapak ?? item.namaLapak ?? item.nama ?? ""
      ).trim();

      const status = String(item.status ?? "").trim().toLowerCase();

      const aktif =
        typeof item.aktif === "boolean"
          ? item.aktif
          : typeof item.active === "boolean"
            ? item.active
            : status === "aktif" || status === "active";

      return { lapak, aktif };
    })
    .filter((item: StatusLapak) => item.lapak);
}

async function panggilAppsScript(action: string) {
  if (!GOOGLE_SCRIPT_URL) {
    throw new Error("GOOGLE_SCRIPT_URL belum dikonfigurasi.");
  }

  const response = await fetch(GOOGLE_SCRIPT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify({ action }),
    cache: "no-store",
    redirect: "follow",
  });

  const responseText = await response.text();

  let result: any;

  try {
    result = JSON.parse(responseText);
  } catch {
    throw new Error(
      "Apps Script mengirim respons bukan JSON. Periksa URL deployment dan izin Web App."
    );
  }

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.message || `Apps Script merespons HTTP ${response.status}`
    );
  }

  return result;
}

export async function GET(request: Request) {
  request.headers.get("host");
  await connection();

  try {
    if (!GOOGLE_SCRIPT_URL) {
      return NextResponse.json(
        {
          success: false,
          message: "GOOGLE_SCRIPT_URL belum dikonfigurasi.",
          data: [],
          statusLapak: [],
        },
        { status: 500 }
      );
    }

    const [publicResult, statusResult] = await Promise.all([
      panggilAppsScript("getPublicData"),
      panggilAppsScript("getLapakStatus"),
    ]);

    const records = Array.isArray(publicResult.data)
      ? publicResult.data
      : [];

    const safeData = records.map((item: Record<string, unknown>) => ({
      tanggal: String(item.tanggal ?? ""),
      lapak: String(item.lapak ?? ""),
      plastik: Number(item.plastik) || 0,
      kertas: Number(item.kertas) || 0,
      logam: Number(item.logam) || 0,
      kaca: Number(item.kaca) || 0,
      residu: Number(item.residu) || 0,
      lainnya: Number(item.lainnya) || 0,
      total: Number(item.total ?? item.totalBerat) || 0,
    }));

    return NextResponse.json(
      {
        success: true,
        data: safeData,
        statusLapak: normalisasiStatusLapak(statusResult),
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("Monitoring API error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada API monitoring.",
        data: [],
        statusLapak: [],
      },
      { status: 502 }
    );
  }
}
