"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Link2,
  QrCode,
  RotateCcw,
  SlidersHorizontal,
  Store,
} from "lucide-react";
import { useDemoBrand } from "@/context/demo-brand-context";
import {
  BRAND_ACCENTS,
  RESTAURANT_PRESETS,
  type RestaurantPresetId,
} from "@/lib/demo-presets";

const PRESET_LIST = Object.values(RESTAURANT_PRESETS);

export function DemoCustomizerPanel() {
  const {
    brand,
    accentHex,
    dishes,
    isPersonalized,
    updateBrand,
    applyPreset,
    resetBrand,
    buildShareUrl,
  } = useDemoBrand();

  const [expanded, setExpanded] = useState<boolean>(false);
  const [qrOpen, setQrOpen] = useState<boolean>(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [priceDraft, setPriceDraft] = useState<string>(
    brand.featuredDishPriceUsd !== null ? String(brand.featuredDishPriceUsd) : ""
  );

  useEffect(() => {
    setPriceDraft(
      brand.featuredDishPriceUsd !== null ? String(brand.featuredDishPriceUsd) : ""
    );
  }, [brand.featuredDishPriceUsd]);

  const table5ShareUrl = buildShareUrl("/mesa/5");
  const landingShareUrl = buildShareUrl("/");

  useEffect(() => {
    if (!qrOpen) return;
    let active = true;
    QRCode.toDataURL(table5ShareUrl, {
      width: 240,
      margin: 1,
      color: {
        dark: "#141413",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [qrOpen, table5ShareUrl]);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(landingShareUrl);
    } catch {
      // Silencioso en contextos sin clipboard
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2400);
  };

  const handlePriceChange = (raw: string) => {
    setPriceDraft(raw);
    if (!raw.trim()) {
      updateBrand({ featuredDishPriceUsd: null });
      return;
    }
    const parsed = Number(raw.replace(",", "."));
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 500) {
      updateBrand({ featuredDishPriceUsd: Math.round(parsed * 100) / 100 });
    }
  };

  return (
    <div className="mb-10 rounded-3xl bg-[#FAF8F4] ring-1 ring-[#141413]/[0.09] overflow-hidden">
      {/* BARRA SUPERIOR SIEMPRE VISIBLE */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div
            style={{ backgroundColor: accentHex }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
          >
            <Store className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[#141413] truncate">
                Demo configurado para: {brand.restaurantName}
              </span>
              <span className="rounded-full bg-[#EBE7DE] px-2.5 py-0.5 font-numeric text-[11px] font-semibold text-[#4E4A43]">
                {RESTAURANT_PRESETS[brand.presetId].shortLabel} · {brand.city} ·{" "}
                {brand.tableCount} mesas
              </span>
            </div>
            <p className="text-xs text-[#635E55]">
              Ajusta el nombre, rubro, plato estrella o color y comparte un link
              personalizado con tu cliente.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setQrOpen((v) => !v)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
              qrOpen
                ? "bg-[#141413] text-white"
                : "bg-[#EBE7DE] text-[#141413] hover:bg-[#E0DBD0]"
            }`}
          >
            <QrCode className="h-3.5 w-3.5" />
            QR Mesa 5
          </button>

          <button
            type="button"
            onClick={handleCopyShareLink}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
              copiedLink
                ? "bg-[#2E5A44] text-white"
                : "bg-[#EBE7DE] text-[#141413] hover:bg-[#E0DBD0]"
            }`}
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5" /> Enlace copiado
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" /> Copiar link cliente
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#141413] px-4 text-xs font-semibold text-[#F7F5F0] transition-opacity hover:opacity-90"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{expanded ? "Ocultar ajustes" : "Personalizar demo"}</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* PANEL DESPLEGABLE DE PERSONALIZACIÓN */}
      {expanded && (
        <div className="border-t border-black/[0.07] bg-white/70 px-5 py-5 md:px-6 space-y-5">
          {/* FILA 1: PRESETS POR RUBRO */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#635E55]">
              1. Tipo de restaurante (ajusta carta y fotos al instante)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {PRESET_LIST.map((preset) => {
                const active = brand.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id as RestaurantPresetId, true)}
                    className={`rounded-2xl p-3 text-left transition-all ${
                      active
                        ? "bg-[#141413] text-[#F7F5F0]"
                        : "bg-[#F7F5F0] text-[#141413] ring-1 ring-black/[0.08] hover:bg-[#EFECE4]"
                    }`}
                  >
                    <p className="text-xs font-semibold">{preset.label}</p>
                    <p
                      className={`mt-0.5 text-[11px] leading-snug ${
                        active ? "text-[#D1D5DB]" : "text-[#635E55]"
                      }`}
                    >
                      {preset.tagline}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* FILA 2: NOMBRE, CIUDAD, MESAS, COLOR */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-4">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#635E55]">
                2. Nombre del restaurante
              </label>
              <input
                type="text"
                maxLength={48}
                value={brand.restaurantName}
                onChange={(e) => updateBrand({ restaurantName: e.target.value })}
                placeholder="Ej. Ávila Burger Caracas"
                className="mt-1.5 h-10 w-full rounded-xl bg-white px-3.5 text-sm text-[#141413] ring-1 ring-black/10 focus:outline-none focus:ring-[#141413]"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#635E55]">
                Ciudad
              </label>
              <input
                type="text"
                maxLength={32}
                value={brand.city}
                onChange={(e) => updateBrand({ city: e.target.value })}
                placeholder="Caracas, Valencia..."
                className="mt-1.5 h-10 w-full rounded-xl bg-white px-3.5 text-sm text-[#141413] ring-1 ring-black/10 focus:outline-none focus:ring-[#141413]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#635E55]">
                Mesas ({brand.tableCount})
              </label>
              <input
                type="number"
                min={4}
                max={36}
                value={brand.tableCount}
                onChange={(e) =>
                  updateBrand({ tableCount: Number(e.target.value) || 12 })
                }
                className="mt-1.5 h-10 w-full rounded-xl bg-white px-3.5 font-numeric text-sm text-[#141413] ring-1 ring-black/10 focus:outline-none focus:ring-[#141413]"
              />
            </div>

            <div className="md:col-span-3">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#635E55]">
                Color de acento
              </span>
              <div className="mt-2 flex items-center gap-2">
                {BRAND_ACCENTS.map((accent) => {
                  const selected = brand.accentId === accent.id;
                  return (
                    <button
                      key={accent.id}
                      type="button"
                      title={accent.label}
                      aria-label={`Color ${accent.label}`}
                      onClick={() => updateBrand({ accentId: accent.id })}
                      style={{ backgroundColor: accent.hex }}
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-white transition-transform ${
                        selected
                          ? "scale-110 ring-2 ring-[#141413] ring-offset-2"
                          : "opacity-80 hover:opacity-100"
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* FILA 3: PLATO ESTRELLA OPCIONAL + RESTABLECER */}
          <div className="grid grid-cols-1 gap-4 border-t border-black/[0.06] pt-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-6">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#635E55]">
                3. Personalizar plato estrella (opcional)
              </label>
              <input
                type="text"
                maxLength={48}
                value={brand.featuredDishName}
                onChange={(e) =>
                  updateBrand({ featuredDishName: e.target.value })
                }
                placeholder={`Actual: ${dishes[0]?.name ?? ""}`}
                className="mt-1.5 h-10 w-full rounded-xl bg-white px-3.5 text-sm text-[#141413] ring-1 ring-black/10 focus:outline-none focus:ring-[#141413]"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#635E55]">
                Precio USD (opcional)
              </label>
              <input
                type="text"
                inputMode="decimal"
                maxLength={7}
                value={priceDraft}
                onChange={(e) => handlePriceChange(e.target.value)}
                placeholder={`Actual: $${dishes[0]?.basePriceUsd.toFixed(2) ?? "12.00"}`}
                className="mt-1.5 h-10 w-full rounded-xl bg-white px-3.5 font-numeric text-sm text-[#141413] ring-1 ring-black/10 focus:outline-none focus:ring-[#141413]"
              />
            </div>

            <div className="md:col-span-3 flex items-center justify-end gap-2">
              {isPersonalized && (
                <button
                  type="button"
                  onClick={resetBrand}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#EBE7DE] px-3.5 text-xs font-semibold text-[#141413] hover:bg-[#E0DBD0]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restablecer
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PANEL QR ESCANEABLE PARA MOSTRAR EN REUNIÓN CON CLIENTE */}
      {qrOpen && (
        <div className="border-t border-black/[0.07] bg-[#F0ECE2] px-5 py-5 md:px-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
            <div className="flex h-44 w-44 shrink-0 items-center justify-center rounded-2xl bg-white p-3 ring-1 ring-black/10">
              {qrDataUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={qrDataUrl}
                  alt={`Código QR Mesa 5 de ${brand.restaurantName}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <QrCode className="h-10 w-10 text-[#635E55]" />
              )}
            </div>

            <div className="space-y-2.5 text-center sm:text-left">
              <span className="inline-block rounded-full bg-[#141413] px-3 py-0.5 font-numeric text-[11px] font-semibold text-[#F7F5F0]">
                MESA 5 · {brand.restaurantName.toUpperCase()}
              </span>
              <h3 className="font-display text-xl font-semibold text-[#141413]">
                Escanea este QR con tu teléfono para probar la carta en vivo
              </h3>
              <p className="max-w-lg text-xs leading-relaxed text-[#57534E]">
                Abre la carta digital de <strong>{brand.restaurantName}</strong>{" "}
                directo en el navegador del celular (sin descargar apps), con los
                precios ya convertidos al BCV y el rubro{" "}
                <strong>{RESTAURANT_PRESETS[brand.presetId].label}</strong>.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 sm:justify-start">
                <Link
                  href="/mesa/5"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#141413] px-4 text-xs font-semibold text-white hover:opacity-90"
                >
                  Abrir /mesa/5 aquí
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#141413] ring-1 ring-black/10 hover:bg-[#FAF8F4]"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  {copiedLink ? "¡Enlace copiado!" : "Copiar link del demo completo"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
