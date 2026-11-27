"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BCV_CACHE_TTL_MS,
  BCV_EMERGENCY_SEED_RATE,
  BCV_FETCH_TIMEOUT_MS,
  BCV_OFFICIAL_API_URL,
  BCV_STORAGE_KEY,
  BCV_SYNC_EVENT,
  type BcvRateRecord,
  type DualPriceFormatted,
  convertUsdToVes,
  extractRateFromDolarApi,
  formatBcvRate,
  formatBcvTimestamp,
  formatDualPrice,
  formatUsd,
  formatVes,
  formatVesPlain,
  roundBankers,
} from "@/lib/bcv";

interface ApiBcvRoutePayload {
  ok: boolean;
  rate?: number;
  updatedAt?: string;
  fetchedAt?: number;
  error?: string;
}

export interface UseBcvRateReturn {
  /** Tasa activa actual en Bolívares por 1 USD (redondeada a 2 decimales) */
  rate: number;
  /** Etiqueta lista para UI: `Bs. 46,85` */
  formattedRate: string;
  /** Fecha/hora formateada en huso `America/Caracas` */
  formattedUpdatedAt: string;
  /** Estado completo del registro cambiario */
  record: BcvRateRecord;
  /** Indica si hay una sincronización en curso */
  isSyncing: boolean;
  /** Indica si se está operando con respaldo local o semilla por caída/timeout de red */
  isFallback: boolean;
  /** Indica si Caja fijó manualmente una tasa de contingencia */
  isManualOverride: boolean;
  /** Mensaje informativo si ocurrió fallback en el último intento */
  warning: string | null;
  /** Fuerza recarga inmediata contra BCV (`↻` en Dashboard de Caja) y limpia o mantiene override según opción */
  refreshRate: (options?: { clearManual?: boolean }) => Promise<void>;
  /** Permite al dueño/cajero fijar una tasa manual de emergencia sincronizada en toda la app */
  setManualRate: (manualRate: number) => void;
  /** Restaura inmediatamente la tasa oficial del BCV desactivando el modo manual */
  restoreOfficialRate: () => Promise<void>;
  /** Convierte USD -> VES con redondeo bancario usando la tasa activa */
  toVes: (basePriceUsd: number) => number;
  /** Devuelve `{ usd: "$12.00", ves: "Bs. 562,20", priceVes, basePriceUsd }` */
  priceOf: (basePriceUsd: number) => DualPriceFormatted;
  /** Helpers directos re-exportados para conveniencia en vistas */
  formatUsd: typeof formatUsd;
  formatVes: typeof formatVes;
  formatVesPlain: typeof formatVesPlain;
}

function createSeedRecord(): BcvRateRecord {
  return {
    rate: BCV_EMERGENCY_SEED_RATE,
    updatedAt: new Date().toISOString(),
    fetchedAt: 0,
    source: "seed-fallback",
    isManualOverride: false,
  };
}

function readStoredRecord(): BcvRateRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(BCV_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BcvRateRecord>;
    if (typeof parsed.rate !== "number" || !Number.isFinite(parsed.rate) || parsed.rate <= 0) {
      return null;
    }
    return {
      rate: roundBankers(parsed.rate, 2),
      updatedAt:
        typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
      fetchedAt: typeof parsed.fetchedAt === "number" ? parsed.fetchedAt : 0,
      source: parsed.source ?? "official-cache",
      isManualOverride: Boolean(parsed.isManualOverride),
      lastOfficialRate:
        typeof parsed.lastOfficialRate === "number" ? parsed.lastOfficialRate : undefined,
      lastOfficialUpdatedAt:
        typeof parsed.lastOfficialUpdatedAt === "string"
          ? parsed.lastOfficialUpdatedAt
          : undefined,
    };
  } catch {
    return null;
  }
}

function persistAndBroadcast(nextRecord: BcvRateRecord): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BCV_STORAGE_KEY, JSON.stringify(nextRecord));
    window.dispatchEvent(new CustomEvent<BcvRateRecord>(BCV_SYNC_EVENT, { detail: nextRecord }));
  } catch {
    // Ignorar errores de cuota de almacenamiento en modo incógnito restringido
  }
}

async function fetchOfficialBcvWithTimeout(forceRefresh: boolean): Promise<{
  rate: number;
  updatedAt: string;
}> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), BCV_FETCH_TIMEOUT_MS);

  try {
    // 1. Intentar vía nuestro endpoint interno con caché ISR de 30 min (`revalidate: 1800`)
    const internalUrl = forceRefresh ? "/api/bcv?force=1" : "/api/bcv";
    const response = await fetch(internalUrl, {
      signal: controller.signal,
      cache: forceRefresh ? "no-store" : "default",
    });

    if (response.ok) {
      const payload = (await response.json()) as ApiBcvRoutePayload;
      if (payload.ok && typeof payload.rate === "number" && payload.rate > 0) {
        return {
          rate: roundBankers(payload.rate, 2),
          updatedAt: payload.updatedAt ?? new Date().toISOString(),
        };
      }
    }

    // 2. Respaldo directo al endpoint público de DolarApi dentro de la misma ventana de 3s
    const directResponse = await fetch(BCV_OFFICIAL_API_URL, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    if (!directResponse.ok) {
      throw new Error(`HTTP ${directResponse.status}`);
    }

    const directJson = await directResponse.json();
    return extractRateFromDolarApi(directJson);
  } finally {
    clearTimeout(timeoutId);
  }
}

