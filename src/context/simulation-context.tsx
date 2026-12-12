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
import { type MenuDish } from "@/lib/menu-data";
import { useDemoBrand } from "@/context/demo-brand-context";
import { roundBankers } from "@/lib/bcv";

export type KdsOrderStatus = "NUEVO" | "CORRIENDO" | "LISTO";

export interface OrderLineItem {
  dishId: string;
  name: string;
  shortName: string;
  quantity: number;
  unitPriceUsd: number;
}

export interface KdsTicket {
  id: string;
  tableNumber: number;
  items: OrderLineItem[];
  status: KdsOrderStatus;
  createdAtMs: number;
  elapsedSeconds: number;
  note?: string;
}

export type WaiterAlertKind = "call" | "pos-request" | "cash-payment";

export interface FloorAlert {
  id: string;
  tableNumber: number;
  kind: WaiterAlertKind;
  reason: string;
  createdAtLabel: string;
  resolved: boolean;
}

export type VenezuelanPaymentMethod =
  | "pago-movil"
  | "zelle"
  | "efectivo"
  | "punto-venta";

export interface ReportedPayment {
  id: string;
  tableNumber: number;
  method: VenezuelanPaymentMethod;
  methodLabel: string;
  subtotalUsd: number;
  serviceTipUsd: number;
  totalUsd: number;
  bcvRateSnapshot: number;
  totalVes: number;
  reference: string;
  includesService10: boolean;
  status: "pendiente" | "conciliado";
  createdAtLabel: string;
}

export interface GuestReview {
  tableNumber: number;
  stars: number;
  comment: string;
  submittedAtLabel: string;
}

export type DiningZone = "Salón Principal" | "Ventanal" | "Terraza";

export interface DiningTableInfo {
  tableNumber: number;
  seats: number;
  guests: number;
  zone: DiningZone;
  occupied: boolean;
  billItems: OrderLineItem[];
}

export interface HourlyMetricPoint {
  hourLabel: string;
  salesUsd: number;
  ordersCount: number;
}

interface SharedPersistedState {
  waitingTablesCount: number;
  tables: DiningTableInfo[];
  kdsTickets: KdsTicket[];
  floorAlerts: FloorAlert[];
  reportedPayments: ReportedPayment[];
  cashboxClosedUsd: number;
  hourlyMetrics: HourlyMetricPoint[];
  reviews: GuestReview[];
}

interface SimulationContextValue {
  waitingTablesCount: number;
  activeTablesCount: number;
  /** Mapa vivo de las 12 mesas del local para /admin y /mesa/[numero] */
  tables: DiningTableInfo[];
  hourlyMetrics: HourlyMetricPoint[];
  reviews: GuestReview[];
  /** Estado del Simulador Mesa 5 (retrocompatible con Landing) */
  selectedDish: MenuDish;
  selectDish: (dishId: string) => void;
  cart: OrderLineItem[];
  cartCount: number;
  cartSubtotalUsd: number;
  addToCart: (dish: MenuDish, quantity?: number) => void;
  updateCartQty: (dishId: string, delta: number) => void;
  submitOrderToKitchen: (note?: string) => KdsTicket | null;
  table5BillItems: OrderLineItem[];
  table5SubtotalUsd: number;
  includeService10: boolean;
  setIncludeService10: (enabled: boolean) => void;
  table5ServiceUsd: number;
  table5TotalUsd: number;
  latestTable5Ticket: KdsTicket | null;
  latestTable5Payment: ReportedPayment | null;
  table5Review: GuestReview | null;
  callWaiterFromTable5: (reason?: string) => void;
  reportTable5Payment: (payload: {
    method: VenezuelanPaymentMethod;
    methodLabel: string;
    bcvRate: number;
    totalVes: number;
    reference: string;
  }) => ReportedPayment;
  submitTable5Review: (stars: number, comment: string) => void;
  /** Operaciones multi-mesa para /mesa/[numero], /cocina y /admin */
  getTableBillItems: (tableNumber: number) => OrderLineItem[];
  submitOrderForTable: (
    tableNumber: number,
    items: OrderLineItem[],
    note?: string
  ) => KdsTicket | null;
  callWaiterFromTable: (tableNumber: number, reason?: string) => void;
  reportPaymentForTable: (payload: {
    tableNumber: number;
    method: VenezuelanPaymentMethod;
    methodLabel: string;
    subtotalUsd: number;
    serviceTipUsd: number;
    totalUsd: number;
    bcvRate: number;
    totalVes: number;
    reference: string;
    includesService10: boolean;
  }) => ReportedPayment;
  submitTableReview: (
    tableNumber: number,
    stars: number,
    comment: string
  ) => void;
  /** KDS, Salón y Caja */
  kdsTickets: KdsTicket[];
  advanceKdsTicket: (ticketId: string) => void;
  floorAlerts: FloorAlert[];
  unresolvedAlertsCount: number;
  resolveFloorAlert: (alertId: string) => void;
  reportedPayments: ReportedPayment[];
  cashboxClosedUsd: number;
  reconcilePayment: (paymentId: string) => void;
  resetPeakHourDemo: () => void;
}

