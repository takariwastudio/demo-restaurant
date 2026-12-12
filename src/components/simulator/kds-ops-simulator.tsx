"use client";

import React, { useState } from "react";
import {
  BellRing,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  RefreshCw,
  Star,
  Wallet,
  X,
} from "lucide-react";
import { useBcvRate } from "@/hooks/use-bcv-rate";
import { useDemoBrand } from "@/context/demo-brand-context";
import { isValidBcvRate } from "@/lib/bcv";
import {
  useSimulation,
  type KdsOrderStatus,
} from "@/context/simulation-context";

function formatStopwatch(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function StatusPill({ status }: { status: KdsOrderStatus }) {
  if (status === "NUEVO") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#F59E0B]/15 px-2.5 py-1 font-numeric text-[11px] font-bold tracking-wider text-[#F59E0B]">
        NUEVO
      </span>
    );
  }
  if (status === "CORRIENDO") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#EF4444]/15 px-2.5 py-1 font-numeric text-[11px] font-bold tracking-wider text-[#F87171]">
        EN PLANCHA
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[#10B981]/15 px-2.5 py-1 font-numeric text-[11px] font-bold tracking-wider text-[#34D399]">
      LISTO ✓
    </span>
  );
}

export function KdsOpsSimulator() {
  const { brand } = useDemoBrand();
  const {
    rate,
    formattedRate,
    formattedUpdatedAt,
    isSyncing,
    isFallback,
    isManualOverride,
    refreshRate,
    setManualRate,
    restoreOfficialRate,
    toVes,
    formatUsd,
    formatVes,
  } = useBcvRate();

  const {
    waitingTablesCount,
    activeTablesCount,
    kdsTickets,
    advanceKdsTicket,
    floorAlerts,
    unresolvedAlertsCount,
    resolveFloorAlert,
    reportedPayments,
    cashboxClosedUsd,
    reconcilePayment,
    table5Review,
  } = useSimulation();

  const [bcvPopoverOpen, setBcvPopoverOpen] = useState(false);
  const [manualInput, setManualInput] = useState<string>("");

  const activeKitchenTickets = kdsTickets.filter((t) => t.status !== "LISTO");
  const cashboxVes = toVes(cashboxClosedUsd);
  const pendingPayments = reportedPayments.filter(
    (p) => p.status === "pendiente"
  );

  const handleApplyManualRate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(manualInput.replace(",", "."));
    if (!isValidBcvRate(parsed)) return;
    setManualRate(parsed);
    setBcvPopoverOpen(false);
    setManualInput("");
  };

  return (
    <div
      data-surface="ops"
      className="isolate theme-ops relative flex min-h-[780px] w-full flex-col overflow-hidden rounded-[28px] bg-[#0D0E11] text-[#F3F4F6] ring-1 ring-white/[0.08] shadow-[0_28px_70px_-20px_rgba(0,0,0,0.45)]"
    >
      {/* CABECERA LIMPIA ESTILO LINEAR / SQUARE + POPOVER DISCRETO BCV */}
      <header className="relative flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.06] px-6 py-5">
        <div className="flex items-center gap-3">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#10B981]" />
          </span>
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-white">
              {brand.restaurantName} · Consola en Vivo
            </h3>
            <p className="text-xs text-[#8A8F9E]">
              Cocina KDS · Salón ({brand.tableCount} mesas) · Conciliación de Caja
            </p>
          </div>
        </div>

        {/* Píldora discreta BCV que abre Popover al hacer clic */}
        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setManualInput(rate.toFixed(2));
              setBcvPopoverOpen((v) => !v);
            }}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-[#17191F] px-3.5 text-xs font-medium text-[#E5E7EB] ring-1 ring-white/[0.08] transition-colors hover:bg-[#1E2129]"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isManualOverride
                  ? "bg-[#F59E0B]"
                  : isFallback
                  ? "bg-[#EF4444]"
                  : "bg-[#10B981]"
              }`}
            />
            <span className="text-[#8A8F9E]">BCV:</span>
            <strong className="font-numeric text-white">{formattedRate}</strong>
            {isManualOverride && (
              <span className="font-numeric text-[10px] font-semibold text-[#F59E0B]">
                Manual
              </span>
            )}
            <ChevronDown className="h-3.5 w-3.5 text-[#8A8F9E]" />
          </button>

          <button
            type="button"
            onClick={() => void refreshRate({ clearManual: true })}
            title="Sincronizar tasa BCV oficial"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#17191F] text-[#8A8F9E] ring-1 ring-white/[0.08] transition-colors hover:text-white"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
            />
          </button>

          {/* POPOVER DISCRETO DE AJUSTE DE TASA BCV */}
          {bcvPopoverOpen && (
            <div className="absolute right-0 top-12 z-50 w-80 rounded-2xl bg-[#181A21] p-4 ring-1 ring-white/15 shadow-2xl">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-white">
                    Tasa de Cambio BCV
                  </p>
                  <p className="mt-0.5 font-numeric text-[11px] text-[#8A8F9E]">
                    {isManualOverride
                      ? "Modo manual de contingencia activo"
                      : `Sincronizado · ${formattedUpdatedAt}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBcvPopoverOpen(false)}
                  className="rounded-lg p-1 text-[#8A8F9E] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleApplyManualRate} className="mt-3.5 space-y-2.5">
                <label className="block text-[11px] text-[#9CA3AF]">
                  Ajuste manual en Caja (actualiza Mesa 5 en vivo):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    maxLength={10}
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="Ej. 50.00"
                    className="h-9 flex-1 rounded-xl bg-[#0D0E11] px-3 font-numeric text-xs text-white ring-1 ring-white/10 focus:outline-none focus:ring-[#F59E0B]"
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-xl bg-white px-3.5 text-xs font-semibold text-[#0D0E11] hover:bg-white/90"
                  >
                    Aplicar
                  </button>
                </div>

                {isManualOverride && (
                  <button
                    type="button"
                    onClick={() => {
                      void restoreOfficialRate();
                      setBcvPopoverOpen(false);
                    }}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-xl bg-[#10B981]/15 text-xs font-semibold text-[#34D399]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Restaurar tasa oficial BCV
                  </button>
                )}
              </form>
            </div>
          )}
        </div>
      </header>

      {/* RESUMEN OPERATIVO RESPIRABLE */}
      <div className="grid grid-cols-3 gap-4 border-b border-white/[0.06] px-6 py-4">
        <div>
          <p className="text-[11px] font-medium text-[#8A8F9E]">Salón activo</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-numeric text-xl font-bold text-white">
              {activeTablesCount} mesas
            </span>
            <span
              className={`font-numeric text-xs font-medium ${
                waitingTablesCount > 0 ? "text-[#F87171]" : "text-[#34D399]"
              }`}
            >
              · {waitingTablesCount} esperando
            </span>
          </div>
        </div>

        <div>
          <p className="text-[11px] font-medium text-[#8A8F9E]">En cocina</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-numeric text-xl font-bold text-white">
              {activeKitchenTickets.length}
            </span>
            <span className="text-xs text-[#8A8F9E]">comandas</span>
          </div>
        </div>

        <div>
          <p className="text-[11px] font-medium text-[#8A8F9E]">
            Caja del turno
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className="font-numeric text-xl font-bold text-[#34D399]">
              {formatUsd(cashboxClosedUsd)}
            </span>
            <span className="font-numeric text-xs text-[#8A8F9E]">
              {formatVes(cashboxVes)}
            </span>
          </div>
        </div>
      </div>

      {/* ÁREA PRINCIPAL CON ESPACIADO AMPLIO (p-6) Y JERARQUÍA CLARA */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* ALERTAS EN VIVO DE SALÓN (CUANDO EL COMENSAL LLAMA AL MESONERO) */}
        {unresolvedAlertsCount > 0 && (
          <div className="space-y-3">
            {floorAlerts
              .filter((a) => !a.resolved)
              .map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center justify-between gap-4 rounded-2xl bg-[#F59E0B]/10 p-4 ring-1 ring-[#F59E0B]/35"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B]/20 text-[#F59E0B]">
                      <BellRing className="h-5 w-5 animate-bounce" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-numeric text-base font-bold text-white">
                          MESA {alert.tableNumber}
                        </span>
                        <span className="font-numeric text-xs text-[#F59E0B]">
                          · {alert.createdAtLabel}
                        </span>
                      </div>
                      <p className="truncate text-sm text-[#E5E7EB]">
                        {alert.reason}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => resolveFloorAlert(alert.id)}
                    className="h-9 shrink-0 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0D0E11] transition-opacity hover:opacity-90"
                  >
                    Atender mesa
                  </button>
                </div>
              ))}
          </div>
        )}

        {/* PAGOS REPORTADOS EN MESA PARA CONCILIAR EN CAJA */}
        {reportedPayments.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8A8F9E]">
                Pagos desde mesa ({pendingPayments.length} pendientes)
              </span>
            </div>

            {reportedPayments.slice(0, 2).map((pay) => (
              <div
                key={pay.id}
                className="flex items-center justify-between gap-4 rounded-2xl bg-[#151820] p-4 ring-1 ring-white/[0.07]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#34D399]">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-numeric text-sm font-bold text-white">
                        MESA {pay.tableNumber}
                      </span>
                      <span className="text-sm font-medium text-[#D1D5DB]">
                        {pay.methodLabel}
                      </span>
                      <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-numeric text-xs text-[#F59E0B]">
                        {pay.reference}
                      </span>
                    </div>
                    <p className="mt-0.5 font-numeric text-xs text-[#9CA3AF]">
                      <strong className="text-white">
                        {formatUsd(pay.totalUsd)}
                      </strong>{" "}
                      · {formatVes(pay.totalVes)}
                      {pay.includesService10 ? " (incluye 10% servicio)" : ""}
                    </p>
                  </div>
                </div>

                {pay.status === "pendiente" ? (
                  <button
                    type="button"
                    onClick={() => reconcilePayment(pay.id)}
                    className="h-9 shrink-0 rounded-xl bg-[#10B981] px-4 text-xs font-bold text-[#0D0E11] transition-opacity hover:opacity-90"
                  >
                    Conciliar pago
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-numeric text-xs font-semibold text-[#34D399]">
                    <CheckCircle2 className="h-4 w-4" /> Conciliado
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        {/* TARJETAS DE COMANDAS KDS: LIMPIAS, SIN BORDES REDUNDANTES, MESA Y PLATOS PROTAGONISTAS */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8A8F9E]">
              Cola de Cocina · Orden de llegada
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {kdsTickets.map((ticket) => {
              const isTable5 = ticket.tableNumber === 5;
              const isDone = ticket.status === "LISTO";

              return (
                <div
                  key={ticket.id}
                  className={`flex flex-col justify-between rounded-2xl bg-[#151820] p-5 transition-all ${
                    ticket.status === "NUEVO"
                      ? "ring-1 ring-[#F59E0B]/60"
                      : isDone
                      ? "opacity-65 ring-1 ring-white/[0.05]"
                      : "ring-1 ring-white/[0.07]"
                  }`}
                >
                  <div>
                    {/* Cabecera limpia: MESA X grande + Cronómetro + Estado */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-numeric text-2xl font-bold tracking-tight text-white">
                            MESA {ticket.tableNumber}
                          </span>
                          {isTable5 && (
                            <span className="rounded-full bg-[#E84A27]/20 px-2.5 py-0.5 text-[10px] font-semibold text-[#FB923C]">
                              En vivo QR
                            </span>
                          )}
                        </div>
                        <span className="mt-1 inline-flex items-center gap-1.5 font-numeric text-xs text-[#8A8F9E]">
                          <Clock className="h-3.5 w-3.5" />
                          {formatStopwatch(ticket.elapsedSeconds)} en pantalla
                        </span>
                      </div>

                      <StatusPill status={ticket.status} />
                    </div>

                    {/* Lista protagonista de platos: tipografía grande y limpia */}
                    <ul className="mt-5 space-y-2.5">
                      {ticket.items.map((item) => (
                        <li
                          key={`${ticket.id}-${item.dishId}`}
                          className="flex items-baseline gap-3 text-[16px] leading-snug"
                        >
                          <span className="font-numeric text-base font-bold text-[#F59E0B]">
                            {item.quantity}×
                          </span>
                          <span className="font-medium text-white">
                            {item.name}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {ticket.note && (
                      <p className="mt-3.5 rounded-xl bg-[#EF4444]/10 px-3 py-2 text-xs font-medium text-[#FCA5A5]">
                        Nota: {ticket.note}
                      </p>
                    )}
                  </div>

                  {!isDone && (
                    <button
                      type="button"
                      onClick={() => advanceKdsTicket(ticket.id)}
                      className={`mt-6 flex h-10 w-full items-center justify-center rounded-xl text-xs font-semibold transition-colors ${
                        ticket.status === "NUEVO"
                          ? "bg-white text-[#0D0E11] hover:bg-white/90"
                          : "bg-[#10B981] text-[#0D0E11] hover:opacity-95"
                      }`}
                    >
                      {ticket.status === "NUEVO"
                        ? "Iniciar preparación"
                        : "Marcar orden lista ✓"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {table5Review && (
          <div className="flex items-center justify-between rounded-2xl bg-[#151820] px-5 py-3.5 text-xs ring-1 ring-white/[0.06]">
            <span className="flex items-center gap-2 text-[#E5E7EB]">
              <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" />
              Reseña recibida de <strong>Mesa 5</strong>:{" "}
              <strong className="font-numeric text-[#F59E0B]">
                {table5Review.stars}.0 ★
              </strong>
            </span>
            <span className="font-numeric text-[#8A8F9E]">
              {table5Review.submittedAtLabel}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
