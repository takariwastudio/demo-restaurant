"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  buildBrandQueryString,
  buildDemoMerchantPaymentData,
  clampTableCount,
  DEFAULT_DEMO_BRAND,
  getAccentHex,
  getDishesForBrand,
  isValidAccentId,
  isValidPresetId,
  RESTAURANT_PRESETS,
  type BrandAccentId,
  type DemoBrandConfig,
  type RestaurantPresetId,
} from "@/lib/demo-presets";
import { type MenuDish } from "@/lib/menu-data";

const BRAND_STORAGE_KEY = "menu4d:demo-brand:v1";
const BRAND_CHANNEL_NAME = "menu4d-brand-bus-v1";

interface DemoBrandContextValue {
  brand: DemoBrandConfig;
  accentHex: string;
  dishes: MenuDish[];
  merchantPayment: ReturnType<typeof buildDemoMerchantPaymentData>;
  isPersonalized: boolean;
  updateBrand: (partial: Partial<DemoBrandConfig>) => void;
  applyPreset: (presetId: RestaurantPresetId, keepCustomName?: boolean) => void;
  resetBrand: () => void;
  buildShareUrl: (path?: string) => string;
}

const DemoBrandContext = createContext<DemoBrandContextValue | null>(null);

function sanitizeBrand(raw: Partial<DemoBrandConfig>): DemoBrandConfig {
  const presetId: RestaurantPresetId = isValidPresetId(raw.presetId ?? null)
    ? (raw.presetId as RestaurantPresetId)
    : DEFAULT_DEMO_BRAND.presetId;
  const preset = RESTAURANT_PRESETS[presetId];

  const accentId: BrandAccentId = isValidAccentId(raw.accentId ?? null)
    ? (raw.accentId as BrandAccentId)
    : preset.defaultAccent;

  const restaurantName =
    typeof raw.restaurantName === "string" && raw.restaurantName.trim().length > 0
      ? raw.restaurantName.trim().slice(0, 48)
      : preset.defaultName;

  const city =
    typeof raw.city === "string" && raw.city.trim().length > 0
      ? raw.city.trim().slice(0, 32)
      : preset.defaultCity;

  const tableCount = clampTableCount(
    typeof raw.tableCount === "number" ? raw.tableCount : DEFAULT_DEMO_BRAND.tableCount
  );

  const featuredDishName =
    typeof raw.featuredDishName === "string"
      ? raw.featuredDishName.trim().slice(0, 48)
      : "";

  const featuredDishPriceUsd =
    typeof raw.featuredDishPriceUsd === "number" &&
    Number.isFinite(raw.featuredDishPriceUsd) &&
    raw.featuredDishPriceUsd >= 1 &&
    raw.featuredDishPriceUsd <= 500
      ? Math.round(raw.featuredDishPriceUsd * 100) / 100
      : null;

  return {
    restaurantName,
    city,
    tableCount,
    presetId,
    accentId,
    featuredDishName,
    featuredDishPriceUsd,
  };
}

function readBrandFromUrl(): Partial<DemoBrandConfig> | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const local = params.get("local");
  const ciudad = params.get("ciudad");
  const mesas = params.get("mesas");
  const rubro = params.get("rubro");
  const color = params.get("color");
  const plato = params.get("plato");
  const precio = params.get("precio");

  if (!local && !ciudad && !mesas && !rubro && !color && !plato && !precio) {
    return null;
  }

  const parsed: Partial<DemoBrandConfig> = {};
  if (isValidPresetId(rubro)) parsed.presetId = rubro;
  if (isValidAccentId(color)) parsed.accentId = color;
  if (local) parsed.restaurantName = local;
  if (ciudad) parsed.city = ciudad;
  if (mesas) {
    const n = Number(mesas);
    if (Number.isFinite(n)) parsed.tableCount = clampTableCount(n);
  }
  if (plato) parsed.featuredDishName = plato;
  if (precio) {
    const p = Number(precio.replace(",", "."));
    if (Number.isFinite(p) && p >= 1 && p <= 500) {
      parsed.featuredDishPriceUsd = Math.round(p * 100) / 100;
    }
  }
  return parsed;
}