export function useBcvRate(): UseBcvRateReturn {
  const [record, setRecord] = useState<BcvRateRecord>(() => createSeedRecord());
  const [isSyncing, setIsSyncing] = useState<boolean>(true);
  const [warning, setWarning] = useState<string | null>(null);

  const syncFromOfficial = useCallback(
    async (options?: { force?: boolean; clearManual?: boolean }) => {
      const force = Boolean(options?.force);
      const clearManual = Boolean(options?.clearManual);
      const stored = readStoredRecord();

      // Si existe ajuste manual activo y no se pidió limpiarlo, respetarlo estrictamente
      if (stored?.isManualOverride && !clearManual) {
        setRecord(stored);
        setIsSyncing(false);
        return;
      }

      // Si la caché oficial en localStorage tiene menos de 30 minutos y no es recarga forzada
      const now = Date.now();
      if (
        !force &&
        stored &&
        !stored.isManualOverride &&
        stored.fetchedAt > 0 &&
        now - stored.fetchedAt < BCV_CACHE_TTL_MS
      ) {
        const cachedRecord: BcvRateRecord = {
          ...stored,
          source: "official-cache",
        };
        setRecord(cachedRecord);
        setWarning(null);
        setIsSyncing(false);
        return;
      }

      setIsSyncing(true);

      try {
        const { rate, updatedAt } = await fetchOfficialBcvWithTimeout(force);
        const liveRecord: BcvRateRecord = {
          rate,
          updatedAt,
          fetchedAt: Date.now(),
          source: "official-live",
          isManualOverride: false,
          lastOfficialRate: rate,
          lastOfficialUpdatedAt: updatedAt,
        };
        setRecord(liveRecord);
        setWarning(null);
        persistAndBroadcast(liveRecord);
      } catch {
        // Tolerancia a fallos (>3s o caída): usar última tasa válida guardada en localStorage
        if (stored && stored.rate > 0) {
          const fallbackRate = stored.lastOfficialRate ?? stored.rate;
          const fallbackUpdatedAt = stored.lastOfficialUpdatedAt ?? stored.updatedAt;
          const fallbackRecord: BcvRateRecord = {
            rate: fallbackRate,
            updatedAt: fallbackUpdatedAt,
            fetchedAt: stored.fetchedAt,
            source: "cache-fallback",
            isManualOverride: false,
            lastOfficialRate: fallbackRate,
            lastOfficialUpdatedAt: fallbackUpdatedAt,
          };
          setRecord(fallbackRecord);
          setWarning("API BCV sin respuesta (>3s). Operando con última tasa guardada en local.");
          persistAndBroadcast(fallbackRecord);
        } else {
          const seedRecord = createSeedRecord();
          setRecord(seedRecord);
          setWarning("Sin conexión inicial a DolarApi. Operando con tasa semilla de respaldo.");
        }
      } finally {
        setIsSyncing(false);
      }
    },
    []
  );

  // Hidratación inicial desde localStorage + sincronización automática cada 30 min
  useEffect(() => {
    const stored = readStoredRecord();
    if (stored) {
      setRecord(stored);
    }

    void syncFromOfficial({ force: false, clearManual: false });

    const intervalId = window.setInterval(() => {
      void syncFromOfficial({ force: false, clearManual: false });
    }, BCV_CACHE_TTL_MS);

    const handleCustomSync = (event: Event) => {
      const customEvent = event as CustomEvent<BcvRateRecord>;
      if (customEvent.detail) {
        setRecord(customEvent.detail);
      }
    };

    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === BCV_STORAGE_KEY) {
        const updated = readStoredRecord();
        if (updated) {
          setRecord(updated);
        }
      }
    };

    window.addEventListener(BCV_SYNC_EVENT, handleCustomSync);
    window.addEventListener("storage", handleStorageSync);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener(BCV_SYNC_EVENT, handleCustomSync);
      window.removeEventListener("storage", handleStorageSync);
    };
  }, [syncFromOfficial]);

  const refreshRate = useCallback(
    async (options?: { clearManual?: boolean }) => {
      await syncFromOfficial({
        force: true,
        clearManual: options?.clearManual ?? true,
      });
    },
    [syncFromOfficial]
  );

  const setManualRate = useCallback((manualRate: number) => {
    const sanitized = roundBankers(manualRate, 2);
    if (!Number.isFinite(sanitized) || sanitized <= 0) return;

    const stored = readStoredRecord();
    const manualRecord: BcvRateRecord = {
      rate: sanitized,
      updatedAt: new Date().toISOString(),
      fetchedAt: Date.now(),
      source: "manual",
      isManualOverride: true,
      lastOfficialRate: stored?.lastOfficialRate ?? stored?.rate,
      lastOfficialUpdatedAt: stored?.lastOfficialUpdatedAt ?? stored?.updatedAt,
    };

    setRecord(manualRecord);
    setWarning(null);
    persistAndBroadcast(manualRecord);
  }, []);

  const restoreOfficialRate = useCallback(async () => {
    await syncFromOfficial({ force: true, clearManual: true });
  }, [syncFromOfficial]);

  const toVes = useCallback(
    (basePriceUsd: number) => convertUsdToVes(basePriceUsd, record.rate),
    [record.rate]
  );

  const priceOf = useCallback(
    (basePriceUsd: number) => formatDualPrice(basePriceUsd, record.rate),
    [record.rate]
  );

  const formattedRate = useMemo(() => formatBcvRate(record.rate), [record.rate]);
  const formattedUpdatedAt = useMemo(
    () => formatBcvTimestamp(record.updatedAt),
    [record.updatedAt]
  );

  const isFallback =
    record.source === "cache-fallback" || record.source === "seed-fallback";

  return {
    rate: record.rate,
    formattedRate,
    formattedUpdatedAt,
    record,
    isSyncing,
    isFallback,
    isManualOverride: record.isManualOverride,
    warning,
    refreshRate,
    setManualRate,
    restoreOfficialRate,
    toVes,
    priceOf,
    formatUsd,
    formatVes,
    formatVesPlain,
  };
}