const STORAGE_KEY = "menu4d:ecosystem-state:v1";
const CHANNEL_NAME = "menu4d-live-bus-v1";

const SimulationContext = createContext<SimulationContextValue | null>(null);

function nowCaracasTimeLabel(): string {
  return new Intl.DateTimeFormat("es-VE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
}

const INITIAL_TABLE5_SERVED: OrderLineItem[] = [
  {
    dishId: "tequenos",
    name: "Tequeños de Queso Blanco",
    shortName: "Tequeños x6",
    quantity: 1,
    unitPriceUsd: 6.0,
  },
  {
    dishId: "papelon-limon",
    name: "Papelón con Limón Granizado",
    shortName: "Papelón Frappé",
    quantity: 2,
    unitPriceUsd: 3.5,
  },
];

const INITIAL_CART: OrderLineItem[] = [
  {
    dishId: "smash-burger",
    name: "Hamburguesa Doble Smash",
    shortName: "Hamburguesa Smash",
    quantity: 1,
    unitPriceUsd: 12.0,
  },
];

function createInitialTables(): DiningTableInfo[] {
  const presets: Array<{
    n: number;
    seats: number;
    guests: number;
    zone: DiningZone;
    occupied: boolean;
    items: OrderLineItem[];
  }> = [
    {
      n: 1,
      seats: 2,
      guests: 2,
      zone: "Ventanal",
      occupied: true,
      items: [
        {
          dishId: "pepito-gratinado",
          name: "Pepito Gratinado de Lomito",
          shortName: "Pepito Gratinado",
          quantity: 2,
          unitPriceUsd: 10.5,
        },
      ],
    },
    {
      n: 2,
      seats: 4,
      guests: 3,
      zone: "Salón Principal",
      occupied: true,
      items: [
        {
          dishId: "smash-burger",
          name: "Hamburguesa Doble Smash",
          shortName: "Hamburguesa Smash",
          quantity: 2,
          unitPriceUsd: 12.0,
        },
        {
          dishId: "papas-rusticas",
          name: "Papas Rústicas & Alioli Asado",
          shortName: "Papas Rústicas",
          quantity: 1,
          unitPriceUsd: 5.5,
        },
      ],
    },
    {
      n: 3,
      seats: 4,
      guests: 4,
      zone: "Salón Principal",
      occupied: true,
      items: [
        {
          dishId: "smash-burger",
          name: "Hamburguesa Doble Smash",
          shortName: "Hamburguesa Smash",
          quantity: 3,
          unitPriceUsd: 12.0,
        },
      ],
    },
    { n: 4, seats: 2, guests: 0, zone: "Ventanal", occupied: false, items: [] },
    {
      n: 5,
      seats: 4,
      guests: 2,
      zone: "Salón Principal",
      occupied: true,
      items: INITIAL_TABLE5_SERVED,
    },
    {
      n: 6,
      seats: 6,
      guests: 5,
      zone: "Salón Principal",
      occupied: true,
      items: [
        {
          dishId: "tequenos",
          name: "Tequeños de Queso Blanco",
          shortName: "Tequeños x6",
          quantity: 2,
          unitPriceUsd: 6.0,
        },
        {
          dishId: "pepito-gratinado",
          name: "Pepito Gratinado de Lomito",
          shortName: "Pepito Gratinado",
          quantity: 3,
          unitPriceUsd: 10.5,
        },
      ],
    },
    {
      n: 7,
      seats: 4,
      guests: 2,
      zone: "Terraza",
      occupied: true,
      items: [
        {
          dishId: "papelon-limon",
          name: "Papelón con Limón Granizado",
          shortName: "Papelón Frappé",
          quantity: 2,
          unitPriceUsd: 3.5,
        },
      ],
    },
    {
      n: 8,
      seats: 4,
      guests: 4,
      zone: "Terraza",
      occupied: true,
      items: [
        {
          dishId: "smash-burger",
          name: "Hamburguesa Doble Smash",
          shortName: "Hamburguesa Smash",
          quantity: 2,
          unitPriceUsd: 12.0,
        },
      ],
    },
    { n: 9, seats: 2, guests: 0, zone: "Ventanal", occupied: false, items: [] },
    {
      n: 10,
      seats: 4,
      guests: 3,
      zone: "Terraza",
      occupied: true,
      items: [
        {
          dishId: "papas-rusticas",
          name: "Papas Rústicas & Alioli Asado",
          shortName: "Papas Rústicas",
          quantity: 2,
          unitPriceUsd: 5.5,
        },
      ],
    },
    {
      n: 11,
      seats: 4,
      guests: 2,
      zone: "Salón Principal",
      occupied: true,
      items: [
        {
          dishId: "pepito-gratinado",
          name: "Pepito Gratinado de Lomito",
          shortName: "Pepito Gratinado",
          quantity: 1,
          unitPriceUsd: 10.5,
        },
        {
          dishId: "papelon-limon",
          name: "Papelón con Limón Granizado",
          shortName: "Papelón Frappé",
          quantity: 2,
          unitPriceUsd: 3.5,
        },
      ],
    },
    {
      n: 12,
      seats: 6,
      guests: 6,
      zone: "Terraza",
      occupied: true,
      items: [
        {
          dishId: "smash-burger",
          name: "Hamburguesa Doble Smash",
          shortName: "Hamburguesa Smash",
          quantity: 4,
          unitPriceUsd: 12.0,
        },
        {
          dishId: "tequenos",
          name: "Tequeños de Queso Blanco",
          shortName: "Tequeños x6",
          quantity: 2,
          unitPriceUsd: 6.0,
        },
      ],
    },
  ];

  return presets.map((p) => ({
    tableNumber: p.n,
    seats: p.seats,
    guests: p.guests,
    zone: p.zone,
    occupied: p.occupied,
    billItems: p.items,
  }));
}

function createInitialTickets(): KdsTicket[] {
  const now = Date.now();
  return [
    {
      id: "kds-m2",
      tableNumber: 2,
      status: "CORRIENDO",
      createdAtMs: now - 254_000,
      elapsedSeconds: 254,
      items: [
        {
          dishId: "smash-burger",
          name: "Hamburguesa Doble Smash",
          shortName: "Hamburguesa Smash",
          quantity: 2,
          unitPriceUsd: 12.0,
        },
        {
          dishId: "papas-rusticas",
          name: "Papas Rústicas & Alioli Asado",
          shortName: "Papas Rústicas",
          quantity: 1,
          unitPriceUsd: 5.5,
        },
      ],
    },
    {
      id: "kds-m11",
      tableNumber: 11,
      status: "CORRIENDO",
      createdAtMs: now - 92_000,
      elapsedSeconds: 92,
      items: [
        {
          dishId: "pepito-gratinado",
          name: "Pepito Gratinado de Lomito",
          shortName: "Pepito Gratinado",
          quantity: 1,
          unitPriceUsd: 10.5,
        },
        {
          dishId: "papelon-limon",
          name: "Papelón con Limón Granizado",
          shortName: "Papelón Frappé",
          quantity: 2,
          unitPriceUsd: 3.5,
        },
      ],
    },
  ];
}

function createInitialHourlyMetrics(): HourlyMetricPoint[] {
  return [
    { hourLabel: "18:00", salesUsd: 42.0, ordersCount: 3 },
    { hourLabel: "19:00", salesUsd: 96.5, ordersCount: 6 },
    { hourLabel: "20:00", salesUsd: 164.0, ordersCount: 10 },
    { hourLabel: "21:00", salesUsd: 184.0, ordersCount: 12 },
    { hourLabel: "22:00", salesUsd: 0, ordersCount: 0 },
    { hourLabel: "23:00", salesUsd: 0, ordersCount: 0 },
  ];
}

function createDefaultSharedState(): SharedPersistedState {
  return {
    waitingTablesCount: 0,
    tables: createInitialTables(),
    kdsTickets: createInitialTickets(),
    floorAlerts: [],
    reportedPayments: [],
    cashboxClosedUsd: 486.5,
    hourlyMetrics: createInitialHourlyMetrics(),
    reviews: [],
  };
}

export function SimulationProvider({ children }: { children: React.ReactNode }) {
  const { dishes } = useDemoBrand();
  const [shared, setShared] = useState<SharedPersistedState>(() =>
    createDefaultSharedState()
  );
  const [selectedDishId, setSelectedDishId] = useState<string>(
    dishes[0]?.id ?? "smash-burger"
  );
  const [cart, setCart] = useState<OrderLineItem[]>(INITIAL_CART);
  const [includeService10, setIncludeService10] = useState<boolean>(true);

  const channelRef = useRef<BroadcastChannel | null>(null);

  // Hidratación y bus multi-pestaña en tiempo real (/mesa/5 <-> /cocina <-> /admin <-> /)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SharedPersistedState;
        if (parsed && Array.isArray(parsed.tables) && Array.isArray(parsed.kdsTickets)) {
          setShared(parsed);
        }
      }
    } catch {
      // Ignorar datos corruptos previos
    }

    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      const bc = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = bc;
      bc.onmessage = (ev: MessageEvent<SharedPersistedState>) => {
        if (ev.data && Array.isArray(ev.data.kdsTickets)) {
          setShared(ev.data);
        }
      };
    }

    const handleStorage = (ev: StorageEvent) => {
      if (ev.key === STORAGE_KEY && ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue) as SharedPersistedState;
          if (parsed && Array.isArray(parsed.kdsTickets)) {
            setShared(parsed);
          }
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

  const commitShared = useCallback(
    (updater: (prev: SharedPersistedState) => SharedPersistedState) => {
      setShared((prev) => {
        const next = updater(prev);
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          channelRef.current?.postMessage(next);
        } catch {
          // Silencioso en modo privado restringido
        }
        return next;
      });
    },
    []
  );

  // Cronómetro vivo cada 1s para todas las comandas activas
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      setShared((prev) => ({
        ...prev,
        kdsTickets: prev.kdsTickets.map((ticket) =>
          ticket.status === "LISTO"
            ? ticket
            : {
                ...ticket,
                elapsedSeconds: Math.max(
                  0,
                  Math.floor((now - ticket.createdAtMs) / 1000)
                ),
              }
        ),
      }));
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const selectedDish = useMemo(
    () => dishes.find((d) => d.id === selectedDishId) ?? dishes[0],
    [dishes, selectedDishId]
  );

  const selectDish = useCallback((dishId: string) => {
    setSelectedDishId(dishId);
  }, []);

  const addToCart = useCallback((dish: MenuDish, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.dishId === dish.id);
      if (existing) {
        return prev.map((item) =>
          item.dishId === dish.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [
        ...prev,
        {
          dishId: dish.id,
          name: dish.name,
          shortName: dish.shortName,
          quantity,
          unitPriceUsd: dish.basePriceUsd,
        },
      ];
    });
  }, []);

  const updateCartQty = useCallback((dishId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.dishId === dishId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const cartSubtotalUsd = useMemo(
    () =>
      roundBankers(
        cart.reduce((acc, item) => acc + item.unitPriceUsd * item.quantity, 0),
        2
      ),
    [cart]
  );

  const submitOrderForTable = useCallback(
    (
      tableNumber: number,
      items: OrderLineItem[],
      note?: string
    ): KdsTicket | null => {
      if (items.length === 0) return null;
      const snapshot = items.map((i) => ({ ...i }));
      const newTicket: KdsTicket = {
        id: `kds-m${tableNumber}-${Date.now()}`,
        tableNumber,
        items: snapshot,
        status: "NUEVO",
        createdAtMs: Date.now(),
        elapsedSeconds: 0,
        note: note?.trim().slice(0, 140) || undefined,
      };

      commitShared((prev) => {
        const existsTable = prev.tables.some(
          (t) => t.tableNumber === tableNumber
        );
        const updatedTables = existsTable
          ? prev.tables.map((t) => {
              if (t.tableNumber !== tableNumber) return t;
              const merged = [...t.billItems];
              for (const inc of snapshot) {
                const idx = merged.findIndex((m) => m.dishId === inc.dishId);
                if (idx >= 0) {
                  merged[idx] = {
                    ...merged[idx],
                    quantity: merged[idx].quantity + inc.quantity,
                  };
                } else {
                  merged.push({ ...inc });
                }
              }
              return {
                ...t,
                occupied: true,
                guests: Math.max(t.guests, 2),
                billItems: merged,
              };
            })
          : [
              ...prev.tables,
              {
                tableNumber,
                seats: 4,
                guests: 2,
                zone: "Salón Principal" as DiningZone,
                occupied: true,
                billItems: snapshot,
              },
            ];

        return {
          ...prev,
          waitingTablesCount: 0,
          kdsTickets: [...prev.kdsTickets, newTicket],
          tables: updatedTables,
        };
      });

      return newTicket;
    },
    [commitShared]
  );

  const submitOrderToKitchen = useCallback(
    (note?: string): KdsTicket | null => {
      const created = submitOrderForTable(5, cart, note);
      if (created) {
        setCart([]);
      }
      return created;
    },
    [cart, submitOrderForTable]
  );

  const advanceKdsTicket = useCallback(
    (ticketId: string) => {
      commitShared((prev) => ({
        ...prev,
        kdsTickets: prev.kdsTickets.map((ticket) => {
          if (ticket.id !== ticketId) return ticket;
          if (ticket.status === "NUEVO") {
            return { ...ticket, status: "CORRIENDO" };
          }
          if (ticket.status === "CORRIENDO") {
            return { ...ticket, status: "LISTO" };
          }
          return ticket;
        }),
      }));
    },
    [commitShared]
  );

  const getTableBillItems = useCallback(
    (tableNumber: number): OrderLineItem[] => {
      const found = shared.tables.find((t) => t.tableNumber === tableNumber);
      if (found && found.billItems.length > 0) {
        return found.billItems;
      }
      return INITIAL_TABLE5_SERVED;
    },
    [shared.tables]
  );

  const table5BillItems = useMemo(
    () => getTableBillItems(5),
    [getTableBillItems]
  );

  const table5SubtotalUsd = useMemo(
    () =>
      roundBankers(
        table5BillItems.reduce(
          (acc, item) => acc + item.unitPriceUsd * item.quantity,
          0
        ),
        2
      ),
    [table5BillItems]
  );

  const table5ServiceUsd = useMemo(
    () => (includeService10 ? roundBankers(table5SubtotalUsd * 0.1, 2) : 0),
    [includeService10, table5SubtotalUsd]
  );

  const table5TotalUsd = useMemo(
    () => roundBankers(table5SubtotalUsd + table5ServiceUsd, 2),
    [table5SubtotalUsd, table5ServiceUsd]
  );

  const latestTable5Ticket = useMemo(() => {
    const t5 = shared.kdsTickets.filter((t) => t.tableNumber === 5);
    return t5.length > 0 ? t5[t5.length - 1] : null;
  }, [shared.kdsTickets]);

  const callWaiterFromTable = useCallback(
    (tableNumber: number, reason = "Solicitó asistencia en mesa") => {
      const newAlert: FloorAlert = {
        id: `alert-m${tableNumber}-${Date.now()}`,
        tableNumber,
        kind: "call",
        reason,
        createdAtLabel: nowCaracasTimeLabel(),
        resolved: false,
      };
      commitShared((prev) => ({
        ...prev,
        floorAlerts: [newAlert, ...prev.floorAlerts],
      }));
    },
    [commitShared]
  );

  const callWaiterFromTable5 = useCallback(
    (reason?: string) => callWaiterFromTable(5, reason),
    [callWaiterFromTable]
  );

  const resolveFloorAlert = useCallback(
    (alertId: string) => {
      commitShared((prev) => ({
        ...prev,
        floorAlerts: prev.floorAlerts.map((a) =>
          a.id === alertId ? { ...a, resolved: true } : a
        ),
      }));
    },
    [commitShared]
  );

  const unresolvedAlertsCount = useMemo(
    () => shared.floorAlerts.filter((a) => !a.resolved).length,
    [shared.floorAlerts]
  );

  const reportPaymentForTable = useCallback(
    (payload: {
      tableNumber: number;
      method: VenezuelanPaymentMethod;
      methodLabel: string;
      subtotalUsd: number;
      serviceTipUsd: number;
      totalUsd: number;
      bcvRate: number;
      totalVes: number;
      reference: string;
      includesService10: boolean;
    }): ReportedPayment => {
      const payment: ReportedPayment = {
        id: `pay-m${payload.tableNumber}-${Date.now()}`,
        tableNumber: payload.tableNumber,
        method: payload.method,
        methodLabel: payload.methodLabel,
        subtotalUsd: payload.subtotalUsd,
        serviceTipUsd: payload.serviceTipUsd,
        totalUsd: payload.totalUsd,
        bcvRateSnapshot: payload.bcvRate,
        totalVes: payload.totalVes,
        reference: payload.reference,
        includesService10: payload.includesService10,
        status: "pendiente",
        createdAtLabel: nowCaracasTimeLabel(),
      };

      commitShared((prev) => {
        const extraAlerts = [...prev.floorAlerts];
        if (payload.method === "punto-venta" || payload.method === "efectivo") {
          extraAlerts.unshift({
            id: `alert-pay-${Date.now()}`,
            tableNumber: payload.tableNumber,
            kind:
              payload.method === "punto-venta" ? "pos-request" : "cash-payment",
            reason:
              payload.method === "punto-venta"
                ? `Solicitó Punto de Venta (${payload.reference})`
                : `Pago en Efectivo listo (${payload.reference})`,
            createdAtLabel: nowCaracasTimeLabel(),
            resolved: false,
          });
        }
        return {
          ...prev,
          reportedPayments: [payment, ...prev.reportedPayments],
          floorAlerts: extraAlerts,
        };
      });

      return payment;
    },
    [commitShared]
  );

  const reportTable5Payment = useCallback(
    (payload: {
      method: VenezuelanPaymentMethod;
      methodLabel: string;
      bcvRate: number;
      totalVes: number;
      reference: string;
    }) =>
      reportPaymentForTable({
        tableNumber: 5,
        method: payload.method,
        methodLabel: payload.methodLabel,
        subtotalUsd: table5SubtotalUsd,
        serviceTipUsd: table5ServiceUsd,
        totalUsd: table5TotalUsd,
        bcvRate: payload.bcvRate,
        totalVes: payload.totalVes,
        reference: payload.reference,
        includesService10: includeService10,
      }),
    [
      includeService10,
      reportPaymentForTable,
      table5ServiceUsd,
      table5SubtotalUsd,
      table5TotalUsd,
    ]
  );

  const reconcilePayment = useCallback(
    (paymentId: string) => {
      commitShared((prev) => {
        const target = prev.reportedPayments.find((p) => p.id === paymentId);
        if (!target || target.status === "conciliado") return prev;

        const nextCashbox = roundBankers(
          prev.cashboxClosedUsd + target.totalUsd,
          2
        );
        const nextMetrics = prev.hourlyMetrics.map((m) =>
          m.hourLabel === "21:00"
            ? {
                ...m,
                salesUsd: roundBankers(m.salesUsd + target.totalUsd, 2),
                ordersCount: m.ordersCount + 1,
              }
            : m
        );

        return {
          ...prev,
          cashboxClosedUsd: nextCashbox,
          hourlyMetrics: nextMetrics,
          reportedPayments: prev.reportedPayments.map((p) =>
            p.id === paymentId ? { ...p, status: "conciliado" } : p
          ),
        };
      });
    },
    [commitShared]
  );

  const latestTable5Payment = useMemo(
    () => shared.reportedPayments.find((p) => p.tableNumber === 5) ?? null,
    [shared.reportedPayments]
  );

  const submitTableReview = useCallback(
    (tableNumber: number, stars: number, comment: string) => {
      const review: GuestReview = {
        tableNumber,
        stars,
        comment: comment.trim() || "Servicio ágil y pago inmediato desde la mesa.",
        submittedAtLabel: nowCaracasTimeLabel(),
      };
      commitShared((prev) => ({
        ...prev,
        reviews: [
          review,
          ...prev.reviews.filter((r) => r.tableNumber !== tableNumber),
        ],
      }));
    },
    [commitShared]
  );

  const submitTable5Review = useCallback(
    (stars: number, comment: string) => submitTableReview(5, stars, comment),
    [submitTableReview]
  );

  const table5Review = useMemo(
    () => shared.reviews.find((r) => r.tableNumber === 5) ?? null,
    [shared.reviews]
  );

  const resetPeakHourDemo = useCallback(() => {
    const fresh = createDefaultSharedState();
    fresh.waitingTablesCount = 9;
    commitShared(() => fresh);
    setCart(INITIAL_CART);
    setIncludeService10(true);

    window.setTimeout(() => {
      commitShared((prev) => ({ ...prev, waitingTablesCount: 0 }));
    }, 1800);
  }, [commitShared]);

  const activeTablesCount = useMemo(
    () => shared.tables.filter((t) => t.occupied).length,
    [shared.tables]
  );

  const value = useMemo<SimulationContextValue>(
    () => ({
      waitingTablesCount: shared.waitingTablesCount,
      activeTablesCount,
      tables: shared.tables,
      hourlyMetrics: shared.hourlyMetrics,
      reviews: shared.reviews,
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
      latestTable5Payment,
      table5Review,
      callWaiterFromTable5,
      reportTable5Payment,
      submitTable5Review,
      getTableBillItems,
      submitOrderForTable,
      callWaiterFromTable,
      reportPaymentForTable,
      submitTableReview,
      kdsTickets: shared.kdsTickets,
      advanceKdsTicket,
      floorAlerts: shared.floorAlerts,
      unresolvedAlertsCount,
      resolveFloorAlert,
      reportedPayments: shared.reportedPayments,
      cashboxClosedUsd: shared.cashboxClosedUsd,
      reconcilePayment,
      resetPeakHourDemo,
    }),
    [
      shared,
      activeTablesCount,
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
      table5ServiceUsd,
      table5TotalUsd,
      latestTable5Ticket,
      latestTable5Payment,
      table5Review,
      callWaiterFromTable5,
      reportTable5Payment,
      submitTable5Review,
      getTableBillItems,
      submitOrderForTable,
      callWaiterFromTable,
      reportPaymentForTable,
      submitTableReview,
      advanceKdsTicket,
      unresolvedAlertsCount,
      resolveFloorAlert,
      reconcilePayment,
      resetPeakHourDemo,
    ]
  );

  return (
    <SimulationContext.Provider value={value}>
      {children}
    </SimulationContext.Provider>
  );
}

export function useSimulation(): SimulationContextValue {
  const ctx = useContext(SimulationContext);
  if (!ctx) {
    throw new Error(
      "useSimulation debe utilizarse dentro de <SimulationProvider>"
    );
  }
  return ctx;
}
