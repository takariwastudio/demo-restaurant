"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  Banknote,
  ChefHat,
  Check,
  ChevronDown,
  Clock,
  CreditCard,
  LayoutGrid,
  QrCode,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
  X,
} from "lucide-react";
import { useSimulation } from "@/context/simulation-context";
import { useDemoBrand } from "@/context/demo-brand-context";
import { useBcvRate } from "@/hooks/use-bcv-rate";
import { DinerPhoneSimulator } from "@/components/simulator/diner-phone-simulator";
import { KdsOpsSimulator } from "@/components/simulator/kds-ops-simulator";
import { DemoCustomizerPanel } from "@/components/demo/demo-customizer-panel";

function Menu4DBrandMark({ accentHex }: { accentHex: string }) {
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
            stroke={accentHex}
          />
          <line x1="6.5" y1="16.5" x2="17.5" y2="16.5" stroke={accentHex} />
        </svg>
      </div>
      <span className="font-display text-xl font-semibold tracking-tight text-[#141413]">
        Menu4D
      </span>
    </div>
  );
}

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "El comensal escanea el QR de su mesa",
    description:
      "Cada mesa tiene su propio identificador (/mesa/1, /mesa/2...). Abre en menos de 1 segundo en Safari o Chrome sin descargar apps ni registrarse.",
    icon: QrCode,
  },
  {
    step: "02",
    title: "Explora la carta visual en USD y Bs. BCV",
    description:
      "Fotografías apetitosas a pantalla completa, tiempos de preparación y precios anclados en USD convertidos automáticamente a la tasa oficial del BCV.",
    icon: Smartphone,
  },
  {
    step: "03",
    title: "La comanda entra directo a Cocina (KDS)",
    description:
      "Sin caminar hasta la barra ni gritar órdenes: el pedido cae en el monitor de cocina con número de mesa, notas especiales, cronómetro y timbre sonoro.",
    icon: ChefHat,
  },
  {
    step: "04",
    title: "Autopago local y conciliación en 1 clic",
    description:
      "El cliente revisa su cuenta, activa o ajusta el 10% de servicio, copia los datos de Pago Móvil o Zelle en un toque y reporta su referencia directo a Caja.",
    icon: CreditCard,
  },
];

const VENEZUELA_PILLARS = [
  {
    title: "Precios inmutables en USD + BCV automático",
    description:
      "Cargas tu carta una sola vez en dólares. Cada 30 minutos el sistema sincroniza la tasa oficial del BCV y convierte a Bolívares con redondeo bancario exacto.",
    icon: RefreshCw,
  },
  {
    title: "Tolerancia a caídas y contingencia manual",
    description:
      "Si la API del BCV tarda o falla la conexión, el sistema usa la última tasa válida guardada y permite al cajero fijar una tasa manual de emergencia en 1 clic.",
    icon: WifiOff,
  },
  {
    title: "Pago Móvil, Zelle, Efectivo y Punto inalámbrico",
    description:
      "Datos bancarios copiables en un toque con monto exacto en Bs., selección de billete para vuelto exacto en efectivo USD y alerta de Punto inalámbrico a mesa.",
    icon: Banknote,
  },
  {
    title: "Tu dinero entra directo a tus cuentas",
    description:
      "Menu4D nunca retiene fondos ni cobra comisiones por venta. Pagas una tarifa mensual plana y el 100% de tu facturación va directo a tu banco o Zelle.",
    icon: ShieldCheck,
  },
];

const FAQ_ITEMS = [
  {
    question: "¿Necesito comprar tablets o hardware propietario para usar Menu4D?",
    answer:
      "No. Menu4D funciona 100% en navegador web. Puedes abrir el monitor de Cocina (/cocina) en cualquier tablet Android, iPad o pantalla con navegador, y el Dashboard de Caja (/admin) en la computadora o teléfono que ya usas.",
  },
  {
    question: "¿Qué pasa si el BCV cambia a mitad del día o se cae la conexión?",
    answer:
      "El motor cambiario sincroniza automáticamente cada 30 minutos con la tasa oficial. Si la fuente externa falla, opera sin interrupciones con la última tasa válida en caché y el encargado de caja puede ajustar una tasa manual en cualquier momento.",
  },
  {
    question: "¿Cobran porcentaje por cada pedido o pago procesado?",
    answer:
      "Cero comisiones (0%). Solo pagas la licencia mensual plana de $49 por local (pagadera en Bs. a tasa BCV). Los pagos de tus clientes van directo a tu Pago Móvil, Zelle, punto de venta o caja en efectivo.",
  },
  {
    question: "¿Cuánto tarda activar mi restaurante con mi propia carta?",
    answer:
      "En 48 horas entregamos tu carta cargada con categorías, precios en USD, datos de pago de tu comercio y el juego de códigos QR listos para imprimir o grabar en acrílico/madera para cada mesa.",
  },
  {
    question: "¿El cliente sigue pudiendo llamar al mesonero si prefiere atención personal?",
    answer:
      "Sí. Cada vista de mesa incluye un botón discreto de 'Mesonero' con motivos rápidos (asistencia, servilletas, punto de venta inalámbrico) que alerta al instante en el panel de salón y cocina.",
  },
];

