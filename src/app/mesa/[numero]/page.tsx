"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BellRing,
  Check,
  Copy,
  CreditCard,
  Minus,
  Plus,
  Receipt,
  ShoppingBag,
  Smartphone,
  Star,
  Utensils,
  Wallet,
} from "lucide-react";
import { useBcvRate } from "@/hooks/use-bcv-rate";
import { useDemoBrand } from "@/context/demo-brand-context";
import { type MenuCategory, type MenuDish } from "@/lib/menu-data";
import {
  useSimulation,
  type OrderLineItem,
  type VenezuelanPaymentMethod,
} from "@/context/simulation-context";
import { roundBankers } from "@/lib/bcv";
import {
  DishPhotoHero,
  DishThumb,
} from "@/components/simulator/dish-photo-hero";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

export default function RealTableQrPage() {
  const { brand, accentHex, dishes, merchantPayment } = useDemoBrand();
  const params = useParams<{ numero: string }>();
  const tableNumber = useMemo(() => {
    const n = Number(params?.numero);
    if (!Number.isFinite(n) || n < 1 || n > 99) return 5;
    return Math.floor(n);
  }, [params?.numero]);

  const {
    rate,
    formattedRate,
    formattedUpdatedAt,
    toVes,
    priceOf,
    formatUsd,
    formatVes,
    formatVesPlain,
  } = useBcvRate();

  const {
    getTableBillItems,
    submitOrderForTable,
    callWaiterFromTable,
    reportPaymentForTable,
    submitTableReview,
    kdsTickets,
    reportedPayments,
    reviews,
  } = useSimulation();

  const [selectedDishId, setSelectedDishId] = useState<string>(
    dishes[0].id
  );
  const [categoryFilter, setCategoryFilter] = useState<"Todos" | MenuCategory>(
    "Todos"
  );
  const [localCart, setLocalCart] = useState<OrderLineItem[]>([
    {
      dishId: dishes[0].id,
      name: dishes[0].name,
      shortName: dishes[0].shortName,
      quantity: 1,
      unitPriceUsd: dishes[0].basePriceUsd,
    },
  ]);

  const [cartOpen, setCartOpen] = useState(false);
  const [billOpen, setBillOpen] = useState(false);
  const [waiterMenuOpen, setWaiterMenuOpen] = useState(false);
  const [kitchenNote, setKitchenNote] = useState("");
  const [toastFeedback, setToastFeedback] = useState<string | null>(null);

  const [includeService10, setIncludeService10] = useState(true);
  const [paymentTab, setPaymentTab] =
    useState<VenezuelanPaymentMethod>("pago-movil");
  const [referenceDigits, setReferenceDigits] = useState("");
  const [zelleSender, setZelleSender] = useState("");
  const [cashBillChoice, setCashBillChoice] = useState<
    "exacto" | "20" | "50" | "100"
  >("50");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [ratingStars, setRatingStars] = useState(5);

  const selectedDish = useMemo(
    () => dishes.find((d) => d.id === selectedDishId) ?? dishes[0],
    [dishes, selectedDishId]
  );

  const filteredDishes = useMemo(
    () =>
      categoryFilter === "Todos"
        ? dishes
        : dishes.filter((d) => d.category === categoryFilter),
    [categoryFilter, dishes]
  );

  const showFeedback = (msg: string) => {
    setToastFeedback(msg);
    window.setTimeout(() => {
      setToastFeedback((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Silencioso
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 2000);
  };

  const addLocalCart = (dish: MenuDish, qty = 1) => {
    setLocalCart((prev) => {
      const found = prev.find((i) => i.dishId === dish.id);
      if (found) {
        return prev.map((i) =>
          i.dishId === dish.id ? { ...i, quantity: i.quantity + qty } : i
        );
      }
      return [
        ...prev,
        {
          dishId: dish.id,
          name: dish.name,
          shortName: dish.shortName,
          quantity: qty,
          unitPriceUsd: dish.basePriceUsd,
        },
      ];
    });
  };

  const updateLocalCartQty = (dishId: string, delta: number) => {
    setLocalCart((prev) =>
      prev
        .map((i) =>
          i.dishId === dishId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const cartCount = useMemo(
    () => localCart.reduce((acc, i) => acc + i.quantity, 0),
    [localCart]
  );

  const cartSubtotalUsd = useMemo(
    () =>
      roundBankers(
        localCart.reduce((acc, i) => acc + i.unitPriceUsd * i.quantity, 0),
        2
      ),
    [localCart]
  );

  const billItems = getTableBillItems(tableNumber);
  const billSubtotalUsd = useMemo(
    () =>
      roundBankers(
        billItems.reduce((acc, i) => acc + i.unitPriceUsd * i.quantity, 0),
        2
      ),
    [billItems]
  );
  const billServiceUsd = useMemo(
    () => (includeService10 ? roundBankers(billSubtotalUsd * 0.1, 2) : 0),
    [billSubtotalUsd, includeService10]
  );
  const billTotalUsd = useMemo(
    () => roundBankers(billSubtotalUsd + billServiceUsd, 2),
    [billSubtotalUsd, billServiceUsd]
  );

  const billSubtotalVes = toVes(billSubtotalUsd);
  const billServiceVes = toVes(billServiceUsd);
  const billTotalVes = toVes(billTotalUsd);

  const selectedDishPrice = priceOf(selectedDish.basePriceUsd);
  const cartDual = priceOf(cartSubtotalUsd);

  const latestTicketForTable = useMemo(() => {
    const matches = kdsTickets.filter((t) => t.tableNumber === tableNumber);
    return matches.length > 0 ? matches[matches.length - 1] : null;
  }, [kdsTickets, tableNumber]);

  const latestPaymentForTable = useMemo(
    () => reportedPayments.find((p) => p.tableNumber === tableNumber) ?? null,
    [reportedPayments, tableNumber]
  );

  const tableReview = useMemo(
    () => reviews.find((r) => r.tableNumber === tableNumber) ?? null,
    [reviews, tableNumber]
  );

  const pagoMovilCopyPayload = useMemo(() => {
    const { bankName, bankCode, rif, phoneDigits } = merchantPayment.pagoMovil;
    return `Pago Móvil ${bankName} (${bankCode}) | RIF: ${rif} | Tel: ${phoneDigits} | Monto: Bs. ${formatVesPlain(
      billTotalVes
    )}`;
  }, [billTotalVes, formatVesPlain, merchantPayment.pagoMovil]);

  const handleSendOrder = () => {
    const created = submitOrderForTable(tableNumber, localCart, kitchenNote);
    if (!created) return;
    setLocalCart([]);
    setKitchenNote("");
    setCartOpen(false);
    showFeedback(`Pedido enviado directo a Cocina · Mesa ${tableNumber}`);
  };

  const handleSubmitPayment = () => {
    if (paymentTab === "pago-movil") {
      const cleanRef = referenceDigits.trim() || "849201";
      reportPaymentForTable({
        tableNumber,
        method: "pago-movil",
        methodLabel: "Pago Móvil",
        subtotalUsd: billSubtotalUsd,
        serviceTipUsd: billServiceUsd,
        totalUsd: billTotalUsd,
        bcvRate: rate,
        totalVes: billTotalVes,
        reference: `Ref. #${cleanRef}`,
        includesService10: includeService10,
      });
      showFeedback(`Pago Móvil #${cleanRef} enviado a Caja`);
    } else if (paymentTab === "zelle") {
      const sender = zelleSender.trim() || "Titular verificado";
      reportPaymentForTable({
        tableNumber,
        method: "zelle",
        methodLabel: "Zelle",
        subtotalUsd: billSubtotalUsd,
        serviceTipUsd: billServiceUsd,
        totalUsd: billTotalUsd,
        bcvRate: rate,
        totalVes: billTotalVes,
        reference: sender,
        includesService10: includeService10,
      });
      showFeedback("Comprobante Zelle enviado a Caja");
    } else if (paymentTab === "efectivo") {
      const changeUsd =
        cashBillChoice === "exacto"
          ? 0
          : Math.max(0, Number(cashBillChoice) - billTotalUsd);
      const label =
        cashBillChoice === "exacto"
          ? "Efectivo exacto"
          : `Billete $${cashBillChoice} (Vuelto ${formatUsd(changeUsd)})`;
      reportPaymentForTable({
        tableNumber,
        method: "efectivo",
        methodLabel: "Efectivo",
        subtotalUsd: billSubtotalUsd,
        serviceTipUsd: billServiceUsd,
        totalUsd: billTotalUsd,
        bcvRate: rate,
        totalVes: billTotalVes,
        reference: label,
        includesService10: includeService10,
      });
      showFeedback("Mesonero avisado para retirar efectivo");
    } else {
      reportPaymentForTable({
        tableNumber,
        method: "punto-venta",
        methodLabel: "Punto / Biopago",
        subtotalUsd: billSubtotalUsd,
        serviceTipUsd: billServiceUsd,
        totalUsd: billTotalUsd,
        bcvRate: rate,
        totalVes: billTotalVes,
        reference: `Cobrar ${formatVes(billTotalVes)}`,
        includesService10: includeService10,
      });
      showFeedback(`Punto inalámbrico solicitado en Mesa ${tableNumber}`);
    }
  };

  return (
    <div
      data-surface="editorial"
      className="min-h-dvh bg-[#E8E4DA] text-[#141413]"
    >
      {/* Contenedor Mobile-First real a pantalla completa en móvil y columna limpia en desktop */}
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col bg-[#F7F5F0] shadow-[0_0_60px_rgba(20,20,19,0.08)]">
        {/* ENCABEZADO STICKY LIMPIO */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-black/[0.07] bg-[#F7F5F0] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              title="Volver a Inicio"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#EBE7DE] text-[#141413] hover:bg-[#E0DBD0]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <span className="inline-flex h-8 items-center rounded-full bg-[#141413] px-3.5 font-numeric text-xs font-bold tracking-wide text-[#F7F5F0]">
              MESA {tableNumber}
            </span>
            <span className="hidden sm:inline truncate max-w-[150px] text-xs font-semibold text-[#57534E]">
              {brand.restaurantName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWaiterMenuOpen((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#EBE7DE] px-3.5 text-xs font-semibold text-[#141413] hover:bg-[#E0DBD0]"
            >
              <BellRing className="h-3.5 w-3.5 text-[#E84A27]" />
              <span>Mesonero</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                setBillOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#EBE7DE] px-3.5 text-xs font-semibold text-[#141413] hover:bg-[#E0DBD0]"
            >
              <Receipt className="h-3.5 w-3.5 text-[#2E5A44]" />
              <span>Tu cuenta</span>
              <span className="font-numeric font-bold">
                {formatUsd(billTotalUsd)}
              </span>
            </button>
          </div>

          {waiterMenuOpen && (
            <div className="absolute right-4 top-14 z-50 w-64 rounded-2xl bg-white p-3 ring-1 ring-black/10 shadow-xl">
              <p className="px-1 text-[11px] font-semibold text-[#635E55]">
                Solicitar en Mesa {tableNumber}
              </p>
              <div className="mt-2 space-y-1">
                {[
                  "Asistencia del mesonero en mesa",
                  "Servilletas y cubiertos extra",
                  "Acercar Punto de Venta inalámbrico",
                ].map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => {
                      callWaiterFromTable(tableNumber, reason);
                      setWaiterMenuOpen(false);
                      showFeedback(`Aviso enviado · ${reason}`);
                    }}
                    className="w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-[#141413] hover:bg-[#F7F5F0]"
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>
          )}
        </header>

        {toastFeedback && (
          <div className="sticky top-[57px] z-30 flex items-center justify-center gap-1.5 bg-[#2E5A44] px-4 py-2.5 text-xs font-semibold text-white">
            <Check className="h-4 w-4" />
            <span>{toastFeedback}</span>
          </div>
        )}

        {!toastFeedback && latestTicketForTable && (
          <div className="flex items-center justify-between bg-[#ECE8DF] px-5 py-2 text-xs font-medium text-[#141413]">
            <span className="inline-flex items-center gap-1.5">
              <Utensils className="h-3.5 w-3.5 text-[#E84A27]" />
              Estado de tu pedido en cocina
            </span>
            <span className="font-numeric font-bold text-[#2E5A44]">
              {latestTicketForTable.status === "NUEVO" && "Recibido en pantalla"}
              {latestTicketForTable.status === "CORRIENDO" && "En plancha"}
              {latestTicketForTable.status === "LISTO" && "¡Saliendo a tu mesa! ✓"}
            </span>
          </div>
        )}

        {/* HERO FOTOGRÁFICO A SANGRE COMPLETA (48vh) */}
        <DishPhotoHero
          dish={selectedDish}
          priceUsd={selectedDishPrice.usd}
          priceVes={selectedDishPrice.ves}
          heightClassName="h-[46vh] min-h-[320px] max-h-[420px]"
          accentHex={accentHex}
        />

        {/* FICHA DEL PLATO SELECCIONADO */}
        <div className="px-5 pt-5 pb-3">
          <p className="text-sm leading-relaxed text-[#4E4A43]">
            {selectedDish.description}
          </p>
          <div className="mt-3 flex items-center justify-between text-xs text-[#787268]">
            <span>
              {selectedDish.specs} · {selectedDish.prepMinutes} min
            </span>
            <span className="font-numeric">Tasa BCV {formattedRate}</span>
          </div>
        </div>

        {/* CATEGORÍAS Y LISTA COMPLETA DE LA CARTA */}
        <main className="flex-1 px-5 pt-2 pb-28">
          <div className="flex items-center gap-2 overflow-x-auto pb-4">
            {(["Todos", "Principales", "Para Picar", "Bebidas"] as const).map(
              (cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${active
                        ? "bg-[#141413] text-[#F7F5F0]"
                        : "bg-[#EBE7DE] text-[#57534E] hover:text-[#141413]"
                      }`}
                  >
                    {cat}
                  </button>
                );
              }
            )}
          </div>

          <div className="space-y-3">
            {filteredDishes.map((dish) => {
              const dual = priceOf(dish.basePriceUsd);
              const isSelected = dish.id === selectedDish.id;
              const inCartQty =
                localCart.find((i) => i.dishId === dish.id)?.quantity ?? 0;

              return (
                <div
                  key={dish.id}
                  onClick={() => {
                    setSelectedDishId(dish.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`flex cursor-pointer items-center justify-between gap-3.5 rounded-2xl p-3 transition-all ${isSelected
                      ? "bg-white ring-1 ring-[#141413]/15"
                      : "bg-[#FAF8F4] hover:bg-white"
                    }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <DishThumb
                      imagePath={dish.imagePath}
                      alt={dish.shortName}
                      sizeClass="h-16 w-16"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-[#141413]">
                        {dish.name}
                      </p>
                      <p className="truncate text-xs text-[#635E55]">
                        {dish.specs}
                      </p>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-numeric text-sm font-bold text-[#141413]">
                          {dual.usd}
                        </span>
                        <span className="font-numeric text-xs text-[#787268]">
                          {dual.ves}
                        </span>
                      </div>
                    </div>
                  </div>

                  {inCartQty > 0 ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EBE7DE] p-1"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          updateLocalCartQty(dish.id, -1);
                          showFeedback(
                            inCartQty === 1
                              ? `${dish.shortName} quitado del pedido`
                              : `-1 ${dish.shortName}`
                          );
                        }}
                        aria-label={`Quitar ${dish.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#141413] transition-colors hover:bg-[#141413] hover:text-white active:scale-95"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[22px] text-center font-numeric text-xs font-bold text-[#141413]">
                        {inCartQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          addLocalCart(dish, 1);
                          showFeedback(`+1 ${dish.shortName} agregado`);
                        }}
                        aria-label={`Agregar otro ${dish.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#E84A27] text-white transition-opacity hover:opacity-90 active:scale-95"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addLocalCart(dish, 1);
                        showFeedback(`+1 ${dish.shortName} agregado`);
                      }}
                      aria-label={`Agregar ${dish.name}`}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EBE7DE] text-[#141413] transition-colors hover:bg-[#E84A27] hover:text-white active:scale-95"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </main>

        {/* BARRA INFERIOR FIJA MOBILE-FIRST (h-12) */}
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-xl border-t border-black/[0.07] bg-[#FAF8F4]/95 px-4 py-3 backdrop-blur-md">
          <button
            type="button"
            disabled={cartCount === 0}
            onClick={() => {
              setBillOpen(false);
              setCartOpen(true);
            }}
            className="flex h-12 w-full items-center justify-between rounded-xl bg-[#E84A27] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#141413]/15 disabled:text-[#57534E]"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              <span>
                {cartCount > 0
                  ? "Enviar orden a cocina"
                  : "Selecciona platos para ordenar"}
              </span>
            </span>

            {cartCount > 0 && (
              <span className="inline-flex items-center gap-2">
                <span className="font-numeric text-sm font-bold">
                  {cartDual.usd}
                </span>
                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#141413] px-1.5 font-numeric text-xs font-bold text-[#F7F5F0]">
                  {cartCount}
                </span>
              </span>
            )}
          </button>
        </div>
      </div>

      {/* DRAWER CARRITO REAL */}
      <Drawer open={cartOpen} onOpenChange={setCartOpen}>
        <DrawerContent className="mx-auto max-w-xl rounded-t-3xl border-0 bg-[#F7F5F0] text-[#141413]">
          <DrawerHeader className="px-5 pt-4 pb-2">
            <div className="flex items-center justify-between">
              <DrawerTitle className="text-xl">
                Tu pedido · Mesa {tableNumber}
              </DrawerTitle>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-full bg-[#EBE7DE] px-3 py-1 text-xs font-semibold"
              >
                Cerrar
              </button>
            </div>
            <DrawerDescription>
              Se envía directo al monitor KDS de Cocina (/cocina).
            </DrawerDescription>
          </DrawerHeader>

          <div className="max-h-[50vh] overflow-y-auto px-5 py-3 space-y-2.5">
            {localCart.map((item) => {
              const line = priceOf(item.unitPriceUsd * item.quantity);
              return (
                <div
                  key={item.dishId}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {item.name}
                    </p>
                    <p className="mt-0.5 font-numeric text-xs font-bold">
                      {line.usd}{" "}
                      <span className="font-normal text-[#787268]">
                        · {line.ves}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateLocalCartQty(item.dishId, -1)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F5F0]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-5 text-center font-numeric text-xs font-bold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateLocalCartQty(item.dishId, 1)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F5F0]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}

            {localCart.length > 0 && (
              <input
                type="text"
                maxLength={140}
                value={kitchenNote}
                onChange={(e) => setKitchenNote(e.target.value)}
                placeholder="Nota para cocina (ej. término 3/4, sin cebolla)..."
                className="w-full rounded-xl bg-white px-3.5 py-2.5 text-xs ring-1 ring-black/10 focus:outline-none"
              />
            )}
          </div>

          <DrawerFooter className="border-0 bg-white px-5 pt-3.5 pb-6">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-[#635E55]">
                Tasa oficial BCV: {formattedRate} · {formattedUpdatedAt}
              </span>
              <div className="text-right">
                <span className="font-numeric text-base font-bold">
                  {cartDual.usd}
                </span>
                <span className="ml-1.5 font-numeric text-xs text-[#635E55]">
                  ({cartDual.ves})
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={localCart.length === 0}
              onClick={handleSendOrder}
              className="mt-1 flex h-12 w-full items-center justify-center rounded-xl bg-[#E84A27] text-sm font-semibold text-white disabled:opacity-40"
            >
              Confirmar pedido · Mesa {tableNumber}
            </button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      {/* DRAWER TU CUENTA REAL + 10% PROPINA + PAGO MÓVIL */}
      <Drawer open={billOpen} onOpenChange={setBillOpen}>
        <DrawerContent className="mx-auto max-w-xl max-h-[90vh] rounded-t-3xl border-0 bg-[#F7F5F0] text-[#141413]">
          <DrawerHeader className="px-5 pt-4 pb-2">
            <div className="flex items-center justify-between">
              <DrawerTitle className="text-xl">
                Tu cuenta · Mesa {tableNumber}
              </DrawerTitle>
              <button
                type="button"
                onClick={() => setBillOpen(false)}
                className="rounded-full bg-[#EBE7DE] px-3 py-1 text-xs font-semibold"
              >
                Cerrar
              </button>
            </div>
            <DrawerDescription>
              Conversión automática BCV{" "}
              <strong className="font-numeric text-[#141413]">
                {formattedRate}
              </strong>
            </DrawerDescription>
          </DrawerHeader>

          <div className="overflow-y-auto px-5 py-2.5 space-y-3">
            <div className="rounded-2xl bg-white p-4 space-y-2">
              {billItems.map((item) => {
                const line = priceOf(item.unitPriceUsd * item.quantity);
                return (
                  <div
                    key={item.dishId}
                    className="flex items-center justify-between text-xs"
                  >
                    <span>
                      <strong className="font-numeric text-[#635E55] mr-1">
                        {item.quantity}×
                      </strong>
                      {item.shortName}
                    </span>
                    <span className="font-numeric font-semibold">
                      {line.usd}{" "}
                      <span className="font-normal text-[#787268]">
                        / {line.ves}
                      </span>
                    </span>
                  </div>
                );
              })}

              <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-black/[0.06]">
                <div>
                  <p className="text-xs font-semibold">
                    Servicio / Propina sugerida (10%)
                  </p>
                  <p className="font-numeric text-[11px] text-[#787268]">
                    {includeService10
                      ? `+${formatUsd(billServiceUsd)} · +${formatVes(
                        billServiceVes
                      )}`
                      : "Opcional · Desactivado"}
                  </p>
                </div>
                <Switch
                  checked={includeService10}
                  onCheckedChange={setIncludeService10}
                />
              </div>

              <div className="flex items-baseline justify-between pt-2.5 border-t border-black/[0.06]">
                <div>
                  <p className="text-xs font-semibold text-[#635E55]">
                    Total a pagar
                  </p>
                  <p className="font-numeric text-[11px] text-[#787268]">
                    Subt. {formatUsd(billSubtotalUsd)} (
                    {formatVes(billSubtotalVes)})
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-numeric text-xl font-bold">
                    {formatUsd(billTotalUsd)}
                  </p>
                  <p className="font-numeric text-xs font-bold text-[#2E5A44]">
                    {formatVes(billTotalVes)}
                  </p>
                </div>
              </div>
            </div>

            <Tabs
              value={paymentTab}
              onValueChange={(v) => setPaymentTab(v as VenezuelanPaymentMethod)}
            >
              <TabsList className="grid w-full grid-cols-4 h-9 rounded-xl bg-[#EBE7DE] border-0 p-1">
                <TabsTrigger value="pago-movil" className="rounded-lg text-xs">
                  Pago Móvil
                </TabsTrigger>
                <TabsTrigger value="zelle" className="rounded-lg text-xs">
                  Zelle
                </TabsTrigger>
                <TabsTrigger value="efectivo" className="rounded-lg text-xs">
                  Efectivo
                </TabsTrigger>
                <TabsTrigger
                  value="punto-venta"
                  className="rounded-lg text-xs"
                >
                  Punto
                </TabsTrigger>
              </TabsList>

              <TabsContent value="pago-movil" className="mt-2.5 space-y-2">
                <div className="rounded-2xl bg-white p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#787268]">Banco</span>
                    <span className="font-numeric font-semibold">
                      {merchantPayment.pagoMovil.bankName} (
                      {merchantPayment.pagoMovil.bankCode})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#787268]">RIF</span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText("rif", merchantPayment.pagoMovil.rif)
                      }
                      className="inline-flex items-center gap-1 font-numeric font-semibold"
                    >
                      {merchantPayment.pagoMovil.rif}
                      <Copy className="h-3 w-3 text-[#787268]" />
                    </button>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#787268]">Teléfono</span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          "phone",
                          merchantPayment.pagoMovil.phoneDigits
                        )
                      }
                      className="inline-flex items-center gap-1 font-numeric font-semibold"
                    >
                      {merchantPayment.pagoMovil.phone}
                      <Copy className="h-3 w-3 text-[#787268]" />
                    </button>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-black/[0.06]">
                    <span className="font-semibold">Monto exacto</span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText("ves-amount", formatVesPlain(billTotalVes))
                      }
                      className="inline-flex items-center gap-1 font-numeric font-bold text-[#2E5A44]"
                    >
                      {formatVes(billTotalVes)}
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => copyText("all-pm", pagoMovilCopyPayload)}
                    className={`mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${copiedKey === "all-pm"
                        ? "bg-[#2E5A44] text-white"
                        : "bg-[#F7F5F0] text-[#141413] hover:bg-[#EBE7DE]"
                      }`}
                  >
                    {copiedKey === "all-pm" ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Datos y monto Bs. copiados
                      </>
                    ) : (
                      <>
                        <Smartphone className="h-3.5 w-3.5" /> Copiar datos Pago Móvil
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    value={referenceDigits}
                    onChange={(e) =>
                      setReferenceDigits(e.target.value.replace(/\D/g, "").slice(0, 8))
                    }
                    placeholder="Referencia (6 últimos dígitos)"
                    className="flex-1 rounded-xl bg-white px-3.5 py-2.5 font-numeric text-xs ring-1 ring-black/10 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setReferenceDigits("849201")}
                    className="h-9 rounded-xl bg-[#EBE7DE] px-3 font-numeric text-xs font-semibold"
                  >
                    Demo
                  </button>
                </div>
              </TabsContent>

              <TabsContent value="zelle" className="mt-2.5 space-y-2">
                <div className="rounded-2xl bg-white p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#787268]">Correo Zelle</span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          "zelle-mail",
                          merchantPayment.zelle.email
                        )
                      }
                      className="inline-flex items-center gap-1 font-numeric font-semibold"
                    >
                      {merchantPayment.zelle.email}
                      <Copy className="h-3 w-3 text-[#787268]" />
                    </button>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#787268]">Titular</span>
                    <span className="font-semibold">
                      {merchantPayment.zelle.holder}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-black/[0.06]">
                    <span className="font-semibold">Monto USD</span>
                    <span className="font-numeric font-bold">
                      {formatUsd(billTotalUsd)}
                    </span>
                  </div>
                </div>
                <input
                  type="text"
                  maxLength={80}
                  value={zelleSender}
                  onChange={(e) => setZelleSender(e.target.value)}
                  placeholder="Nombre del titular emisor Zelle"
                  className="w-full rounded-xl bg-white px-3.5 py-2.5 text-xs ring-1 ring-black/10 focus:outline-none"
                />
              </TabsContent>

              <TabsContent value="efectivo" className="mt-2.5">
                <div className="rounded-2xl bg-white p-3.5 space-y-2.5 text-xs">
                  <p className="text-[#635E55]">
                    Selecciona el billete para llevar tu vuelto exacto:
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {(["exacto", "20", "50", "100"] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setCashBillChoice(opt)}
                        className={`rounded-xl py-2 font-numeric text-xs font-semibold ${cashBillChoice === opt
                            ? "bg-[#141413] text-white"
                            : "bg-[#F7F5F0] text-[#141413]"
                          }`}
                      >
                        {opt === "exacto" ? "Exacto" : `$${opt}`}
                      </button>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="punto-venta" className="mt-2.5">
                <div className="rounded-2xl bg-white p-3.5 text-xs space-y-1">
                  <p className="font-semibold flex items-center gap-1.5">
                    <CreditCard className="h-4 w-4 text-[#E84A27]" />
                    Punto inalámbrico en Mesa {tableNumber}
                  </p>
                  <p className="text-[#635E55]">
                    Acercamos el punto con el monto ya cargado:{" "}
                    <strong className="font-numeric text-[#141413]">
                      {formatVes(billTotalVes)}
                    </strong>
                    .
                  </p>
                </div>
              </TabsContent>
            </Tabs>

            {latestPaymentForTable && (
              <div className="rounded-2xl bg-white p-3.5 ring-1 ring-[#2E5A44]/30 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#2E5A44] flex items-center gap-1.5">
                    <Wallet className="h-3.5 w-3.5" />
                    {latestPaymentForTable.status === "conciliado"
                      ? "Pago verificado en Caja ✓"
                      : "Enviado a Caja (/admin)"}
                  </span>
                  <span className="font-numeric text-[11px] font-bold">
                    {latestPaymentForTable.reference}
                  </span>
                </div>

                {!tableReview ? (
                  <div className="flex items-center justify-between pt-2 border-t border-black/[0.06]">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setRatingStars(n)}
                          className="p-0.5"
                        >
                          <Star
                            className={`h-4 w-4 ${n <= ratingStars
                                ? "fill-[#E84A27] text-[#E84A27]"
                                : "text-[#D8D3C8]"
                              }`}
                          />
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        submitTableReview(tableNumber, ratingStars, "")
                      }
                      className="rounded-full bg-[#2E5A44] px-3 py-1 text-xs font-semibold text-white"
                    >
                      Calificar visita
                    </button>
                  </div>
                ) : (
                  <p className="pt-1 text-xs font-medium text-[#2E5A44]">
                    ★ {tableReview.stars}/5 ¡Gracias por tu reseña!
                  </p>
                )}
              </div>
            )}
          </div>

          <DrawerFooter className="border-0 bg-white px-5 pt-3 pb-6">
            <button
              type="button"
              onClick={handleSubmitPayment}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-[#2E5A44] text-sm font-semibold text-white"
            >
              {paymentTab === "pago-movil" &&
                `Reportar Pago Móvil · ${formatVes(billTotalVes)}`}
              {paymentTab === "zelle" &&
                `Reportar Zelle · ${formatUsd(billTotalUsd)}`}
              {paymentTab === "efectivo" &&
                `Avisar pago en Efectivo · ${formatUsd(billTotalUsd)}`}
              {paymentTab === "punto-venta" &&
                `Pedir Punto en Mesa ${tableNumber} · ${formatVes(billTotalVes)}`}
            </button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