export function DemoBrandProvider({ children }: { children: React.ReactNode }) {
  const [brand, setBrand] = useState<DemoBrandConfig>(DEFAULT_DEMO_BRAND);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    // 1. Prioridad a parámetros en la URL (?local=...&rubro=...) para links enviados a clientes
    const fromUrl = readBrandFromUrl();
    if (fromUrl) {
      const merged = sanitizeBrand(fromUrl);
      setBrand(merged);
      try {
        window.localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // Silencioso
      }
    } else {
      // 2. Respaldo en localStorage para mantener personalización al navegar entre /, /mesa/5, /cocina y /admin
      try {
        const raw = window.localStorage.getItem(BRAND_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<DemoBrandConfig>;
          setBrand(sanitizeBrand(parsed));
        }
      } catch {
        // Ignorar datos corruptos
      }
    }

    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      const bc = new BroadcastChannel(BRAND_CHANNEL_NAME);
      channelRef.current = bc;
      bc.onmessage = (ev: MessageEvent<DemoBrandConfig>) => {
        if (ev.data && typeof ev.data.restaurantName === "string") {
          setBrand(sanitizeBrand(ev.data));
        }
      };
    }

    const handleStorage = (ev: StorageEvent) => {
      if (ev.key === BRAND_STORAGE_KEY && ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue) as Partial<DemoBrandConfig>;
          setBrand(sanitizeBrand(parsed));
        } catch {
          // Ignorar
        }
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
      channelRef.current?.close();
      channelRef.current = null;
    };
  }, []);

  const persistBrand = useCallback((next: DemoBrandConfig) => {
    setBrand(next);
    try {
      window.localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(next));
      channelRef.current?.postMessage(next);
    } catch {
      // Silencioso en modo privado restringido
    }
  }, []);

  const updateBrand = useCallback(
    (partial: Partial<DemoBrandConfig>) => {
      setBrand((prev) => {
        const next = sanitizeBrand({ ...prev, ...partial });
        try {
          window.localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(next));
          channelRef.current?.postMessage(next);
        } catch {
          // Silencioso
        }
        return next;
      });
    },
    []
  );

  const applyPreset = useCallback(
    (presetId: RestaurantPresetId, keepCustomName = false) => {
      const preset = RESTAURANT_PRESETS[presetId];
      setBrand((prev) => {
        const isCurrentDefault = Object.values(RESTAURANT_PRESETS).some(
          (p) => p.defaultName === prev.restaurantName
        );
        const next = sanitizeBrand({
          ...prev,
          presetId,
          accentId: preset.defaultAccent,
          restaurantName:
            keepCustomName && !isCurrentDefault
              ? prev.restaurantName
              : preset.defaultName,
          featuredDishName: "",
          featuredDishPriceUsd: null,
        });
        try {
          window.localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(next));
          channelRef.current?.postMessage(next);
        } catch {
          // Silencioso
        }
        return next;
      });
    },
    []
  );

  const resetBrand = useCallback(() => {
    persistBrand(DEFAULT_DEMO_BRAND);
  }, [persistBrand]);

  const accentHex = useMemo(() => getAccentHex(brand.accentId), [brand.accentId]);
  const dishes = useMemo(() => getDishesForBrand(brand), [brand]);
  const merchantPayment = useMemo(
    () => buildDemoMerchantPaymentData(brand.restaurantName),
    [brand.restaurantName]
  );

  const isPersonalized = useMemo(() => {
    return (
      brand.restaurantName !== DEFAULT_DEMO_BRAND.restaurantName ||
      brand.city !== DEFAULT_DEMO_BRAND.city ||
      brand.tableCount !== DEFAULT_DEMO_BRAND.tableCount ||
      brand.presetId !== DEFAULT_DEMO_BRAND.presetId ||
      brand.accentId !== DEFAULT_DEMO_BRAND.accentId ||
      brand.featuredDishName.length > 0 ||
      brand.featuredDishPriceUsd !== null
    );
  }, [brand]);

  const buildShareUrl = useCallback(
    (path = "/") => {
      const query = buildBrandQueryString(brand);
      const origin =
        typeof window !== "undefined" ? window.location.origin : "https://menu4d.app";
      const normalizedPath = path.startsWith("/") ? path : `/${path}`;
      return `${origin}${normalizedPath}?${query}`;
    },
    [brand]
  );

  const value = useMemo<DemoBrandContextValue>(
    () => ({
      brand,
      accentHex,
      dishes,
      merchantPayment,
      isPersonalized,
      updateBrand,
      applyPreset,
      resetBrand,
      buildShareUrl,
    }),
    [
      brand,
      accentHex,
      dishes,
      merchantPayment,
      isPersonalized,
      updateBrand,
      applyPreset,
      resetBrand,
      buildShareUrl,
    ]
  );

  return (
    <DemoBrandContext.Provider value={value}>
      {children}
    </DemoBrandContext.Provider>
  );
}

export function useDemoBrand(): DemoBrandContextValue {
  const ctx = useContext(DemoBrandContext);
  if (!ctx) {
    throw new Error("useDemoBrand debe usarse dentro de <DemoBrandProvider />.");
  }
  return ctx;
}
