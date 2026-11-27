import { NextRequest, NextResponse } from "next/server";
import {
  BCV_FETCH_TIMEOUT_MS,
  BCV_OFFICIAL_API_URL,
  type DolarApiVenezuelaResponse,
  extractRateFromDolarApi,
} from "@/lib/bcv";

export const revalidate = 1800; // Caché ISR de 30 minutos por defecto

export async function GET(request: NextRequest) {
  const forceRefresh = request.nextUrl.searchParams.get("force") === "1";
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), BCV_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(
      BCV_OFFICIAL_API_URL,
      forceRefresh
        ? {
            signal: controller.signal,
            cache: "no-store",
            headers: { Accept: "application/json" },
          }
        : {
            signal: controller.signal,
            next: { revalidate: 1800 },
            headers: { Accept: "application/json" },
          }
    );

    if (!response.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: `DolarApi respondió con estado HTTP ${response.status}`,
        },
        { status: 502 }
      );
    }

    const rawData = (await response.json()) as DolarApiVenezuelaResponse;
    const { rate, updatedAt } = extractRateFromDolarApi(rawData);

    return NextResponse.json(
      {
        ok: true,
        fuente: rawData.fuente ?? "bcv",
        nombre: rawData.nombre ?? "Oficial",
        rate,
        updatedAt,
        fetchedAt: Date.now(),
      },
      {
        headers: {
          "Cache-Control": forceRefresh
            ? "no-store"
            : "public, s-maxage=1800, stale-while-revalidate=3600",
        },
      }
    );
  } catch (error) {
    const isTimeout =
      error instanceof Error &&
      (error.name === "AbortError" || error.message.toLowerCase().includes("abort"));

    return NextResponse.json(
      {
        ok: false,
        error: isTimeout
          ? "Tiempo de espera agotado (>3s) consultando tasa BCV oficial."
          : "No fue posible conectar con DolarApi para obtener la tasa BCV.",
      },
      { status: 504 }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
