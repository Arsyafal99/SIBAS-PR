
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const scriptUrl = process.env.GOOGLE_SCRIPT_URL?.trim();

    if (!scriptUrl) {
      return NextResponse.json(
        {
          success: false,
          message: "URL Apps Script belum dikonfigurasi.",
        },
        { status: 500 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Body permintaan harus berupa JSON yang valid.",
        },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        {
          success: false,
          message: "Format permintaan tidak valid.",
        },
        { status: 400 }
      );
    }

    const payload = body as Record<string, unknown>;
    const action = String(payload.action ?? "").trim();

    if (!action) {
      return NextResponse.json(
        {
          success: false,
          message: "Action permintaan belum ditentukan.",
        },
        { status: 400 }
      );
    }

    let upstream: Response;

    try {
      upstream = await fetch(scriptUrl, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(payload),
        redirect: "follow",
        cache: "no-store",
      });
    } catch (error) {
      console.error("Gagal menghubungi Apps Script:", error);

      return NextResponse.json(
        {
          success: false,
          message:
            "Tidak dapat menghubungi Apps Script. Periksa koneksi atau URL deployment.",
        },
        { status: 502 }
      );
    }

    const responseText = await upstream.text();

    if (!responseText.trim()) {
      console.error("Respons Apps Script kosong. HTTP:", upstream.status);

      return NextResponse.json(
        {
          success: false,
          message: `Apps Script mengembalikan respons kosong (HTTP ${upstream.status}). Periksa deployment dan log Apps Script.`,
        },
        { status: 502 }
      );
    }

    let result: unknown;

    try {
      result = JSON.parse(responseText);
    } catch {
      console.error(
        "Respons Apps Script bukan JSON:",
        responseText.slice(0, 500)
      );

      return NextResponse.json(
        {
          success: false,
          message:
            "Respons Apps Script bukan JSON. Periksa URL deployment dan izin Web App.",
        },
        { status: 502 }
      );
    }

    if (!upstream.ok) {
      console.error("HTTP Apps Script:", upstream.status, responseText.slice(0, 500));

      return NextResponse.json(
        {
          success: false,
          message: "Apps Script mengembalikan status HTTP yang tidak berhasil.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Kesalahan API Operator:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal menghubungkan ke penyimpanan data.",
      },
      { status: 500 }
    );
  }
}
