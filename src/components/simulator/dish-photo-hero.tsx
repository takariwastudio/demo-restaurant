"use client";

import React, { useEffect, useState } from "react";
import { UtensilsCrossed } from "lucide-react";
import { type MenuDish } from "@/lib/menu-data";

interface DishPhotoHeroProps {
  dish: MenuDish;
  priceUsd: string;
  priceVes: string;
  heightClassName?: string;
  accentHex?: string;
}

export function DishPhotoHero({
  dish,
  priceUsd,
  priceVes,
  heightClassName = "h-[350px]",
  accentHex = "#E84A27",
}: DishPhotoHeroProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [dish.id, dish.imagePath]);

  const hasValidPhoto = Boolean(dish.imagePath) && !imgFailed;

  return (
    <div
      className={`relative ${heightClassName} w-full shrink-0 overflow-hidden bg-[#EAE5DC] select-none`}
    >
      {/* Etiqueta discreta de categoría y tiempo */}
      <div className="absolute left-4 top-3.5 z-20">
        <span className="inline-flex items-center rounded-full bg-black/65 px-3 py-1 text-[11px] font-medium text-white">
          {dish.category} · {dish.prepMinutes} min
        </span>
      </div>

      {hasValidPhoto ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={dish.imagePath}
          alt={dish.name}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-center transition-opacity duration-300"
        />
      ) : (
        /* Fallback editorial cálido y limpio si un plato aún no tiene fotografía */
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#E7E2D7] px-6 pb-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#141413]/[0.07] text-[#57534E]">
            <UtensilsCrossed className="h-6 w-6" />
          </div>
          <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-[#635E55]">
            Preparación artesanal
          </p>
          <p className="mt-1 max-w-[220px] text-xs text-[#787268]">
            {dish.specs}
          </p>
        </div>
      )}

      {/* Degradado oscuro suave en la base para lectura nítida al 100% */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-5 pt-20 pb-4">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            {dish.tag && (
              <span
                style={{ backgroundColor: accentHex }}
                className="mb-1.5 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
              >
                {dish.tag}
              </span>
            )}
            <h2 className="font-display text-[24px] font-semibold leading-[1.12] tracking-tight text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.55)]">
              {dish.name}
            </h2>
          </div>

          <div className="shrink-0 text-right [text-shadow:0_2px_10px_rgba(0,0,0,0.55)]">
            <p className="font-numeric text-[22px] font-bold leading-none text-white">
              {priceUsd}
            </p>
            <p className="mt-1 font-numeric text-xs font-medium text-white/95">
              {priceVes}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DishThumb({
  imagePath,
  alt,
  sizeClass = "h-14 w-14",
}: {
  imagePath?: string;
  alt: string;
  sizeClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!imagePath || failed) {
    return (
      <div
        className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-xl bg-[#EBE7DE] text-[#787268]`}
      >
        <UtensilsCrossed className="h-4 w-4" />
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={imagePath}
      alt={alt}
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 rounded-xl object-cover`}
    />
  );
}