function LandingContent() {
  const { formattedRate, isManualOverride } = useBcvRate();
  const { brand, accentHex, isPersonalized } = useDemoBrand();
  const { waitingTablesCount, resetPeakHourDemo } = useSimulation();
  const [mobilePanel, setMobilePanel] = useState<"comensal" | "cocina">(
    "comensal"
  );
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div
      data-surface="editorial"
      className="min-h-screen bg-[#F7F5F0] text-[#141413]"
    >
      {/* NAVEGACIÓN SUPERIOR OPACA Y AISLADA */}
      <header className="sticky top-0 z-50 bg-[#F7F5F0] border-b border-black/[0.07]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <Menu4DBrandMark accentHex={accentHex} />
            {isPersonalized && (
              <span className="hidden sm:inline-flex items-center rounded-full bg-[#EBE7DE] px-3 py-1 text-xs font-semibold text-[#141413]">
                Demo: {brand.restaurantName}
              </span>
            )}
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-sm text-[#57534E]">
            <a
              href="#como-funciona"
              className="transition-colors hover:text-[#141413]"
            >
              Cómo funciona
            </a>
            <a
              href="#simulador-en-vivo"
              className="transition-colors hover:text-[#141413]"
            >
              Demo en vivo
            </a>
            <a
              href="#modulos"
              className="transition-colors hover:text-[#141413]"
            >
              Módulos
            </a>
            <a
              href="#venezuela"
              className="transition-colors hover:text-[#141413]"
            >
              BCV & Pagos
            </a>
            <a
              href="#faq"
              className="transition-colors hover:text-[#141413]"
            >
              FAQ
            </a>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EBE7DE]/80 px-3.5 py-1 font-numeric text-xs font-medium text-[#141413]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2E5A44]" />
              BCV {formattedRate}
              {isManualOverride ? " · Manual" : ""}
            </span>
          </nav>

          <a
            href="#simulador-en-vivo"
            style={{ backgroundColor: "#141413" }}
            className="inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold text-[#F7F5F0] transition-opacity hover:opacity-90"
          >
            Probar demo interactiva
          </a>
        </div>
      </header>

      {/* HERO EDITORIAL LIMPIO Y RESPIRABLE */}
      <section className="mx-auto max-w-7xl px-6 pt-16 pb-14 md:py-24 lg:px-8">
        <div className="max-w-4xl">
          <div className="inline-flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-[#EBE7DE] px-3.5 py-1 font-numeric text-xs font-semibold tracking-wide text-[#4E4A43]">
              Sábado 21:30 · {brand.city} · {brand.tableCount} mesas, 1 mesonero
            </span>
            <span
              className={`rounded-full px-3 py-1 font-numeric text-xs font-semibold transition-colors ${
                waitingTablesCount > 0
                  ? "text-white"
                  : "bg-[#2E5A44]/12 text-[#2E5A44]"
              }`}
              style={
                waitingTablesCount > 0 ? { backgroundColor: accentHex } : undefined
              }
            >
              {waitingTablesCount} mesas esperando
            </span>
            {isPersonalized && (
              <span className="rounded-full bg-[#141413] px-3 py-1 text-xs font-semibold text-[#F7F5F0]">
                Personalizado para {brand.restaurantName}
              </span>
            )}
          </div>

          <h1 className="mt-7 font-display text-5xl font-semibold leading-[1.04] tracking-[-0.025em] text-[#141413] md:text-6xl lg:text-[66px]">
            Tu mesonero no puede estar en todas las mesas.{" "}
            <span style={{ color: accentHex }}>Tu carta, sí.</span>
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-[#57534E] md:text-xl">
            Sistema operativo de sala para restaurantes en Venezuela: carta
            digital visual por QR sin descargar aplicaciones, comandas directas a
            la pantalla de cocina (KDS), precios anclados automáticamente a la
            tasa oficial del BCV y autopago local con{" "}
            <strong className="font-semibold text-[#141413]">
              0% comisión por venta
            </strong>
            .
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3.5">
            <a
              href="#simulador-en-vivo"
              style={{ backgroundColor: accentHex }}
              className="inline-flex h-12 items-center gap-2.5 rounded-full px-7 text-sm font-semibold text-white transition-opacity hover:opacity-95"
            >
              Probar demo de {brand.restaurantName}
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
            <Link
              href="/admin"
              className="inline-flex h-12 items-center gap-1.5 rounded-full px-5 text-sm font-semibold text-[#57534E] transition-colors hover:text-[#141413]"
            >
              Ver Dashboard Dueño
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {/* MÉTRICAS OPERATIVAS CLARAS */}
          <div className="mt-14 grid grid-cols-2 gap-6 border-t border-black/[0.08] pt-8 sm:grid-cols-4">
            <div>
              <p className="font-numeric text-2xl font-bold text-[#141413]">
                0%
              </p>
              <p className="mt-1 text-xs text-[#635E55]">
                Comisión por plato o pago procesado
              </p>
            </div>
            <div>
              <p className="font-numeric text-2xl font-bold text-[#141413]">
                &lt; 1 seg
              </p>
              <p className="mt-1 text-xs text-[#635E55]">
                Apertura por QR sin descargar apps
              </p>
            </div>
            <div>
              <p className="font-numeric text-2xl font-bold text-[#141413]">
                BCV Live
              </p>
              <p className="mt-1 text-xs text-[#635E55]">
                Conversión USD → Bs. con redondeo bancario
              </p>
            </div>
            <div>
              <p className="font-numeric text-2xl font-bold text-[#141413]">
                48 horas
              </p>
              <p className="mt-1 text-xs text-[#635E55]">
                Activación llave en mano con tu carta
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* QUÉ ES Y CÓMO FUNCIONA EN 4 PASOS */}
      <section
        id="como-funciona"
        className="border-t border-black/[0.07] bg-[#FAF8F4] py-20 md:py-24"
      >
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="max-w-2xl">
            <p
              style={{ color: accentHex }}
              className="font-numeric text-xs font-semibold uppercase tracking-widest"
            >
              Cómo opera en tu local
            </p>
            <h2 className="mt-2.5 font-display text-3xl font-semibold leading-tight tracking-tight text-[#141413] md:text-4xl">
              Un flujo continuo desde el QR en la mesa hasta el cierre de caja.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#57534E]">
              Menu4D conecta al comensal, la cocina y la caja en una misma web
              en tiempo real. Tu equipo dedica el tiempo a hospitalizar y servir
              platos calientes, no a correr con libretas y calculadoras.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex flex-col justify-between rounded-3xl bg-[#F7F5F0] p-6 ring-1 ring-black/[0.07]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#141413] text-[#F7F5F0]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="font-numeric text-xs font-bold text-[#787268]">
                        PASO {item.step}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-semibold leading-snug text-[#141413]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECCIÓN DEL SIMULADOR EN VIVO + PERSONALIZADOR SEMI-PERSONALIZADO */}
      <section
        id="simulador-en-vivo"
        className="border-t border-black/[0.07] bg-[#EFECE4]/70 py-16 md:py-24"
      >
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p
                style={{ color: accentHex }}
                className="font-numeric text-xs font-semibold uppercase tracking-widest"
              >
                Demostración interactiva en vivo
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#141413] md:text-4xl">
                Opera la Mesa 5 de {brand.restaurantName} y mira responder tu cocina.
              </h2>
            </div>

            <p className="max-w-md text-sm leading-relaxed text-[#57534E]">
              Personaliza el restaurante abajo en segundos, envía un pedido desde
              el teléfono y observa cómo entra en vivo al KDS, al llamado de
              mesonero y a la conciliación de Pago Móvil/Zelle.
            </p>
          </div>

          {/* PANEL SEMI-PERSONALIZABLE PARA CLIENTES + QR ESCANEABLE */}
          <DemoCustomizerPanel />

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

      {/* LOS 4 MÓDULOS DEL ECOSISTEMA CON ACCESOS DIRECTOS */}
      <section
        id="modulos"
        className="mx-auto max-w-7xl px-6 py-20 md:py-24 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="font-numeric text-xs font-semibold uppercase tracking-widest text-[#2E5A44]">
            Ecosistema completo sincronizado
          </p>
          <h2 className="mt-2.5 font-display text-3xl font-semibold leading-tight tracking-tight text-[#141413] md:text-4xl">
            Abre cada pantalla real del restaurante y pruébalas en paralelo.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#57534E]">
            Todo lo que personalizaste para{" "}
            <strong className="font-semibold text-[#141413]">
              {brand.restaurantName}
            </strong>{" "}
            ya está activo en las rutas independientes del sistema. Ábrelas en
            pestañas separadas para ver la sincronización en tiempo real.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-3xl bg-white p-7 ring-1 ring-black/[0.08]">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F7F5F0] text-[#141413] ring-1 ring-black/[0.07]">
                  <Smartphone className="h-5 w-5" />
                </span>
                <span className="font-numeric text-xs font-semibold text-[#635E55]">
                  /mesa/5
                </span>
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-[#141413]">
                Carta QR del Comensal
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                Experiencia mobile-first a pantalla completa con fotografías,
                categorías, carrito con notas a cocina, botón de mesonero y
                autopago en USD/Bs.
              </p>
            </div>
            <Link
              href="/mesa/5"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#141413] hover:opacity-75"
            >
              Abrir App QR de Mesa 5
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-3xl bg-[#0D0E11] p-7 text-white ring-1 ring-white/10">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F59E0B]/15 text-[#F59E0B]">
                  <ChefHat className="h-5 w-5" />
                </span>
                <span className="font-numeric text-xs font-semibold text-[#9CA3AF]">
                  /cocina
                </span>
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-white">
                Monitor de Cocina (KDS)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
                Diseñado para leerse a 2 metros en plancha o barra: comandas por
                orden de llegada, cronómetros en vivo, alerta de retraso y
                campana sonora al recibir pedido.
              </p>
            </div>
            <Link
              href="/cocina"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#F59E0B] hover:opacity-85"
            >
              Abrir Monitor KDS completo
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-3xl bg-[#151820] p-7 text-white ring-1 ring-white/10">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#10B981]/15 text-[#34D399]">
                  <LayoutGrid className="h-5 w-5" />
                </span>
                <span className="font-numeric text-xs font-semibold text-[#9CA3AF]">
                  /admin
                </span>
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-white">
                Dashboard Dueño & Caja
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
                Mapa interactivo de mesas, arqueo multimoneda USD/Bs., control
                cambiario BCV con override manual, conciliación de referencias y
                ventas por hora.
              </p>
            </div>
            <Link
              href="/admin"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#34D399] hover:opacity-85"
            >
              Abrir Dashboard Dueño
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* PENSADO PARA LA REALIDAD DE VENEZUELA */}
      <section
        id="venezuela"
        className="border-y border-black/[0.07] bg-[#FAF8F4] py-20 md:py-24"
      >
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-numeric text-xs font-semibold uppercase tracking-widest text-[#2E5A44]">
              Diseñado para Venezuela
            </p>
            <h2 className="mt-2.5 font-display text-3xl font-semibold leading-tight tracking-tight text-[#141413] md:text-4xl">
              Resuelve los dolores reales de cobrar y operar en doble moneda.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            {VENEZUELA_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex items-start gap-4 rounded-3xl bg-[#F7F5F0] p-7 ring-1 ring-black/[0.07]"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#2E5A44]/12 text-[#2E5A44]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#141413]">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#57534E]">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* COMPARACIÓN VISUAL MODERNA DE DOS COLUMNAS + TARJETA EDITORIAL ÚNICA */}
      <section id="comparativa" className="mx-auto max-w-7xl px-6 py-24 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-numeric text-xs font-semibold uppercase tracking-widest text-[#2E5A44]">
            Impacto en sala y caja
          </p>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-[#141413] md:text-5xl">
            Las mismas {brand.tableCount} mesas. El mismo equipo. Cero cuellos de
            botella.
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
              Las {brand.tableCount} mesas piden, repiten ronda y pagan en paralelo.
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
              <span
                style={{ color: accentHex }}
                className="inline-block rounded-full bg-[#EBE7DE] px-3.5 py-1 font-numeric text-xs font-semibold"
              >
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
                  Licencia integral · {brand.restaurantName}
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
                  style={{ backgroundColor: accentHex }}
                  className="mt-6 flex h-12 w-full items-center justify-center rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-95"
                >
                  Activar {brand.restaurantName} en 48h
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PREGUNTAS FRECUENTES PARA DUEÑOS DE RESTAURANTES */}
      <section
        id="faq"
        className="border-t border-black/[0.07] bg-[#FAF8F4] py-20 md:py-24"
      >
        <div className="mx-auto max-w-4xl px-6 lg:px-8">
          <div className="text-center">
            <p className="font-numeric text-xs font-semibold uppercase tracking-widest text-[#2E5A44]">
              Preguntas frecuentes
            </p>
            <h2 className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-[#141413] md:text-4xl">
              Todo lo que preguntan los dueños antes de activar su local.
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.question}
                  className="rounded-2xl bg-[#F7F5F0] ring-1 ring-black/[0.07] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-[#141413] md:text-base">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#57534E] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-black/[0.06] px-6 py-4 text-sm leading-relaxed text-[#57534E]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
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
            {brand.city}, Venezuela · Tasa BCV activa {formattedRate}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function HomePage() {
  return <LandingContent />;
}
