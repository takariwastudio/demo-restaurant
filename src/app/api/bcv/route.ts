import { NextRequest, NextResponse } from "next/server";
import {
  BCV_FETCH_TIMEOUT_MS,
  BCV_OFFICIAL_API_URL,
  type DolarApiVenezuelaResponse,
  extractRateFromDolarApi,
} from "@/lib/bcv";

export const revalidate = 1800; // Caché ISR de 30 minutos por defecto

const RATE_WINDOW_MS = 60_000; // 1 minuto
const MAX_REQUESTS_PER_WINDOW = 60;
const MAX_FORCE_REQUESTS_PER_WINDOW = 3;
const GLOBAL_FORCE_COOLDOWN_MS = 15_000; // Mínimo 15s entre consultas forzadas upstream
const MAX_TRACKED_IPS = 1000;

interface RateBucket {
  count: number;
  forceCount: number;
  resetAt: number;
}

const ipBuckets = new Map<string, RateBucket>();
let lastGlobalForceRefreshAt = 0;

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function checkRateLimit(
  ip: string,
  forceRefresh: boolean,
  now: number
): { allowed: boolean; retryAfterSec: number; reason?: string } {
  if (ipBuckets.size > MAX_TRACKED_IPS) {
    ipBuckets.forEach((entry, key) => {
      if (entry.resetAt <= now) {
        ipBuckets.delete(key);
      }
    });
  }

  let bucket = ipBuckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, forceCount: 0, resetAt: now + RATE_WINDOW_MS };
    ipBuckets.set(ip, bucket);
  }

  bucket.count += 1;
  if (bucket.count > MAX_REQUESTS_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
      reason: "Demasiadas solicitudes al servicio de tasa BCV. Intenta en un minuto.",
    };
  }

  if (forceRefresh) {
    bucket.forceCount += 1;
    if (bucket.forceCount > MAX_FORCE_REQUESTS_PER_WINDOW) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
        reason: "Límite de sincronizaciones forzadas alcanzado. Espera unos segundos.",
      };
    }

    const elapsedSinceGlobalForce = now - lastGlobalForceRefreshAt;
    if (elapsedSinceGlobalForce < GLOBAL_FORCE_COOLDOWN_MS) {
      return {
        allowed: false,
        retryAfterSec: Math.max(
          1,
          Math.ceil((GLOBAL_FORCE_COOLDOWN_MS - elapsedSinceGlobalForce) / 1000)
        ),
        reason: "La tasa BCV acaba de sincronizarse. Intenta nuevamente en unos segundos.",
      };
    }
    lastGlobalForceRefreshAt = now;
  }

  return { allowed: true, retryAfterSec: 0 };
}

export async function GET(request: NextRequest) {
  const forceRefresh = request.nextUrl.searchParams.get("force") === "1";
  const now = Date.now();
  const limit = checkRateLimit(getClientIp(request), forceRefresh, now);

  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: limit.reason,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSec),
          "Cache-Control": "no-store",
        },
      }
    );
  }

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
