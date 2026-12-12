"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  BellRing,
  Check,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  Clock,
  ExternalLink,
  LayoutGrid,
  RefreshCw,
  Star,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useBcvRate } from "@/hooks/use-bcv-rate";
import { useDemoBrand } from "@/context/demo-brand-context";
import { useSimulation } from "@/context/simulation-context";
import { isValidBcvRate, roundBankers } from "@/lib/bcv";

function formatStopwatch(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function AdminOwnerDashboardPage() {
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
    activeTablesCount,
    tables,
    hourlyMetrics,
    reviews,
    kdsTickets,
    advanceKdsTicket,
    floorAlerts,
    resolveFloorAlert,
    reportedPayments,
    cashboxClosedUsd,
    reconcilePayment,
  } = useSimulation();

  const [selectedTableNumber, setSelectedTableNumber] = useState<number>(5);
  const [bcvPopoverOpen, setBcvPopoverOpen] = useState<boolean>(false);
  const [manualInput, setManualInput] = useState<string>("");

  const activeKitchenTickets = useMemo(
    () => kdsTickets.filter((t) => t.status !== "LISTO"),
    [kdsTickets]
  );

  const pendingPayments = useMemo(
    () => reportedPayments.filter((p) => p.status === "pendiente"),
    [reportedPayments]
  );

  const unresolvedAlerts = useMemo(
    () => floorAlerts.filter((a) => !a.resolved),
    [floorAlerts]
  );

  const cashboxVes = toVes(cashboxClosedUsd);

  // Consumo abierto en salón (cuentas aún abiertas en las 12 mesas)
  const openSalonUsd = useMemo(
    () =>
      roundBankers(
        tables.reduce(
          (sum, t) =>
            sum +
            t.billItems.reduce(
              (acc, item) => acc + item.unitPriceUsd * item.quantity,
              0
            ),
          0
        ),
        2
      ),
    [tables]
  );

  const selectedTable = useMemo(
    () =>
      tables.find((t) => t.tableNumber === selectedTableNumber) ?? tables[4],
    [selectedTableNumber, tables]
  );

  const selectedTableTotalUsd = useMemo(
    () =>
      selectedTable
        ? roundBankers(
            selectedTable.billItems.reduce(
              (acc, i) => acc + i.unitPriceUsd * i.quantity,
              0
            ),
            2
          )
        : 0,
    [selectedTable]
  );

  const maxHourlySales = useMemo(
    () => Math.max(200, ...hourlyMetrics.map((m) => m.salesUsd)),
    [hourlyMetrics]
  );

  const avgStars = useMemo(() => {
    if (reviews.length === 0) return "4.9";
    const avg =
      reviews.reduce((acc, r) => acc + r.stars, 0) / reviews.length;
    return avg.toFixed(1);
  }, [reviews]);

  // Desglose estimado + conciliado por método de pago en Caja
  const paymentBreakdown = useMemo(() => {
    const reconciled = reportedPayments.filter((p) => p.status === "conciliado");
    const extraPm = reconciled
      .filter((p) => p.method === "pago-movil")
      .reduce((s, p) => s + p.totalUsd, 0);
    const extraZelle = reconciled
      .filter((p) => p.method === "zelle")
      .reduce((s, p) => s + p.totalUsd, 0);
    const extraCash = reconciled
      .filter((p) => p.method === "efectivo")
      .reduce((s, p) => s + p.totalUsd, 0);
    const extraPos = reconciled
      .filter((p) => p.method === "punto-venta")
      .reduce((s, p) => s + p.totalUsd, 0);

    return [
      { label: "Pago Móvil BCV", usd: roundBankers(214.5 + extraPm, 2) },
      { label: "Zelle USD", usd: roundBankers(148.0 + extraZelle, 2) },
      { label: "Punto / Biopago", usd: roundBankers(82.0 + extraPos, 2) },
      { label: "Efectivo ($ / Bs.)", usd: roundBankers(42.0 + extraCash, 2) },
    ];
  }, [reportedPayments]);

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
      className="theme-ops min-h-dvh bg-[#0D0E11] text-[#F3F4F6]"
    >
      {/* BARRA SUPERIOR EJECUTIVA + CONTROL DE TASA BCV */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#12141A] px-6 py-4">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#34D399]">
              <LayoutGrid className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-lg font-bold tracking-tight text-white">
                  Todo tu local · En vivo
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/15 px-2.5 py-0.5 text-xs font-semibold text-[#34D399]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  Turno abierto
                </span>
              </div>
              <p className="text-xs text-[#8A8F9E]">
                {brand.restaurantName} ({brand.city}) · Salón ({brand.tableCount} mesas), Cocina, Caja BCV y Métricas
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Navegación rápida del ecosistema */}
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-full bg-[#191C24] px-3.5 text-xs font-medium text-[#D1D5DB] ring-1 ring-white/10 hover:text-white"
            >
              Landing
            </Link>
            <Link
              href="/mesa/5"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#191C24] px-3.5 text-xs font-medium text-[#D1D5DB] ring-1 ring-white/10 hover:text-white"
            >
              QR Mesa 5 <ExternalLink className="h-3 w-3" />
            </Link>
            <Link
              href="/cocina"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#191C24] px-3.5 text-xs font-medium text-[#D1D5DB] ring-1 ring-white/10 hover:text-white"
            >
              Monitor KDS <ExternalLink className="h-3 w-3" />
            </Link>

            {/* Control BCV con Popover discreto */}
            <div className="relative flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setManualInput(rate.toFixed(2));
                  setBcvPopoverOpen((v) => !v);
                }}
                className="inline-flex h-9 items-center gap-2 rounded-full bg-[#191C24] px-4 text-xs font-medium text-white ring-1 ring-white/15 hover:bg-[#222631]"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isManualOverride
                      ? "bg-[#F59E0B]"
                      : isFallback
                      ? "bg-[#EF4444]"
                      : "bg-[#10B981]"
                  }`}
                />
                <span className="text-[#9CA3AF]">BCV:</span>
                <strong className="font-numeric">{formattedRate}</strong>
                <span className="text-[11px] text-[#9CA3AF]">
                  · {isManualOverride ? "Manual" : "Sincronizado"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#9CA3AF]" />
              </button>

              <button
                type="button"
                onClick={() => void refreshRate({ clearManual: true })}
                title="Forzar sincronización con BCV"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#191C24] text-[#9CA3AF] ring-1 ring-white/10 hover:text-white"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
                />
              </button>

              {bcvPopoverOpen && (
                <div className="absolute right-0 top-12 z-50 w-80 rounded-2xl bg-[#181A21] p-4 ring-1 ring-white/15 shadow-2xl">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-white">
                        Control Cambiario de Caja
                      </p>
                      <p className="mt-0.5 font-numeric text-[11px] text-[#8A8F9E]">
                        {isManualOverride
                          ? "Tasa manual activa en todo el local"
                          : `BCV oficial · Act. ${formattedUpdatedAt}`}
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

                  <form
                    onSubmit={handleApplyManualRate}
                    className="mt-3.5 space-y-2.5"
                  >
                    <label className="block text-[11px] text-[#9CA3AF]">
                      Ajuste manual de emergencia (Bs. / USD):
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
                        className="h-9 rounded-xl bg-white px-3.5 text-xs font-semibold text-[#0D0E11]"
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
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] p-6 space-y-6">
        {/* FILA SUPERIOR DE 4 INDICADORES CLAVE */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-[#151820] p-5 ring-1 ring-white/[0.07]">
            <p className="text-xs font-medium text-[#8A8F9E]">Salón en vivo</p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-numeric text-3xl font-bold text-white">
                {activeTablesCount} / 12
              </span>
              <span className="text-xs font-medium text-[#34D399]">
                {unresolvedAlerts.length === 0
                  ? "0 esperando"
                  : `${unresolvedAlerts.length} alerta(s)`}
              </span>
            </div>
            <p className="mt-1 font-numeric text-xs text-[#8A8F9E]">
              Consumo abierto en mesas: {formatUsd(openSalonUsd)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#151820] p-5 ring-1 ring-white/[0.07]">
            <p className="text-xs font-medium text-[#8A8F9E]">Cocina KDS</p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-numeric text-3xl font-bold text-white">
                {activeKitchenTickets.length} pedidos
              </span>
              <span className="text-xs text-[#F59E0B]">Por orden de llegada</span>
            </div>
            <p className="mt-1 text-xs text-[#8A8F9E]">
              Tiempo medio de despacho: <span className="font-numeric">06:20</span>
            </p>
          </div>

          <div className="rounded-2xl bg-[#151820] p-5 ring-1 ring-white/[0.07]">
            <p className="text-xs font-medium text-[#8A8F9E]">
              Caja · Facturado en turno
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-numeric text-3xl font-bold text-[#34D399]">
                {formatUsd(cashboxClosedUsd)}
              </span>
              <span className="font-numeric text-xs text-[#9CA3AF]">
                {pendingPayments.length} por conciliar
              </span>
            </div>
            <p className="mt-1 font-numeric text-xs font-medium text-white/80">
              {formatVes(cashboxVes)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#151820] p-5 ring-1 ring-white/[0.07]">
            <p className="text-xs font-medium text-[#8A8F9E]">
              Reputación del turno
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="inline-flex items-center gap-1.5 font-numeric text-3xl font-bold text-white">
                {avgStars}
                <Star className="h-5 w-5 fill-[#F59E0B] text-[#F59E0B]" />
              </span>
              <span className="text-xs text-[#34D399]">Autopago activo</span>
            </div>
            <p className="mt-1 text-xs text-[#8A8F9E]">
              Ticket promedio: <span className="font-numeric">$24.80</span>
            </p>
          </div>
        </section>

        {/* BLOQUES 1 Y 2: MAPA INTERACTIVO DE LAS 12 MESAS + CAJA & CONCILIACIÓN */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* BLOQUE 1: SALÓN — MAPA INTERACTIVO DE LAS 12 MESAS */}
          <section className="xl:col-span-7 rounded-2xl bg-[#151820] p-6 ring-1 ring-white/[0.07] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white">
                  1. Salón · Mapa Interactivo de las 12 Mesas
                </h2>
                <p className="text-xs text-[#8A8F9E]">
                  Selecciona cualquier mesa para inspeccionar su cuenta en USD/Bs. o abrir su QR
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#9CA3AF]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#10B981]" /> Ocupada
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> Llamado / Pago
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#4B5563]" /> Libre
                </span>
              </div>
            </div>

            {/* Cuadrícula visual 4x3 de las 12 mesas */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {tables.map((table) => {
                const tableAlert = unresolvedAlerts.find(
                  (a) => a.tableNumber === table.tableNumber
                );
                const tablePendingPay = pendingPayments.find(
                  (p) => p.tableNumber === table.tableNumber
                );
                const tableKds = activeKitchenTickets.find(
                  (k) => k.tableNumber === table.tableNumber
                );
                const tableUsd = roundBankers(
                  table.billItems.reduce(
                    (s, i) => s + i.unitPriceUsd * i.quantity,
                    0
                  ),
                  2
                );
                const isSelected = table.tableNumber === selectedTableNumber;

                return (
                  <button
                    key={table.tableNumber}
                    type="button"
                    onClick={() => setSelectedTableNumber(table.tableNumber)}
                    className={`flex flex-col justify-between rounded-2xl p-3.5 text-left transition-all ${
                      isSelected
                        ? "bg-[#1F2430] ring-2 ring-white"
                        : tableAlert || tablePendingPay
                        ? "bg-[#F59E0B]/10 ring-1 ring-[#F59E0B]/50"
                        : table.occupied
                        ? "bg-[#0D0E11] ring-1 ring-white/[0.08] hover:bg-[#191D26]"
                        : "bg-[#0D0E11]/50 ring-1 ring-white/[0.04] opacity-65 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-numeric text-base font-bold text-white">
                        M{table.tableNumber}
                      </span>
                      {tableAlert ? (
                        <BellRing className="h-4 w-4 text-[#F59E0B] animate-bounce" />
                      ) : tablePendingPay ? (
                        <Wallet className="h-4 w-4 text-[#34D399]" />
                      ) : (
                        <span
                          className={`h-2 w-2 rounded-full ${
                            table.occupied ? "bg-[#10B981]" : "bg-[#4B5563]"
                          }`}
                        />
                      )}
                    </div>

                    <div className="mt-3">
                      {table.occupied ? (
                        <>
                          <p className="font-numeric text-sm font-bold text-white">
                            {formatUsd(tableUsd)}
                          </p>
                          <p className="mt-0.5 flex items-center justify-between text-[11px] text-[#8A8F9E]">
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3 w-3" /> {table.guests}
                            </span>
                            {tableKds && (
                              <span className="font-numeric text-[#F59E0B]">
                                KDS
                              </span>
                            )}
                          </p>
                        </>
                      ) : (
                        <p className="text-xs text-[#6B7280]">
                          Libre · {table.seats} puestos
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Inspector vivo de la mesa seleccionada */}
            {selectedTable && (
              <div className="rounded-2xl bg-[#0D0E11] p-4 ring-1 ring-white/[0.07]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-numeric text-lg font-bold text-white">
                        MESA {selectedTable.tableNumber}
                      </span>
                      <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] text-[#9CA3AF]">
                        {selectedTable.zone} · {selectedTable.guests}/
                        {selectedTable.seats} comensales
                      </span>
                    </div>
                    <p className="mt-1 font-numeric text-xs text-[#9CA3AF]">
                      Cuenta actual:{" "}
                      <strong className="text-white">
                        {formatUsd(selectedTableTotalUsd)}
                      </strong>{" "}
                      ({formatVes(toVes(selectedTableTotalUsd))})
                    </p>
                  </div>

                  <Link
                    href={`/mesa/${selectedTable.tableNumber}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-[#0D0E11] hover:bg-white/90"
                  >
                    Abrir QR /mesa/{selectedTable.tableNumber}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {selectedTable.billItems.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedTable.billItems.map((item) => (
                      <span
                        key={item.dishId}
                        className="rounded-lg bg-[#151820] px-2.5 py-1 text-xs text-[#D1D5DB] ring-1 ring-white/[0.06]"
                      >
                        <strong className="font-numeric text-[#F59E0B]">
                          {item.quantity}×
                        </strong>{" "}
                        {item.shortName}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* BLOQUE 2: CAJA, ARQUEO USD/BS. Y CONCILIACIÓN PAGO MÓVIL / ZELLE */}
          <section className="xl:col-span-5 rounded-2xl bg-[#151820] p-6 ring-1 ring-white/[0.07] flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-white">
                    2. Caja y Conciliación BCV
                  </h2>
                  <p className="text-xs text-[#8A8F9E]">
                    Arqueo multimoneda y verificación de referencias desde mesa
                  </p>
                </div>
                <Wallet className="h-5 w-5 text-[#34D399]" />
              </div>

              {/* Desglose por método venezolano */}
              <div className="grid grid-cols-2 gap-2.5">
                {paymentBreakdown.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-[#0D0E11] p-3.5 ring-1 ring-white/[0.06]"
                  >
                    <p className="text-[11px] text-[#8A8F9E]">{item.label}</p>
                    <p className="mt-1 font-numeric text-base font-bold text-white">
                      {formatUsd(item.usd)}
                    </p>
                    <p className="font-numeric text-[11px] text-[#34D399]">
                      {formatVes(toVes(item.usd))}
                    </p>
                  </div>
                ))}
              </div>

              {/* Cola viva de conciliación */}
              <div className="space-y-2.5 pt-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8A8F9E]">
                  Pagos reportados por clientes ({pendingPayments.length}{" "}
                  pendientes)
                </p>

                {reportedPayments.length === 0 ? (
                  <div className="rounded-xl bg-[#0D0E11] p-4 text-xs text-[#8A8F9E] ring-1 ring-white/[0.05]">
                    Cuando un cliente reporte un Pago Móvil o Zelle desde{" "}
                    <Link
                      href="/mesa/5"
                      className="text-[#F59E0B] underline"
                    >
                      /mesa/5
                    </Link>
                    , aparecerá aquí con su referencia lista para aprobar.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {reportedPayments.map((pay) => (
                      <div
                        key={pay.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-[#0D0E11] p-3.5 ring-1 ring-white/[0.07]"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-numeric text-xs font-bold text-white">
                              MESA {pay.tableNumber} · {pay.methodLabel}
                            </span>
                            <span className="rounded bg-white/[0.07] px-2 py-0.5 font-numeric text-[11px] text-[#F59E0B]">
                              {pay.reference}
                            </span>
                          </div>
                          <p className="mt-1 font-numeric text-xs text-[#9CA3AF]">
                            <strong className="text-white">
                              {formatUsd(pay.totalUsd)}
                            </strong>{" "}
                            · {formatVes(pay.totalVes)}
                          </p>
                        </div>

                        {pay.status === "pendiente" ? (
                          <button
                            type="button"
                            onClick={() => reconcilePayment(pay.id)}
                            className="h-8 shrink-0 rounded-xl bg-[#10B981] px-3.5 text-xs font-bold text-[#0D0E11]"
                          >
                            Conciliar ✓
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-numeric text-xs font-semibold text-[#34D399]">
                            <CheckCircle2 className="h-4 w-4" /> Aprobado
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {unresolvedAlerts.length > 0 && (
              <div className="space-y-2 border-t border-white/[0.07] pt-3">
                {unresolvedAlerts.slice(0, 2).map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#F59E0B]/10 px-3.5 py-2.5 ring-1 ring-[#F59E0B]/35"
                  >
                    <span className="truncate text-xs text-white">
                      <strong className="font-numeric text-[#F59E0B]">
                        MESA {alert.tableNumber}:
                      </strong>{" "}
                      {alert.reason}
                    </span>
                    <button
                      type="button"
                      onClick={() => resolveFloorAlert(alert.id)}
                      className="rounded-lg bg-[#F59E0B] px-2.5 py-1 text-[11px] font-bold text-[#0D0E11]"
                    >
                      Atender
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* BLOQUES 3 Y 4: COCINA EN VIVO + GRÁFICO DE MÉTRICAS POR HORA */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* BLOQUE 3: COCINA EN VIVO */}
          <section className="xl:col-span-6 rounded-2xl bg-[#151820] p-6 ring-1 ring-white/[0.07] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ChefHat className="h-5 w-5 text-[#F59E0B]" />
                <div>
                  <h2 className="text-base font-bold text-white">
                    3. Cocina · Cola en Tiempo Real
                  </h2>
                  <p className="text-xs text-[#8A8F9E]">
                    Vista sincronizada con el monitor de cocina (/cocina)
                  </p>
                </div>
              </div>
              <Link
                href="/cocina"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#F59E0B] hover:underline"
              >
                Pantalla completa <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {kdsTickets.slice(0, 4).map((ticket) => (
                <div
                  key={ticket.id}
                  className="flex flex-col justify-between rounded-xl bg-[#0D0E11] p-4 ring-1 ring-white/[0.07]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-numeric text-base font-bold text-white">
                        MESA {ticket.tableNumber}
                      </span>
                      <span className="inline-flex items-center gap-1 font-numeric text-xs text-[#9CA3AF]">
                        <Clock className="h-3 w-3" />
                        {formatStopwatch(ticket.elapsedSeconds)}
                      </span>
                    </div>
                    <ul className="mt-2.5 space-y-1 text-xs text-[#E5E7EB]">
                      {ticket.items.map((item) => (
                        <li key={`${ticket.id}-${item.dishId}`}>
                          <strong className="font-numeric text-[#F59E0B]">
                            {item.quantity}×
                          </strong>{" "}
                          {item.shortName}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {ticket.status !== "LISTO" ? (
                    <button
                      type="button"
                      onClick={() => advanceKdsTicket(ticket.id)}
                      className="mt-3 h-8 w-full rounded-lg bg-white/[0.08] text-xs font-semibold text-white hover:bg-white/15"
                    >
                      {ticket.status === "NUEVO"
                        ? "Pasar a plancha"
                        : "Marcar listo ✓"}
                    </button>
                  ) : (
                    <span className="mt-3 inline-block font-numeric text-xs font-semibold text-[#34D399]">
                      Despachado ✓
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* BLOQUE 4: MÉTRICAS — GRÁFICO DE VENTAS POR HORA */}
          <section className="xl:col-span-6 rounded-2xl bg-[#151820] p-6 ring-1 ring-white/[0.07] space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="h-5 w-5 text-[#34D399]" />
                <div>
                  <h2 className="text-base font-bold text-white">
                    4. Métricas · Ventas por Hora (Sábado)
                  </h2>
                  <p className="text-xs text-[#8A8F9E]">
                    Se actualiza en vivo al conciliar pagos en Caja
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#10B981]/15 px-3 py-1 font-numeric text-xs font-semibold text-[#34D399]">
                Hora pico: 21:00
              </span>
            </div>

            {/* Gráfico de barras limpias con valores en USD y Bs. */}
            <div className="grid grid-cols-6 items-end gap-3 pt-4 h-56">
              {hourlyMetrics.map((point) => {
                const heightPct = Math.max(
                  8,
                  Math.round((point.salesUsd / maxHourlySales) * 100)
                );
                const isPeak = point.hourLabel === "21:00";

                return (
                  <div
                    key={point.hourLabel}
                    className="flex h-full flex-col items-center justify-end gap-2"
                  >
                    <span className="font-numeric text-[11px] font-semibold text-white">
                      {point.salesUsd > 0 ? `$${point.salesUsd.toFixed(0)}` : "—"}
                    </span>
                    <div className="flex w-full flex-1 items-end rounded-xl bg-[#0D0E11] p-1.5 ring-1 ring-white/[0.05]">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-lg transition-all duration-500 ${
                          isPeak
                            ? "bg-[#10B981]"
                            : point.salesUsd > 0
                            ? "bg-[#3B82F6]/80"
                            : "bg-white/[0.06]"
                        }`}
                      />
                    </div>
                    <div className="text-center">
                      <p className="font-numeric text-xs font-semibold text-[#D1D5DB]">
                        {point.hourLabel}
                      </p>
                      <p className="font-numeric text-[10px] text-[#8A8F9E]">
                        {point.ordersCount} ped.
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
