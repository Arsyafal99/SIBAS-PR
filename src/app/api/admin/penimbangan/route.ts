
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID();

  try {
    console.log(`[${requestId}] API Admin Penimbangan dipanggil`);

    const scriptUrl = process.env.GOOGLE_SCRIPT_URL?.trim();

    if (!scriptUrl) {
      console.error(`[${requestId}] GOOGLE_SCRIPT_URL belum dikonfigurasi`);

      return NextResponse.json(
        {
          success: false,
          message: "URL Apps Script belum dikonfigurasi.",
          requestId,
        },
        { status: 500 }
      );
    }

    // VALIDASI REQUEST
    let body: unknown;

    try {
      body = await request.json();
    } catch (error) {
      console.error(`[${requestId}] Request body bukan JSON valid`, error);

      return NextResponse.json(
        {
          success: false,
          message: "Body permintaan harus berupa JSON yang valid.",
          requestId,
        },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      console.error(`[${requestId}] Format body tidak valid`);

      return NextResponse.json(
        {
          success: false,
          message: "Format permintaan tidak valid.",
          requestId,
        },
        { status: 400 }
      );
    }

    const payload = body as Record<string, unknown>;
    const action = String(payload.action ?? "").trim();

    if (!action) {
      console.error(`[${requestId}] Action kosong`);

      return NextResponse.json(
        {
          success: false,
          message: "Action permintaan belum ditentukan.",
          requestId,
        },
        { status: 400 }
      );
    }

    console.log(`[${requestId}] Action: ${action}`);

    // DIAGNOSTIK REQUEST
    console.log(`[${requestId}] Diagnostik request`, {
      action,
      tokenDikirim: Boolean(payload.token),
      tanggalDikirim: Boolean(payload.tanggal),
      lapakDikirim: Boolean(payload.lapak),
    });

    // HUBUNGI APPS SCRIPT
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
      console.error(`[${requestId}] Fetch Apps Script gagal`, error);

      return NextResponse.json(
        {
          success: false,
          message:
            "Tidak dapat menghubungi Apps Script. Periksa koneksi atau URL deployment.",
          requestId,
        },
        { status: 502 }
      );
    }

    console.log(
      `[${requestId}] Apps Script HTTP Status: ${upstream.status}`
    );

    console.log(
      `[${requestId}] Apps Script URL: ${upstream.url}`
    );

    // BACA RESPONSE
    let responseText: string;

    try {
      responseText = await upstream.text();
    } catch (error) {
      console.error(
        `[${requestId}] Gagal membaca response Apps Script`,
        error
      );

      return NextResponse.json(
        {
          success: false,
          message: "Gagal membaca respons Apps Script.",
          requestId,
        },
        { status: 502 }
      );
    }

    if (!responseText.trim()) {
      console.error(`[${requestId}] Response Apps Script kosong`, {
        status: upstream.status,
        statusText: upstream.statusText,
        url: upstream.url,
      });

      return NextResponse.json(
        {
          success: false,
          message: "Apps Script mengembalikan respons kosong.",
          requestId,
        },
        { status: 502 }
      );
    }

    // PARSE JSON
    let result: unknown;

    try {
      result = JSON.parse(responseText);
    } catch (error) {
      console.error(
        `[${requestId}] Response Apps Script bukan JSON`,
        {
          status: upstream.status,
          statusText: upstream.statusText,
          responsePreview: responseText.slice(0, 500),
        }
      );

      return NextResponse.json(
        {
          success: false,
          message:
            "Respons Apps Script bukan JSON valid. Periksa deployment dan log Apps Script.",
          requestId,
        },
        { status: 502 }
      );
    }

    // DIAGNOSTIK RESPONSE APPS SCRIPT
    const parsedResult = result as Record<string, unknown>;

    console.log(`[${requestId}] Diagnostik response Apps Script`, {
      action,
      tokenDikirim: Boolean(payload.token),
      success: parsedResult.success,
      jumlahData: Array.isArray(parsedResult.data)
        ? parsedResult.data.length
        : "data bukan array",
      jumlahDetail: Array.isArray(parsedResult.detail)
        ? parsedResult.detail.length
        : "detail tidak tersedia",
    });

    // CEK STATUS HTTP
    if (!upstream.ok) {
      console.error(`[${requestId}] Apps Script HTTP Error`, {
        status: upstream.status,
        statusText: upstream.statusText,
        responsePreview: responseText.slice(0, 500),
      });

      return NextResponse.json(
        {
          success: false,
          message:
            "Apps Script mengembalikan status HTTP yang tidak berhasil.",
          requestId,
        },
        { status: 502 }
      );
    }

    console.log(
      `[${requestId}] Request berhasil diteruskan ke Apps Script`
    );

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error(
      `[${requestId}] Kesalahan internal API Admin`,
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan internal pada API Admin.",
        requestId,
      },
      { status: 500 }
    );
  }
}
