"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BellRing,
  ChefHat,
  Clock,
  ExternalLink,
  Plus,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  useSimulation,
  type KdsOrderStatus,
} from "@/context/simulation-context";
import { useDemoBrand } from "@/context/demo-brand-context";

function formatStopwatch(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/** Timbre sintetizado por Web Audio API (doble campana limpia de pase de cocina, cero .mp3 externos) */
function playKitchenPassBell() {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + startOffset);

      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.24, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + startOffset + duration
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration);
    };

    playTone(659.25, 0, 0.38); // Mi5
    playTone(880.0, 0.16, 0.55); // La5
  } catch {
    // Bloqueado si el navegador aún no recibió interacción
  }
}

export default function FullscreenCocinaKdsPage() {
  const { brand, dishes } = useDemoBrand();
  const {
    kdsTickets,
    advanceKdsTicket,
    submitOrderForTable,
    floorAlerts,
    resolveFloorAlert,
  } = useSimulation();

  const [filter, setFilter] = useState<"ACTIVAS" | KdsOrderStatus>("ACTIVAS");
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [clockLabel, setClockLabel] = useState<string>("");

  const knownTicketIdsRef = useRef<Set<string> | null>(null);

  // Reloj en vivo de cocina
  useEffect(() => {
    const updateClock = () => {
      setClockLabel(
        new Intl.DateTimeFormat("es-VE", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(new Date())
      );
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Detectar llegada de pedido NUEVO en vivo y disparar campana sonora si está activa
  useEffect(() => {
    if (knownTicketIdsRef.current === null) {
      knownTicketIdsRef.current = new Set(kdsTickets.map((t) => t.id));
      return;
    }

    let hasBrandNew = false;
    for (const ticket of kdsTickets) {
      if (!knownTicketIdsRef.current.has(ticket.id)) {
        knownTicketIdsRef.current.add(ticket.id);
        if (ticket.status === "NUEVO") {
          hasBrandNew = true;
        }
      }
    }

    if (hasBrandNew && soundEnabled) {
      playKitchenPassBell();
    }
  }, [kdsTickets, soundEnabled]);

  const visibleTickets = useMemo(() => {
    if (filter === "ACTIVAS") {
      return kdsTickets.filter((t) => t.status !== "LISTO");
    }
    return kdsTickets.filter((t) => t.status === filter);
  }, [filter, kdsTickets]);

  const counts = useMemo(
    () => ({
      activas: kdsTickets.filter((t) => t.status !== "LISTO").length,
      nuevo: kdsTickets.filter((t) => t.status === "NUEVO").length,
      corriendo: kdsTickets.filter((t) => t.status === "CORRIENDO").length,
      listo: kdsTickets.filter((t) => t.status === "LISTO").length,
    }),
    [kdsTickets]
  );

  const activeAlerts = useMemo(
    () => floorAlerts.filter((a) => !a.resolved),
    [floorAlerts]
  );

  const simulateIncomingOrder = useCallback(() => {
    const randomTable = [3, 5, 7, 8, 10, 12][
      Math.floor(Math.random() * 6)
    ];
    const dishA = dishes[Math.floor(Math.random() * Math.min(3, dishes.length))] ?? dishes[0];
    const dishB = dishes[dishes.length - 1] ?? dishes[0];
    submitOrderForTable(randomTable, [
      {
        dishId: dishA.id,
        name: dishA.name,
        shortName: dishA.shortName,
        quantity: 2,
        unitPriceUsd: dishA.basePriceUsd,
      },
      {
        dishId: dishB.id,
        name: dishB.name,
        shortName: dishB.shortName,
        quantity: 2,
        unitPriceUsd: dishB.basePriceUsd,
      },
    ]);
  }, [dishes, submitOrderForTable]);

  return (
    <div
      data-surface="ops"
      className="theme-ops flex min-h-dvh flex-col bg-[#0D0E11] text-[#F3F4F6]"
    >
      {/* CABECERA KDS DE ALTA VELOCIDAD */}
      <header className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] bg-[#12141A] px-6 py-4">
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F59E0B]/15 text-[#F59E0B]">
            <ChefHat className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-bold tracking-tight text-white">
                {brand.restaurantName} · Cocina KDS
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/15 px-2.5 py-0.5 font-numeric text-xs font-semibold text-[#34D399]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                En vivo · {clockLabel}
              </span>
            </div>
            <p className="text-xs text-[#8A8F9E]">
              Sincronizado en tiempo real con QRs de salón (/mesa/1 – /mesa/12)
            </p>
          </div>
        </div>

        {/* Filtros de estado */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "ACTIVAS", label: `Activas (${counts.activas})` },
              { id: "NUEVO", label: `Nuevas (${counts.nuevo})` },
              { id: "CORRIENDO", label: `En plancha (${counts.corriendo})` },
              { id: "LISTO", label: `Listas (${counts.listo})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`h-9 rounded-full px-4 font-numeric text-xs font-semibold transition-colors ${
                  active
                    ? "bg-white text-[#0D0E11]"
                    : "bg-[#191C24] text-[#9CA3AF] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Controles de timbre sonoro + Simulación + Enlaces rápidos */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playKitchenPassBell();
            }}
            className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-xs font-semibold ring-1 transition-colors ${
              soundEnabled
                ? "bg-[#10B981]/15 text-[#34D399] ring-[#10B981]/30"
                : "bg-[#191C24] text-[#9CA3AF] ring-white/10"
            }`}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-4 w-4" /> Sonido activo
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4" /> Silenciado
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playKitchenPassBell();
              simulateIncomingOrder();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F59E0B] px-4 text-xs font-bold text-[#0D0E11] hover:opacity-95"
          >
            <Plus className="h-3.5 w-3.5" />
            Simular comanda
          </button>

          <Link
            href="/mesa/5"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#191C24] px-3.5 text-xs font-medium text-[#D1D5DB] ring-1 ring-white/10 hover:text-white"
          >
            QR Mesa 5 <ExternalLink className="h-3 w-3" />
          </Link>
          <Link
            href="/admin"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#191C24] px-3.5 text-xs font-medium text-[#D1D5DB] ring-1 ring-white/10 hover:text-white"
          >
            Admin / Caja <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </header>

      {/* CINTA DE ALERTAS DE SALÓN SI ALGUNA MESA LLAMÓ AL MESONERO */}
      {activeAlerts.length > 0 && (
        <div className="border-b border-[#F59E0B]/30 bg-[#F59E0B]/10 px-6 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              {activeAlerts.slice(0, 3).map((alert) => (
                <div
                  key={alert.id}
                  className="inline-flex items-center gap-2.5 rounded-xl bg-[#151820] px-3.5 py-2 ring-1 ring-[#F59E0B]/40"
                >
                  <BellRing className="h-4 w-4 text-[#F59E0B] animate-bounce" />
                  <span className="font-numeric text-sm font-bold text-white">
                    MESA {alert.tableNumber}
                  </span>
                  <span className="text-xs text-[#E5E7EB]">{alert.reason}</span>
                  <button
                    type="button"
                    onClick={() => resolveFloorAlert(alert.id)}
                    className="ml-1 rounded-lg bg-[#F59E0B] px-2.5 py-1 text-[11px] font-bold text-[#0D0E11]"
                  >
                    Atendido
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* GRILLA DE COMANDAS A PANTALLA COMPLETA LEGIBLE A 2 METROS */}
      <main className="flex-1 p-6">
        {visibleTickets.length === 0 ? (
          <div className="flex h-[60vh] flex-col items-center justify-center text-center">
            <ChefHat className="h-12 w-12 text-[#374151]" />
            <h2 className="mt-4 text-xl font-semibold text-white">
              Sin comandas en esta vista
            </h2>
            <p className="mt-1 max-w-md text-sm text-[#8A8F9E]">
              Envía un pedido desde <Link href="/mesa/5" className="text-[#F59E0B] underline">/mesa/5</Link> o pulsa &ldquo;Simular comanda&rdquo; arriba para probar la recepción sonora en vivo.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {visibleTickets.map((ticket) => {
              const isLate =
                ticket.status !== "LISTO" && ticket.elapsedSeconds >= 480;
              const isNew = ticket.status === "NUEVO";
              const isDone = ticket.status === "LISTO";

              return (
                <article
                  key={ticket.id}
                  className={`flex flex-col justify-between rounded-2xl bg-[#151820] p-6 transition-all ${
                    isNew
                      ? "ring-2 ring-[#F59E0B]"
                      : isLate
                      ? "ring-1 ring-[#EF4444]"
                      : "ring-1 ring-white/[0.08]"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-numeric text-3xl font-bold tracking-tight text-white">
                          MESA {ticket.tableNumber}
                        </span>
                        <div className="mt-1.5 flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 font-numeric text-sm font-semibold ${
                              isLate ? "text-[#F87171]" : "text-[#9CA3AF]"
                            }`}
                          >
                            <Clock className="h-4 w-4" />
                            {formatStopwatch(ticket.elapsedSeconds)}
                          </span>
                        </div>
                      </div>

                      {isNew && (
                        <span className="rounded-full bg-[#F59E0B] px-3 py-1 font-numeric text-xs font-bold text-[#0D0E11]">
                          NUEVO
                        </span>
                      )}
                      {ticket.status === "CORRIENDO" && (
                        <span className="rounded-full bg-[#EF4444]/20 px-3 py-1 font-numeric text-xs font-bold text-[#F87171]">
                          EN PLANCHA
                        </span>
                      )}
                      {isDone && (
                        <span className="rounded-full bg-[#10B981]/20 px-3 py-1 font-numeric text-xs font-bold text-[#34D399]">
                          LISTO ✓
                        </span>
                      )}
                    </div>

                    <ul className="mt-6 space-y-3">
                      {ticket.items.map((item) => (
                        <li
                          key={`${ticket.id}-${item.dishId}`}
                          className="flex items-baseline gap-3 text-lg leading-snug"
                        >
                          <span className="font-numeric text-xl font-bold text-[#F59E0B]">
                            {item.quantity}×
                          </span>
                          <span className="font-semibold text-white">
                            {item.name}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {ticket.note && (
                      <div className="mt-4 rounded-xl bg-[#EF4444]/15 px-3.5 py-2.5 text-sm font-medium text-[#FCA5A5]">
                        Atención: {ticket.note}
                      </div>
                    )}
                  </div>

                  {!isDone && (
                    <button
                      type="button"
                      onClick={() => advanceKdsTicket(ticket.id)}
                      className={`mt-7 flex h-12 w-full items-center justify-center rounded-xl text-sm font-bold transition-opacity hover:opacity-95 ${
                        isNew
                          ? "bg-white text-[#0D0E11]"
                          : "bg-[#10B981] text-[#0D0E11]"
                      }`}
                    >
                      {isNew
                        ? "Iniciar marcha en plancha"
                        : "Despachar orden lista ✓"}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
