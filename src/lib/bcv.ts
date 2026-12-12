/**
 * Motor Monetario y Cambiario BCV — Menu4D (Venezuela)
 *
 * Reglas de negocio obligatorias:
 * 1. Todos los precios base (`basePriceUsd`) son inmutables en USD.
 * 2. El monto en Bolívares (`priceVes`) se calcula dinámicamente (`basePriceUsd * bcvRate`)
 *    aplicando redondeo bancario (round half to even) a 2 decimales.
 * 3. Formateo regional estricto:
 *    - USD (`en-US`): `$14.50`, `$1,240.50`
 *    - VES (`es-VE`): `Bs. 580,00`, `Bs. 49.620,00`
 */

export const BCV_OFFICIAL_API_URL = "https://ve.dolarapi.com/v1/dolares/oficial";
export const BCV_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutos (revalidate: 1800)
export const BCV_FETCH_TIMEOUT_MS = 3000; // 3 segundos máximo antes de fallback
export const BCV_STORAGE_KEY = "menu4d:bcv-rate:v1";
export const BCV_SYNC_EVENT = "menu4d:bcv-sync";

/** Semilla de seguridad únicamente si no hay red NI existe caché previa en localStorage */
export const BCV_EMERGENCY_SEED_RATE = 46.85;
export const BCV_MIN_VALID_RATE = 1;
export const BCV_MAX_VALID_RATE = 10_000;

export function isValidBcvRate(rate: number): boolean {
  return (
    Number.isFinite(rate) &&
    rate >= BCV_MIN_VALID_RATE &&
    rate <= BCV_MAX_VALID_RATE
  );
}

export type BcvRateSource =
  | "official-live"    // Sincronizado con https://ve.dolarapi.com/v1/dolares/oficial
  | "official-cache"   // Caché local vigente (< 30 min) proveniente del BCV
  | "cache-fallback"   // API caída o >3s: respaldado en última tasa válida de localStorage
  | "manual"           // Ajuste manual de emergencia aplicado desde Caja / Dashboard
  | "seed-fallback";   // Primer arranque totalmente offline sin historial en localStorage

export interface DolarApiVenezuelaResponse {
  fuente: string;
  nombre: string;
  compra: number | null;
  venta: number | null;
  promedio: number | null;
  fechaActualizacion: string;
}

export interface BcvRateRecord {
  rate: number;
  updatedAt: string; // ISO string reportado por BCV o momento del ajuste manual
  fetchedAt: number; // Timestamp Unix (ms) de última validación
  source: BcvRateSource;
  isManualOverride: boolean;
  lastOfficialRate?: number;
  lastOfficialUpdatedAt?: string;
}

export interface DualPriceFormatted {
  basePriceUsd: number;
  priceVes: number;
  usd: string;
  ves: string;
}

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const vesNumberFormatter = new Intl.NumberFormat("es-VE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Redondeo bancario (Round Half to Even / Gaussiano) a `decimals` decimales.
 * Evita el sesgo alcista sistemático al multiplicar precios USD por tasas BCV con decimales.
 */
export function roundBankers(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  const scaled = value * factor;
  const truncated = Math.trunc(scaled);
  const fraction = Math.abs(scaled - truncated);
  const epsilon = 1e-9;

  if (Math.abs(fraction - 0.5) <= epsilon) {
    // Exactamente a mitad de camino: redondear al entero par más cercano
    if (truncated % 2 === 0) {
      return truncated / factor;
    }
    return (truncated + Math.sign(scaled)) / factor;
  }

  return Math.round(scaled) / factor;
}

/**
 * Convierte un monto inmutable en USD a Bolívares usando redondeo bancario a 2 decimales.
 */
export function convertUsdToVes(basePriceUsd: number, bcvRate: number): number {
  if (!Number.isFinite(basePriceUsd) || !Number.isFinite(bcvRate) || bcvRate <= 0) {
    return 0;
  }
  return roundBankers(basePriceUsd * bcvRate, 2);
}

/**
 * Formatea un monto en dólares estadounidenses con convención `en-US` (`$14.50`, `$1,240.50`).
 */
export function formatUsd(amountUsd: number): string {
  const safe = Number.isFinite(amountUsd) ? roundBankers(amountUsd, 2) : 0;
  return usdFormatter.format(safe);
}

/**
 * Formatea un monto en Bolívares con convención `es-VE` (`Bs. 580,00`, `Bs. 49.620,00`).
 */
export function formatVes(amountVes: number): string {
  const safe = Number.isFinite(amountVes) ? roundBankers(amountVes, 2) : 0;
  return `Bs. ${vesNumberFormatter.format(safe)}`;
}

/**
 * Formatea un monto plano en Bolívares sin prefijo `Bs.` para copiado rápido en Pago Móvil (`580,00`).
 */
export function formatVesPlain(amountVes: number): string {
  const safe = Number.isFinite(amountVes) ? roundBankers(amountVes, 2) : 0;
  return vesNumberFormatter.format(safe);
}

/**
 * Formatea la tasa BCV oficial (`Bs. 46,85`).
 */
export function formatBcvRate(rate: number): string {
  return formatVes(rate);
}

/**
 * Devuelve simultáneamente el precio base en USD y su conversión exacta en Bolívares.
 */
export function formatDualPrice(basePriceUsd: number, bcvRate: number): DualPriceFormatted {
  const priceVes = convertUsdToVes(basePriceUsd, bcvRate);
  return {
    basePriceUsd,
    priceVes,
    usd: formatUsd(basePriceUsd),
    ves: formatVes(priceVes),
  };
}

/**
 * Extrae y valida el valor numérico de la respuesta JSON de DolarApi Venezuela.
 */
export function extractRateFromDolarApi(payload: Partial<DolarApiVenezuelaResponse>): {
  rate: number;
  updatedAt: string;
} {
  const rawRate = payload.promedio ?? payload.venta ?? payload.compra;
  const parsedRate = typeof rawRate === "number" ? rawRate : Number(rawRate);

  if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
    throw new Error("La respuesta de DolarApi no contiene una tasa BCV válida.");
  }

  const updatedAt =
    typeof payload.fechaActualizacion === "string" && payload.fechaActualizacion.length > 0
      ? payload.fechaActualizacion
      : new Date().toISOString();

  return {
    rate: roundBankers(parsedRate, 2),
    updatedAt,
  };
}

/**
 * Formatea la marca de tiempo de actualización en horario de Venezuela (`America/Caracas`).
 */
export function formatBcvTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "Reciente";
  }
  return new Intl.DateTimeFormat("es-VE", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Caracas",
  }).format(date);
}
