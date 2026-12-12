"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Battery,
  BellRing,
  Check,
  Copy,
  CreditCard,
  Minus,
  Plus,
  Receipt,
  ShoppingBag,
  Signal,
  Smartphone,
  Star,
  Utensils,
  Wallet,
  Wifi,
} from "lucide-react";
import { useBcvRate } from "@/hooks/use-bcv-rate";
import { useDemoBrand } from "@/context/demo-brand-context";
import { type MenuCategory } from "@/lib/menu-data";
import {
  useSimulation,
  type VenezuelanPaymentMethod,
} from "@/context/simulation-context";
import { DishPhotoHero, DishThumb } from "./dish-photo-hero";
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

export function DinerPhoneSimulator() {
  const screenRef = useRef<HTMLDivElement | null>(null);
  const { brand, accentHex, dishes, merchantPayment } = useDemoBrand();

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
    selectedDish,
    selectDish,
    cart,
    cartCount,
    cartSubtotalUsd,
    addToCart,
    updateCartQty,
    submitOrderToKitchen,
    table5BillItems,
    table5SubtotalUsd,
    includeService10,
    setIncludeService10,
    table5ServiceUsd,
    table5TotalUsd,
    latestTable5Ticket,
    callWaiterFromTable5,
    reportTable5Payment,
    latestTable5Payment,
    table5Review,
    submitTable5Review,
  } = useSimulation();

  const [categoryFilter, setCategoryFilter] = useState<"Todos" | MenuCategory>(
    "Todos"
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [billOpen, setBillOpen] = useState(false);
  const [waiterMenuOpen, setWaiterMenuOpen] = useState(false);
  const [kitchenNote, setKitchenNote] = useState("");
  const [toastFeedback, setToastFeedback] = useState<string | null>(null);

  const [paymentTab, setPaymentTab] =
    useState<VenezuelanPaymentMethod>("pago-movil");
  const [referenceDigits, setReferenceDigits] = useState("");
  const [zelleSender, setZelleSender] = useState("");
  const [cashBillChoice, setCashBillChoice] = useState<
    "exacto" | "20" | "50" | "100"
  >("50");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [ratingStars, setRatingStars] = useState<number>(5);

  const showTransientFeedback = (msg: string) => {
    setToastFeedback(msg);
    window.setTimeout(() => {
      setToastFeedback((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Silencioso en contextos sin clipboard
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 2000);
  };

  const filteredDishes = useMemo(
    () =>
      categoryFilter === "Todos"
        ? dishes
        : dishes.filter((d) => d.category === categoryFilter),
    [categoryFilter, dishes]
  );

  const selectedDishPrice = priceOf(selectedDish.basePriceUsd);
  const cartTotalDual = priceOf(cartSubtotalUsd);

  const billSubtotalVes = toVes(table5SubtotalUsd);
  const billServiceVes = toVes(table5ServiceUsd);
  const billTotalVes = toVes(table5TotalUsd);

  const pagoMovilCopyPayload = useMemo(() => {
    const { bankName, bankCode, rif, phoneDigits } = merchantPayment.pagoMovil;
    return `Pago Móvil ${bankName} (${bankCode}) | RIF: ${rif} | Tel: ${phoneDigits} | Monto: Bs. ${formatVesPlain(
      billTotalVes
    )}`;
  }, [billTotalVes, formatVesPlain, merchantPayment.pagoMovil]);

  const handleSendOrder = () => {
    const ticket = submitOrderToKitchen(kitchenNote);
    if (!ticket) return;
    setKitchenNote("");
    setCartOpen(false);
    showTransientFeedback("Pedido enviado directo a Cocina · Mesa 5");
  };

  const handleCallWaiter = (reason: string) => {
    callWaiterFromTable5(reason);
    setWaiterMenuOpen(false);
    showTransientFeedback(`Mesonero avisado · ${reason}`);
  };

  const handleSubmitPayment = () => {
    if (paymentTab === "pago-movil") {
      const cleanRef = referenceDigits.trim() || "849201";
      reportTable5Payment({
        method: "pago-movil",
        methodLabel: "Pago Móvil",
        bcvRate: rate,
        totalVes: billTotalVes,
        reference: `Ref. #${cleanRef}`,
      });
      showTransientFeedback(`Pago Móvil #${cleanRef} enviado a Caja`);
    } else if (paymentTab === "zelle") {
      const sender = zelleSender.trim() || "Titular verificado";
      reportTable5Payment({
        method: "zelle",
        methodLabel: "Zelle",
        bcvRate: rate,
        totalVes: billTotalVes,
        reference: sender,
      });
      showTransientFeedback("Pago Zelle reportado a Caja");
    } else if (paymentTab === "efectivo") {
      const changeUsd =
        cashBillChoice === "exacto"
          ? 0
          : Math.max(0, Number(cashBillChoice) - table5TotalUsd);
      const label =
        cashBillChoice === "exacto"
          ? "Efectivo exacto"
          : `Billete $${cashBillChoice} (Vuelto ${formatUsd(changeUsd)})`;
      reportTable5Payment({
        method: "efectivo",
        methodLabel: "Efectivo",
        bcvRate: rate,
        totalVes: billTotalVes,
        reference: label,
      });
      showTransientFeedback("Mesonero avisado para retirar efectivo");
    } else {
      reportTable5Payment({
        method: "punto-venta",
        methodLabel: "Punto / Biopago",
        bcvRate: rate,
        totalVes: billTotalVes,
        reference: `Cobrar ${formatVes(billTotalVes)}`,
      });
      showTransientFeedback("Punto inalámbrico solicitado en Mesa 5");
    }
  };

  return (
    <div className="isolate relative mx-auto w-full max-w-[404px]">
      {/* Botones físicos laterales sutiles del chasis iPhone */}
      <div className="pointer-events-none absolute -left-[3px] top-28 h-8 w-[3px] rounded-l-sm bg-[#2C2C2E]" />
      <div className="pointer-events-none absolute -left-[3px] top-40 h-14 w-[3px] rounded-l-sm bg-[#2C2C2E]" />
      <div className="pointer-events-none absolute -left-[3px] top-56 h-14 w-[3px] rounded-l-sm bg-[#2C2C2E]" />
      <div className="pointer-events-none absolute -right-[3px] top-44 h-20 w-[3px] rounded-r-sm bg-[#2C2C2E]" />

      {/* CHASIS REALISTA DE IPHONE MODERNO (rounded-[42px], bisel oscuro elegante) */}
      <div className="rounded-[42px] bg-[#1C1C1E] p-[11px] ring-1 ring-black/20 shadow-[0_28px_70px_-18px_rgba(20,20,19,0.28)]">
        <div
          ref={screenRef}
          data-surface="editorial"
          className="relative flex h-[780px] w-full flex-col overflow-hidden rounded-[32px] bg-[#F7F5F0] text-[#141413]"
        >
          {/* BARRA DE ESTADO DE IPHONE LIMPIA CON HORA, DYNAMIC ISLAND Y SEÑAL */}
          <div className="z-30 flex items-center justify-between bg-[#F7F5F0] px-6 pt-2.5 pb-2 text-[12px] font-semibold text-[#141413]">
            <span className="font-numeric tracking-tight">21:30</span>
            <div className="h-[22px] w-[88px] rounded-full bg-[#141413]" />
            <div className="flex items-center gap-1.5 text-[#141413]">
              <Signal className="h-3.5 w-3.5" />
              <Wifi className="h-3.5 w-3.5" />
              <Battery className="h-4 w-4" />
            </div>
          </div>

          {/* CABECERA DE LA CARTA WEB: MESA 5 + MESONERO + TU CUENTA */}
          <header className="relative z-30 flex items-center justify-between bg-[#F7F5F0] px-4 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex h-7 shrink-0 items-center rounded-full bg-[#141413] px-3 font-numeric text-[11px] font-bold tracking-wide text-[#F7F5F0]">
                MESA 5
              </span>
              <span className="truncate text-xs font-semibold text-[#57534E]">
                {brand.restaurantName}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWaiterMenuOpen((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#EBE7DE] px-3 text-xs font-semibold text-[#141413] transition-colors hover:bg-[#E0DBD0]"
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
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#EBE7DE] px-3 text-xs font-semibold text-[#141413] transition-colors hover:bg-[#E0DBD0]"
              >
                <Receipt className="h-3.5 w-3.5 text-[#2E5A44]" />
                <span>Tu cuenta</span>
                <span className="font-numeric font-bold">
                  {formatUsd(table5TotalUsd)}
                </span>
              </button>
            </div>

            {/* Menú flotante limpio para llamar al mesonero */}
            {waiterMenuOpen && (
              <div className="absolute right-4 top-12 z-40 w-64 rounded-2xl bg-white p-3 ring-1 ring-black/10 shadow-xl">
                <p className="px-1 text-[11px] font-semibold text-[#635E55]">
                  ¿Qué necesitas en la Mesa 5?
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
                      onClick={() => handleCallWaiter(reason)}
                      className="w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-[#141413] transition-colors hover:bg-[#F7F5F0]"
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </header>

          {/* AVISO VIVO DE CONFIRMACIÓN O ESTADO DE COCINA */}
          {toastFeedback && (
            <div className="z-30 flex items-center justify-center gap-1.5 bg-[#2E5A44] px-4 py-2 text-xs font-semibold text-white">
              <Check className="h-3.5 w-3.5" />
              <span>{toastFeedback}</span>
            </div>
          )}

          {!toastFeedback && latestTable5Ticket && (
            <div className="z-20 flex items-center justify-between bg-[#ECE8DF] px-4 py-1.5 text-[11px] font-medium text-[#141413]">
              <span className="inline-flex items-center gap-1.5">
                <Utensils className="h-3 w-3 text-[#E84A27]" />
                Tu orden en cocina
              </span>
              <span className="font-numeric font-bold text-[#2E5A44]">
                {latestTable5Ticket.status === "NUEVO" && "Recibida"}
                {latestTable5Ticket.status === "CORRIENDO" && "Preparándose"}
                {latestTable5Ticket.status === "LISTO" && "¡Saliendo a tu mesa! ✓"}
              </span>
            </div>
          )}

          {/* CONTENIDO SCROLLEABLE DE LA APP DEL COMENSAL */}
          <div className="flex-1 overflow-y-auto">
            {/* HERO FOTOGRÁFICO A SANGRE + FALLBACK EDITORIAL LIMPIO */}
            <DishPhotoHero
              dish={selectedDish}
              priceUsd={selectedDishPrice.usd}
              priceVes={selectedDishPrice.ves}
              accentHex={accentHex}
            />

            {/* DESCRIPCIÓN RESPIRABLE DEL PLATO SELECCIONADO */}
            <div className="px-5 pt-4 pb-3">
              <p className="text-[13px] leading-relaxed text-[#4E4A43]">
                {selectedDish.description}
              </p>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#787268]">
                <span>{selectedDish.specs}</span>
                <span className="font-numeric">
                  Tasa BCV {formattedRate}
                </span>
              </div>
            </div>

            {/* PÍLDORAS DE CATEGORÍAS Y RESTO DE LA CARTA */}
            <div className="px-5 pt-2 pb-6">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-3">
                {(
                  ["Todos", "Principales", "Para Picar", "Bebidas"] as const
                ).map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#141413] text-[#F7F5F0]"
                          : "bg-[#EBE7DE] text-[#57534E] hover:text-[#141413]"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                {filteredDishes.map((dish) => {
                  const dual = priceOf(dish.basePriceUsd);
                  const isSelected = dish.id === selectedDish.id;
                  const inCartQty =
                    cart.find((item) => item.dishId === dish.id)?.quantity ?? 0;

                  return (
                    <div
                      key={dish.id}
                      onClick={() => selectDish(dish.id)}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl p-2.5 transition-all ${
                        isSelected
                          ? "bg-white ring-1 ring-[#141413]/15"
                          : "bg-[#FAF8F4] hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <DishThumb
                          imagePath={dish.imagePath}
                          alt={dish.shortName}
                          sizeClass="h-14 w-14"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-display text-[15px] font-semibold text-[#141413]">
                            {dish.name}
                          </p>
                          <div className="mt-0.5 flex items-baseline gap-2">
                            <span className="font-numeric text-xs font-bold text-[#141413]">
                              {dual.usd}
                            </span>
                            <span className="font-numeric text-[11px] text-[#787268]">
                              {dual.ves}
                            </span>
                          </div>
                        </div>
                      </div>

                      {inCartQty > 0 ? (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EBE7DE] p-0.5"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              updateCartQty(dish.id, -1);
                              showTransientFeedback(
                                inCartQty === 1
                                  ? `${dish.shortName} quitado del pedido`
                                  : `-1 ${dish.shortName}`
                              );
                            }}
                            aria-label={`Quitar ${dish.name}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#141413] transition-colors hover:bg-[#141413] hover:text-white active:scale-95"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[18px] text-center font-numeric text-xs font-bold text-[#141413]">
                            {inCartQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              addToCart(dish, 1);
                              showTransientFeedback(
                                `+1 ${dish.shortName} agregado`
                              );
                            }}
                            aria-label={`Agregar otro ${dish.name}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#E84A27] text-white transition-opacity hover:opacity-90 active:scale-95"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            addToCart(dish, 1);
                            showTransientFeedback(`+1 ${dish.shortName} agregado`);
                          }}
                          aria-label={`Agregar ${dish.name}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EBE7DE] text-[#141413] transition-colors hover:bg-[#E84A27] hover:text-white active:scale-95"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* BARRA INFERIOR FIRME Y CÓMODA (BOTÓN PRINCIPAL h-12 ANCHO COMPLETO) */}
          <footer className="z-20 bg-[#FAF8F4]/95 px-4 pt-3 pb-5 ring-1 ring-black/[0.06]">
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
                    {cartTotalDual.usd}
                  </span>
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#141413] px-1.5 font-numeric text-[11px] font-bold text-[#F7F5F0]">
                    {cartCount}
                  </span>
                </span>
              )}
            </button>

            {/* Home Indicator nativo de iPhone */}
            <div className="mx-auto mt-3 h-1 w-28 rounded-full bg-[#141413]/20" />
          </footer>

          {/* DRAWER 1: CARRITO DE PEDIDO (PEDIR · MESA 5) */}
          <Drawer
            open={cartOpen}
            onOpenChange={setCartOpen}
            container={screenRef.current}
            modal={false}
            noBodyStyles
            disablePreventScroll
          >
            <DrawerContent
              contained
              container={screenRef.current}
              className="rounded-t-3xl border-0 bg-[#F7F5F0] text-[#141413] ring-1 ring-black/10"
            >
              <DrawerHeader className="px-5 pt-4 pb-2">
                <div className="flex items-center justify-between">
                  <DrawerTitle className="text-xl">
                    Tu pedido · Mesa 5
                  </DrawerTitle>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="rounded-full bg-[#EBE7DE] px-3 py-1 text-xs font-semibold text-[#141413]"
                  >
                    Cerrar
                  </button>
                </div>
                <DrawerDescription>
                  Entra directo a la pantalla de Cocina sin esperar al mesonero.
                </DrawerDescription>
              </DrawerHeader>

              <div className="max-h-[320px] overflow-y-auto px-5 py-3 space-y-2.5">
                {cart.map((item) => {
                  const lineDual = priceOf(item.unitPriceUsd * item.quantity);
                  return (
                    <div
                      key={item.dishId}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3.5"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-sm font-semibold text-[#141413] truncate">
                          {item.name}
                        </p>
                        <p className="mt-0.5 font-numeric text-xs font-bold text-[#141413]">
                          {lineDual.usd}{" "}
                          <span className="font-normal text-[#787268]">
                            · {lineDual.ves}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.dishId, -1)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F5F0] text-[#141413]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center font-numeric text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.dishId, 1)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F5F0] text-[#141413]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {cart.length > 0 && (
                  <input
                    type="text"
                    maxLength={140}
                    value={kitchenNote}
                    onChange={(e) => setKitchenNote(e.target.value)}
                    placeholder="Nota opcional para cocina (ej. sin pepinillos)..."
                    className="w-full rounded-xl bg-white px-3.5 py-2.5 text-xs text-[#141413] placeholder:text-[#8E887D] ring-1 ring-black/10 focus:outline-none focus:ring-[#141413]"
                  />
                )}
              </div>

              <DrawerFooter className="border-0 bg-white px-5 pt-3.5 pb-6">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-[#635E55]">
                    Tasa oficial BCV {formattedRate} · {formattedUpdatedAt}
                  </span>
                  <div className="text-right">
                    <span className="font-numeric text-base font-bold text-[#141413]">
                      {cartTotalDual.usd}
                    </span>
                    <span className="ml-1.5 font-numeric text-xs text-[#635E55]">
                      ({cartTotalDual.ves})
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={handleSendOrder}
                  className="mt-1 flex h-12 w-full items-center justify-center rounded-xl bg-[#E84A27] text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-40"
                >
                  Enviar pedido a Cocina · Mesa 5
                </button>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>

          {/* DRAWER 2: TU CUENTA + SERVICIO 10% + AUTOPAGO VENEZOLANO */}
          <Drawer
            open={billOpen}
            onOpenChange={setBillOpen}
            container={screenRef.current}
            modal={false}
            noBodyStyles
            disablePreventScroll
          >
            <DrawerContent
              contained
              container={screenRef.current}
              className="max-h-[92%] rounded-t-3xl border-0 bg-[#F7F5F0] text-[#141413] ring-1 ring-black/10"
            >
              <DrawerHeader className="px-5 pt-4 pb-2">
                <div className="flex items-center justify-between">
                  <DrawerTitle className="text-xl">
                    Tu cuenta · Mesa 5
                  </DrawerTitle>
                  <button
                    type="button"
                    onClick={() => setBillOpen(false)}
                    className="rounded-full bg-[#EBE7DE] px-3 py-1 text-xs font-semibold text-[#141413]"
                  >
                    Cerrar
                  </button>
                </div>
                <DrawerDescription>
                  Autopago directo a tasa BCV{" "}
                  <strong className="font-numeric text-[#141413]">
                    {formattedRate}
                  </strong>
                </DrawerDescription>
              </DrawerHeader>

              <div className="overflow-y-auto px-5 py-2.5 space-y-3">
                {/* Tarjeta limpia de resumen + Switch 10% servicio */}
                <div className="rounded-2xl bg-white p-4 space-y-2">
                  {table5BillItems.map((item) => {
                    const line = priceOf(item.unitPriceUsd * item.quantity);
                    return (
                      <div
                        key={item.dishId}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="text-[#141413]">
                          <strong className="font-numeric text-[#635E55] mr-1">
                            {item.quantity}×
                          </strong>
                          {item.shortName}
                        </span>
                        <span className="font-numeric font-semibold text-[#141413]">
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
                      <p className="text-xs font-semibold text-[#141413]">
                        Servicio / Propina sugerida (10%)
                      </p>
                      <p className="font-numeric text-[11px] text-[#787268]">
                        {includeService10
                          ? `+${formatUsd(table5ServiceUsd)} · +${formatVes(
                              billServiceVes
                            )}`
                          : "Opcional · Desactivado"}
                      </p>
                    </div>
                    <Switch
                      checked={includeService10}
                      onCheckedChange={setIncludeService10}
                      aria-label="Activar 10% de servicio"
                    />
                  </div>

                  <div className="flex items-baseline justify-between pt-2.5 border-t border-black/[0.06]">
                    <div>
                      <p className="text-xs font-semibold text-[#635E55]">
                        Total a pagar
                      </p>
                      <p className="font-numeric text-[11px] text-[#787268]">
                        Subt. {formatUsd(table5SubtotalUsd)} ({formatVes(billSubtotalVes)})
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-numeric text-xl font-bold text-[#141413]">
                        {formatUsd(table5TotalUsd)}
                      </p>
                      <p className="font-numeric text-xs font-bold text-[#2E5A44]">
                        {formatVes(billTotalVes)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Selector de métodos venezolanos */}
                <Tabs
                  value={paymentTab}
                  onValueChange={(v) =>
                    setPaymentTab(v as VenezuelanPaymentMethod)
                  }
                >
                  <TabsList className="grid w-full grid-cols-4 h-9 rounded-xl bg-[#EBE7DE] border-0 p-1">
                    <TabsTrigger
                      value="pago-movil"
                      className="rounded-lg text-[11px] px-1"
                    >
                      Pago Móvil
                    </TabsTrigger>
                    <TabsTrigger
                      value="zelle"
                      className="rounded-lg text-[11px] px-1"
                    >
                      Zelle
                    </TabsTrigger>
                    <TabsTrigger
                      value="efectivo"
                      className="rounded-lg text-[11px] px-1"
                    >
                      Efectivo
                    </TabsTrigger>
                    <TabsTrigger
                      value="punto-venta"
                      className="rounded-lg text-[11px] px-1"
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
                        className={`mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${
                          copiedKey === "all-pm"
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
                        className="flex-1 rounded-xl bg-white px-3.5 py-2.5 font-numeric text-xs text-[#141413] ring-1 ring-black/10 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setReferenceDigits("849201")}
                        className="h-9 rounded-xl bg-[#EBE7DE] px-3 font-numeric text-[11px] font-semibold text-[#141413]"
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
                          {formatUsd(table5TotalUsd)}
                        </span>
                      </div>
                    </div>
                    <input
                      type="text"
                      maxLength={80}
                      value={zelleSender}
                      onChange={(e) => setZelleSender(e.target.value)}
                      placeholder="Nombre del titular emisor Zelle"
                      className="w-full rounded-xl bg-white px-3.5 py-2.5 text-xs text-[#141413] ring-1 ring-black/10 focus:outline-none"
                    />
                  </TabsContent>

                  <TabsContent value="efectivo" className="mt-2.5">
                    <div className="rounded-2xl bg-white p-3.5 space-y-2.5 text-xs">
                      <p className="text-[#635E55]">
                        ¿Con qué billete pagas para llevarte el vuelto exacto?
                      </p>
                      <div className="grid grid-cols-4 gap-2">
                        {(["exacto", "20", "50", "100"] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setCashBillChoice(opt)}
                            className={`rounded-xl py-2 font-numeric text-xs font-semibold ${
                              cashBillChoice === opt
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
                      <p className="font-semibold text-[#141413] flex items-center gap-1.5">
                        <CreditCard className="h-4 w-4 text-[#E84A27]" />
                        Punto inalámbrico en tu mesa
                      </p>
                      <p className="text-[#635E55]">
                        Acercamos el punto con el monto ya listo:{" "}
                        <strong className="font-numeric text-[#141413]">
                          {formatVes(billTotalVes)}
                        </strong>
                        .
                      </p>
                    </div>
                  </TabsContent>
                </Tabs>

                {latestTable5Payment && (
                  <div className="rounded-2xl bg-white p-3.5 ring-1 ring-[#2E5A44]/30 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#2E5A44] flex items-center gap-1.5">
                        <Wallet className="h-3.5 w-3.5" />
                        {latestTable5Payment.status === "conciliado"
                          ? "Pago verificado en Caja ✓"
                          : "Reportado a Caja"}
                      </span>
                      <span className="font-numeric text-[11px] font-bold">
                        {latestTable5Payment.reference}
                      </span>
                    </div>

                    {!table5Review ? (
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
                                className={`h-4 w-4 ${
                                  n <= ratingStars
                                    ? "fill-[#E84A27] text-[#E84A27]"
                                    : "text-[#D8D3C8]"
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => submitTable5Review(ratingStars, "")}
                          className="rounded-full bg-[#2E5A44] px-3 py-1 text-[11px] font-semibold text-white"
                        >
                          Calificar visita
                        </button>
                      </div>
                    ) : (
                      <p className="pt-1 text-[11px] font-medium text-[#2E5A44]">
                        ★ {table5Review.stars}/5 ¡Gracias por visitarnos!
                      </p>
                    )}
                  </div>
                )}
              </div>

              <DrawerFooter className="border-0 bg-white px-5 pt-3 pb-6">
                <button
                  type="button"
                  onClick={handleSubmitPayment}
                  className="flex h-12 w-full items-center justify-center rounded-xl bg-[#2E5A44] text-sm font-semibold text-white transition-opacity hover:opacity-95"
                >
                  {paymentTab === "pago-movil" &&
                    `Reportar Pago Móvil · ${formatVes(billTotalVes)}`}
                  {paymentTab === "zelle" &&
                    `Reportar Zelle · ${formatUsd(table5TotalUsd)}`}
                  {paymentTab === "efectivo" &&
                    `Avisar pago en Efectivo · ${formatUsd(table5TotalUsd)}`}
                  {paymentTab === "punto-venta" &&
                    `Pedir Punto en Mesa 5 · ${formatVes(billTotalVes)}`}
                </button>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        </div>
      </div>
    </div>
  );
}
