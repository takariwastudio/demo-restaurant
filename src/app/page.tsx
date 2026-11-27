"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  Check,
  Clock,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { useSimulation } from "@/context/simulation-context";
import { useBcvRate } from "@/hooks/use-bcv-rate";
import { DinerPhoneSimulator } from "@/components/simulator/diner-phone-simulator";
import { KdsOpsSimulator } from "@/components/simulator/kds-ops-simulator";

function Menu4DBrandMark() {
  return (
    <div className="inline-flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141413] text-[#F7F5F0]">
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
        >
          <path d="M12 2L20 6.5V17.5L12 22L4 17.5V6.5L12 2Z" />
          <path
            d="M7.5 14.5C7.5 11.8 9.5 10 12 10C14.5 10 16.5 11.8 16.5 14.5H7.5Z"
            stroke="#E84A27"
          />
          <line x1="6.5" y1="16.5" x2="17.5" y2="16.5" stroke="#E84A27" />
        </svg>
      </div>
      <span className="font-display text-xl font-semibold tracking-tight text-[#141413]">
        Menu4D
      </span>
    </div>
  );
}

function LandingContent() {
  const { formattedRate, isManualOverride } = useBcvRate();
  const { waitingTablesCount, resetPeakHourDemo } = useSimulation();
  const [mobilePanel, setMobilePanel] = useState<"comensal" | "cocina">(
    "comensal"
  );

  return (
    <div
      data-surface="editorial"
      className="min-h-screen bg-[#F7F5F0] text-[#141413]"
    >
      {/* NAVEGACIÓN SUPERIOR OPACA Y AISLADA (z-50, CERO TEXTO SUPERPUESTO AL HACER SCROLL) */}
      <header className="sticky top-0 z-50 bg-[#F7F5F0] border-b border-black/[0.07]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <Menu4DBrandMark />

          <div className="hidden md:flex items-center gap-6 text-sm text-[#57534E]">
            <a
              href="#simulador-en-vivo"
              className="transition-colors hover:text-[#141413]"
            >
              Simulador
            </a>
            <Link
              href="/mesa/5"
              className="transition-colors hover:text-[#141413]"
            >
              App QR (/mesa/5)
            </Link>
            <Link
              href="/cocina"
              className="transition-colors hover:text-[#141413]"
            >
              Cocina KDS
            </Link>
            <Link
              href="/admin"
              className="transition-colors hover:text-[#141413]"
            >
              Dashboard Dueño
            </Link>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EBE7DE]/80 px-3.5 py-1 font-numeric text-xs font-medium text-[#141413]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2E5A44]" />
              BCV {formattedRate}
              {isManualOverride ? " · Manual" : ""}
            </span>
          </div>

          <a
            href="#simulador-en-vivo"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#141413] px-5 text-xs font-semibold text-[#F7F5F0] transition-colors hover:bg-[#E84A27]"
          >
            Probar demo interactiva
          </a>
        </div>
      </header>

      {/* HERO EDITORIAL LIMPIO Y RESPIRABLE (py-24, text-5xl md:text-6xl, CERO CAJAS CON BORDES) */}
      <section className="mx-auto max-w-7xl px-6 pt-20 pb-16 md:py-24 lg:px-8">
        <div className="max-w-4xl">
          <div className="inline-flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-[#EBE7DE] px-3.5 py-1 font-numeric text-xs font-semibold tracking-wide text-[#4E4A43]">
              Sábado 21:30 · 12 mesas, 1 mesonero
            </span>
            <span
              className={`rounded-full px-3 py-1 font-numeric text-xs font-semibold transition-colors ${
                waitingTablesCount > 0
                  ? "bg-[#E84A27] text-white"
                  : "bg-[#2E5A44]/12 text-[#2E5A44]"
              }`}
            >
              {waitingTablesCount} mesas esperando
            </span>
          </div>

          <h1 className="mt-7 font-display text-5xl font-semibold leading-[1.04] tracking-[-0.025em] text-[#141413] md:text-6xl lg:text-[66px]">
            Tu mesonero no puede estar en todas las mesas.{" "}
            <span className="text-[#E84A27]">Tu carta, sí.</span>
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-[#57534E] md:text-xl">
            Carta digital visual por QR sin descargar aplicaciones, con pedidos
            directos a la pantalla de cocina y precios anclados
            automáticamente a la tasa oficial del BCV. Cero comisiones por
            venta.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <a
              href="#simulador-en-vivo"
              className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#E84A27] px-7 text-sm font-semibold text-white transition-opacity hover:opacity-95"
            >
              Interactuar con Mesa 5 y Cocina
              <ArrowDown className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={resetPeakHourDemo}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#EBE7DE] px-6 text-sm font-semibold text-[#141413] transition-colors hover:bg-[#E2DDD2]"
            >
              <RotateCcw className="h-4 w-4" />
              Simular hora pico (9 → 0)
            </button>
          </div>
        </div>
      </section>

      {/* SECCIÓN DEL SIMULADOR EN VIVO DIVIDIDO EN PANTALLA */}
      <section
        id="simulador-en-vivo"
        className="bg-[#EFECE4]/70 py-16 md:py-24"
      >
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-numeric text-xs font-semibold uppercase tracking-widest text-[#E84A27]">
                Demostración en tiempo real
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#141413] md:text-4xl">
                Opera la Mesa 5 y mira cómo responde tu cocina.
              </h2>
            </div>

            <p className="max-w-md text-sm leading-relaxed text-[#57534E]">
              Explora la carta visual por QR desde el teléfono, envía el pedido
              directo al KDS de cocina, llama al mesonero o reporta un Pago
              Móvil con 10% de servicio a tasa BCV.
            </p>
          </div>

          {/* Conmutador móvil limpio */}
          <div className="mb-6 inline-flex w-full rounded-full bg-[#E4E0D6] p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobilePanel("comensal")}
              className={`flex-1 rounded-full py-2.5 text-xs font-semibold transition-all ${
                mobilePanel === "comensal"
                  ? "bg-[#141413] text-white"
                  : "text-[#57534E]"
              }`}
            >
              Comensal · Mesa 5
            </button>
            <button
              type="button"
              onClick={() => setMobilePanel("cocina")}
              className={`flex-1 rounded-full py-2.5 text-xs font-semibold transition-all ${
                mobilePanel === "cocina"
                  ? "bg-[#0D0E11] text-white"
                  : "text-[#57534E]"
              }`}
            >
              Cocina KDS + Caja
            </button>
          </div>

          {/* GRID 2 COLUMNAS ARMÓNICO: IPHONE (IZQUIERDA) + CONSOLA KDS (DERECHA) */}
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div
              className={`lg:col-span-5 ${
                mobilePanel === "comensal" ? "block" : "hidden lg:block"
              }`}
            >
              <DinerPhoneSimulator />
            </div>

            <div
              className={`lg:col-span-7 ${
                mobilePanel === "cocina" ? "block" : "hidden lg:block"
              }`}
            >
              <KdsOpsSimulator />
            </div>
          </div>
        </div>
      </section>

      {/* COMPARACIÓN VISUAL MODERNA DE DOS COLUMNAS + TARJETA EDITORIAL ÚNICA (py-24) */}
      <section id="comparativa" className="mx-auto max-w-7xl px-6 py-24 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-numeric text-xs font-semibold uppercase tracking-widest text-[#2E5A44]">
            Impacto en sala y caja
          </p>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-[#141413] md:text-5xl">
            Las mismas doce mesas. El mismo equipo. Cero cuellos de botella.
          </h2>
        </div>

        {/* DOS COLUMNAS VISUALES LIMPIAS: ANTES VS CON MENU4D */}
        <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2">
          {/* Columna 1: Antes */}
          <div className="rounded-3xl bg-[#ECE8DF] p-8 md:p-10">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#141413]/10 text-[#57534E]">
                <Clock className="h-3.5 w-3.5" />
              </span>
              <span className="text-sm font-semibold uppercase tracking-wider text-[#57534E]">
                Un sábado tradicional
              </span>
            </div>

            <h3 className="mt-5 font-display text-2xl font-semibold text-[#141413]">
              El mesonero corre tomando pedidos en vez de hospitalizar.
            </h3>

            <ul className="mt-7 space-y-4 text-[15px] leading-relaxed text-[#57534E]">
              <li className="flex items-start gap-3">
                <X className="mt-1 h-4 w-4 shrink-0 text-[#9A3412]" />
                <span>
                  15 minutos perdidos por mesa esperando carta física, toma de
                  orden y cuenta impresa.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <X className="mt-1 h-4 w-4 shrink-0 text-[#9A3412]" />
                <span>
                  Cuentas sacadas con calculadora cada vez que actualiza el BCV
                  y diferencias en el cierre de caja.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <X className="mt-1 h-4 w-4 shrink-0 text-[#9A3412]" />
                <span>
                  PDFs estáticos imposibles de leer en el celular que reducen la
                  venta de entradas, postres y bebidas.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <X className="mt-1 h-4 w-4 shrink-0 text-[#9A3412]" />
                <span>
                  Dictar RIF y teléfono en voz alta para cada Pago Móvil y
                  fotografiar pantallas de clientes.
                </span>
              </li>
            </ul>
          </div>

          {/* Columna 2: Con Menu4D */}
          <div className="rounded-3xl bg-white p-8 ring-1 ring-black/[0.07] md:p-10">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#2E5A44]/15 text-[#2E5A44]">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span className="text-sm font-semibold uppercase tracking-wider text-[#2E5A44]">
                Con Menu4D en sala
              </span>
            </div>

            <h3 className="mt-5 font-display text-2xl font-semibold text-[#141413]">
              Las 12 mesas piden, repiten ronda y pagan en paralelo.
            </h3>

            <ul className="mt-7 space-y-4 text-[15px] leading-relaxed text-[#141413]">
              <li className="flex items-start gap-3">
                <Check className="mt-1 h-4 w-4 shrink-0 text-[#2E5A44]" />
                <span>
                  Carta digital visual por QR con fotografía apetitosa de cada
                  plato que acelera la decisión y eleva el ticket promedio.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-1 h-4 w-4 shrink-0 text-[#2E5A44]" />
                <span>
                  Precios base en USD convertidos automáticamente a la tasa BCV
                  oficial con redondeo bancario exacto.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-1 h-4 w-4 shrink-0 text-[#2E5A44]" />
                <span>
                  Comandas identificadas por mesa directo al KDS de cocina con
                  cronómetro en tiempo real.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-1 h-4 w-4 shrink-0 text-[#2E5A44]" />
                <span>
                  Autopago local con copia en un toque para Pago Móvil y Zelle,
                  propina opcional del 10% y reseña inmediata.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* TARJETA DE SUSCRIPCIÓN ÚNICA CON ESTILO EDITORIAL CÁLIDO */}
        <div className="mt-12 rounded-3xl bg-[#FAF8F4] p-8 ring-1 ring-[#141413]/[0.08] md:p-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-block rounded-full bg-[#E84A27]/12 px-3.5 py-1 font-numeric text-xs font-semibold text-[#E84A27]">
                Modelo transparente · Sin letras pequeñas
              </span>
              <h3 className="font-display text-3xl font-semibold leading-tight text-[#141413] md:text-4xl">
                Una sola suscripción plana por local.{" "}
                <span className="text-[#2E5A44]">0% comisión por venta.</span>
              </h3>
              <p className="max-w-xl text-base leading-relaxed text-[#57534E]">
                Tu facturación entra íntegra a tus cuentas bancarias en
                Venezuela o Zelle. Incluye códigos QR ilimitados por mesa,
                carta digital visual autogestionable, motor BCV automático y
                pantallas KDS ilimitadas.
              </p>

              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2 text-sm font-medium text-[#141413]">
                <span className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#2E5A44]" /> Mesas y QRs ilimitados
                </span>
                <span className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#2E5A44]" /> Carta digital visual de alta conversión
                </span>
                <span className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#2E5A44]" /> Pantallas Cocina KDS sin límite
                </span>
                <span className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#2E5A44]" /> Pago Móvil, Zelle y Efectivo BCV
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col items-start lg:items-end justify-center">
              <div className="w-full max-w-sm rounded-2xl bg-[#F0ECE2] p-7">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                  Licencia integral restaurante
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-numeric text-4xl font-bold text-[#141413]">
                    $49
                  </span>
                  <span className="text-sm text-[#57534E]">
                    / mes · pagadero en Bs. BCV
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                  Activación llave en mano de tu carta en 48 horas. Sin
                  contratos de permanencia ni hardware propietario.
                </p>
                <a
                  href="#simulador-en-vivo"
                  className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-[#141413] text-sm font-semibold text-[#F7F5F0] transition-colors hover:bg-[#E84A27]"
                >
                  Solicitar demo en mi restaurante
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PIE EDITORIAL LIMPIO */}
      <footer className="border-t border-black/[0.06] py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 text-sm text-[#635E55] lg:px-8">
          <div className="flex items-center gap-3">
            <span className="font-display font-semibold text-[#141413]">
              Menu4D
            </span>
            <span>· Carta digital por QR, Cocina KDS y precios al BCV.</span>
          </div>
          <span className="font-numeric text-xs">
            Venezuela · Tasa BCV activa {formattedRate}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function HomePage() {
  return <LandingContent />;
}
