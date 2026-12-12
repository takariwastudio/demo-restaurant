import { MENU_DISHES, type MenuDish } from "@/lib/menu-data";

export type RestaurantPresetId = "grill" | "pizzeria" | "cafe" | "sushi";

export type BrandAccentId = "terracota" | "oliva" | "vino" | "ambar" | "carbon";

export interface BrandAccentOption {
  id: BrandAccentId;
  label: string;
  hex: string;
}

export interface RestaurantPreset {
  id: RestaurantPresetId;
  label: string;
  shortLabel: string;
  defaultName: string;
  defaultCity: string;
  defaultAccent: BrandAccentId;
  tagline: string;
  dishes: MenuDish[];
}

export const BRAND_ACCENTS: BrandAccentOption[] = [
  { id: "terracota", label: "Terracota", hex: "#E84A27" },
  { id: "oliva", label: "Oliva", hex: "#2E5A44" },
  { id: "vino", label: "Vino", hex: "#8B2635" },
  { id: "ambar", label: "Ámbar", hex: "#B45309" },
  { id: "carbon", label: "Carbón", hex: "#141413" },
];

export function getAccentHex(accentId: BrandAccentId): string {
  return BRAND_ACCENTS.find((a) => a.id === accentId)?.hex ?? "#E84A27";
}

export const RESTAURANT_PRESETS: Record<RestaurantPresetId, RestaurantPreset> = {
  grill: {
    id: "grill",
    label: "Grill & Burgers",
    shortLabel: "Grill",
    defaultName: "Brasa CuatroD",
    defaultCity: "Caracas",
    defaultAccent: "terracota",
    tagline: "Hamburguesas smash, pepitos de lomito y entradas criollas",
    dishes: MENU_DISHES,
  },
  pizzeria: {
    id: "pizzeria",
    label: "Pizzería & Trattoria",
    shortLabel: "Pizzería",
    defaultName: "Trattoria Vesuvio",
    defaultCity: "Caracas",
    defaultAccent: "vino",
    tagline: "Masa madre 48h, horno de piedra y pastas artesanales",
    dishes: [
      {
        id: "pizza-margherita",
        name: "Pizza Margherita Napoletana",
        shortName: "Margherita Napoletana",
        category: "Principales",
        basePriceUsd: 11.5,
        description:
          "Masa madre fermentada 48 horas con tomate San Marzano, mozzarella fior di latte fresca, albahaca de huerta y aceite de oliva virgen extra.",
        specs: "32 cm · Masa madre 48h · Fior di latte",
        prepMinutes: 8,
        imagePath:
          "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80",
        tag: "Más pedida",
      },
      {
        id: "pizza-diavola",
        name: "Pizza Diavola & Miel Picante",
        shortName: "Diavola & Miel",
        category: "Principales",
        basePriceUsd: 13.5,
        description:
          "Base de pomodoro italiano, pepperoni curado crujiente, provolone ahumado, orégano siciliano y un hilo de miel infusionada en ají.",
        specs: "32 cm · Pepperoni curado · Miel picante",
        prepMinutes: 9,
        imagePath:
          "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=900&q=80",
        tag: "Favorita",
      },
      {
        id: "focaccia-burrata",
        name: "Focaccia de Romero & Burrata",
        shortName: "Focaccia Burrata",
        category: "Para Picar",
        basePriceUsd: 8.5,
        description:
          "Focaccia tibia recién salida del horno con sal marina en escamas, burrata cremosa entera, tomates confitados y pesto genovés.",
        specs: "Para compartir · Burrata fresca · Pesto",
        prepMinutes: 6,
        imagePath:
          "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80",
      },
      {
        id: "rigatoni-vodka",
        name: "Rigatoni alla Vodka & Parmesano",
        shortName: "Rigatoni Vodka",
        category: "Para Picar",
        basePriceUsd: 12.0,
        description:
          "Pasta italiana al dente envuelta en salsa cremosa de tomate rostizado, toque de vodka artesanal, peperoncino y lluvia de Parmigiano 24 meses.",
        specs: "Pasta al dente · Parmigiano 24m",
        prepMinutes: 11,
        imagePath:
          "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=900&q=80",
      },
      {
        id: "spritz-parchita",
        name: "Spritz de Parchita & Limoncello",
        shortName: "Spritz Parchita",
        category: "Bebidas",
        basePriceUsd: 5.5,
        description:
          "Prosecco bien frío con reducción natural de parchita venezolana, toque de limoncello de la casa y romero fresco.",
        specs: "Copa 350 ml · Prosecco · Parchita",
        prepMinutes: 3,
        imagePath:
          "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  cafe: {
    id: "cafe",
    label: "Café & Brunch",
    shortLabel: "Café",
    defaultName: "Mañana Café & Brunch",
    defaultCity: "Valencia",
    defaultAccent: "ambar",
    tagline: "Café de especialidad, bollería hojaldrada y brunch todo el día",
    dishes: [
      {
        id: "croissant-benedict",
        name: "Croissant Benedictino de Salmón",
        shortName: "Croissant Salmón",
        category: "Principales",
        basePriceUsd: 11.0,
        description:
          "Croissant de mantequilla recién horneado relleno con salmón ahumado, dos huevos poché, salsa holandesa cítrica y cebollín fresco.",
        specs: "Mantequilla francesa · 2 huevos poché",
        prepMinutes: 9,
        imagePath:
          "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=80",
        tag: "Estrella brunch",
      },
      {
        id: "avocado-toast",
        name: "Toast de Aguacate & Huevo Poché",
        shortName: "Avocado Toast",
        category: "Principales",
        basePriceUsd: 8.5,
        description:
          "Hogaza de masa madre tostada, crema de aguacate criollo con limón, queso feta desmenuzado, semillas de sésamo tostado y microbrotes.",
        specs: "Masa madre · Aguacate · Queso feta",
        prepMinutes: 7,
        imagePath:
          "https://images.unsplash.com/photo-1541519227354-08fa5d50c44d?auto=format&fit=crop&w=900&q=80",
        tag: "Favorito",
      },
      {
        id: "tequenos-guayaba",
        name: "Tequeños de Queso & Guayaba",
        shortName: "Tequeños Guayaba",
        category: "Para Picar",
        basePriceUsd: 6.5,
        description:
          "Cinco tequeños tibios rellenos de queso blanco semiduro y bocadillo de guayaba artesanal, espolvoreados con azúcar pulverizada.",
        specs: "5 unidades · Queso blanco · Guayaba",
        prepMinutes: 6,
        imagePath: "/dishes/tequenos.jpg",
      },
      {
        id: "bowl-acai",
        name: "Bowl de Frutos Rojos & Granola",
        shortName: "Bowl Granola",
        category: "Para Picar",
        basePriceUsd: 7.5,
        description:
          "Base cremosa de yogurt griego y frutos rojos con granola horneada en miel de abeja, cambur en rodajas, fresas y mantequilla de maní.",
        specs: "Yogurt griego · Granola artesanal",
        prepMinutes: 4,
        imagePath:
          "https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=900&q=80",
      },
      {
        id: "cold-brew-naranja",
        name: "Cold Brew de Naranja & Panela",
        shortName: "Cold Brew Naranja",
        category: "Bebidas",
        basePriceUsd: 4.0,
        description:
          "Extracción en frío de 18 horas con grano arábica de Mérida, piel de naranja fresca y un toque sutil de melao de panela.",
        specs: "350 ml · Café de Mérida · 18h frío",
        prepMinutes: 2,
        imagePath:
          "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  sushi: {
    id: "sushi",
    label: "Sushi & Nikkei",
    shortLabel: "Sushi",
    defaultName: "Kuro Nikkei Bar",
    defaultCity: "Lechería",
    defaultAccent: "carbon",
    tagline: "Barra sushi contemporánea, cocina nikkei y coctelería de autor",
    dishes: [
      {
        id: "roll-acevichado",
        name: "Roll Acevichado de Salmón (10 pzs)",
        shortName: "Roll Acevichado",
        category: "Principales",
        basePriceUsd: 14.0,
        description:
          "Langostino tempura y aguacate cubiertos con láminas de salmón fresco sellado, salsa acevichada de ají amarillo y crocante de batata.",
        specs: "10 piezas · Salmón · Langostino tempura",
        prepMinutes: 10,
        imagePath:
          "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=900&q=80",
        tag: "Más pedido",
      },
      {
        id: "roll-dinamita",
        name: "Roll Dinamita Crocante (10 pzs)",
        shortName: "Roll Dinamita",
        category: "Principales",
        basePriceUsd: 12.5,
        description:
          "Kani kama cremoso, queso crema y plátano maduro caramelizado, coronado con topping de mariscos gratinados y salsa anguila.",
        specs: "10 piezas · Topping gratinado · Anguila",
        prepMinutes: 10,
        imagePath:
          "https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?auto=format&fit=crop&w=900&q=80",
        tag: "Clásico barra",
      },
      {
        id: "gyozas-cerdo",
        name: "Gyozas Selladas a la Plancha (6 uds)",
        shortName: "Gyozas x6",
        category: "Para Picar",
        basePriceUsd: 7.5,
        description:
          "Empanaditas japonesas rellenas de cerdo especiado con jengibre y cebollín, doradas en base crocante y servidas con salsa ponzu cítrica.",
        specs: "6 unidades · Salsa ponzu · Jengibre",
        prepMinutes: 7,
        imagePath:
          "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=900&q=80",
      },
      {
        id: "tartar-atun",
        name: "Tartar de Atún Rojo & Aguacate",
        shortName: "Tartar de Atún",
        category: "Para Picar",
        basePriceUsd: 11.0,
        description:
          "Dados de atún rojo marinados en sésamo tostado y soya japonesa sobre cama de aguacate cremoso, acompañado de chips de wonton.",
        specs: "Atún fresco · Sésamo · Wonton",
        prepMinutes: 6,
        imagePath:
          "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80",
      },
      {
        id: "te-yuzu",
        name: "Té Verde Frío con Yuzu & Menta",
        shortName: "Té Frío Yuzu",
        category: "Bebidas",
        basePriceUsd: 4.0,
        description:
          "Infusión helada de té verde sencha con cítrico japonés yuzu, miel ligera y hojas frescas de hierbabuena.",
        specs: "400 ml · Sencha · Yuzu cítrico",
        prepMinutes: 2,
        imagePath:
          "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
};

export interface DemoBrandConfig {
  restaurantName: string;
  city: string;
  tableCount: number;
  presetId: RestaurantPresetId;
  accentId: BrandAccentId;
  featuredDishName: string;
  featuredDishPriceUsd: number | null;
}

export const DEFAULT_DEMO_BRAND: DemoBrandConfig = {
  restaurantName: RESTAURANT_PRESETS.grill.defaultName,
  city: RESTAURANT_PRESETS.grill.defaultCity,
  tableCount: 12,
  presetId: "grill",
  accentId: "terracota",
  featuredDishName: "",
  featuredDishPriceUsd: null,
};

export function isValidPresetId(value: string | null): value is RestaurantPresetId {
  return value === "grill" || value === "pizzeria" || value === "cafe" || value === "sushi";
}

export function isValidAccentId(value: string | null): value is BrandAccentId {
  return (
    value === "terracota" ||
    value === "oliva" ||
    value === "vino" ||
    value === "ambar" ||
    value === "carbon"
  );
}

export function clampTableCount(value: number): number {
  if (!Number.isFinite(value)) return 12;
  return Math.min(36, Math.max(4, Math.floor(value)));
}

export function buildDemoMerchantPaymentData(restaurantName: string) {
  const cleanName = restaurantName.trim() || "Brasa CuatroD";
  const slug = cleanName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 20) || "menu4d";

  return {
    commerceName: `${cleanName} C.A.`,
    pagoMovil: {
      bankName: "Banesco",
      bankCode: "0134",
      rif: "J-50482910-3",
      phone: "0412-9405821",
      phoneDigits: "04129405821",
    },
    zelle: {
      email: `pagos@${slug}.com`,
      holder: `${cleanName} LLC`,
    },
  };
}

export function getDishesForBrand(config: DemoBrandConfig): MenuDish[] {
  const preset = RESTAURANT_PRESETS[config.presetId] ?? RESTAURANT_PRESETS.grill;
  const baseDishes = preset.dishes;
  if (!config.featuredDishName.trim() && config.featuredDishPriceUsd === null) {
    return baseDishes;
  }

  return baseDishes.map((dish, idx) => {
    if (idx !== 0) return dish;
    const customName = config.featuredDishName.trim().slice(0, 48);
    const customPrice =
      config.featuredDishPriceUsd !== null &&
      Number.isFinite(config.featuredDishPriceUsd) &&
      config.featuredDishPriceUsd >= 1 &&
      config.featuredDishPriceUsd <= 500
        ? Math.round(config.featuredDishPriceUsd * 100) / 100
        : dish.basePriceUsd;

    return {
      ...dish,
      name: customName || dish.name,
      shortName: customName ? customName.slice(0, 22) : dish.shortName,
      basePriceUsd: customPrice,
    };
  });
}

export function buildBrandQueryString(config: DemoBrandConfig): string {
  const params = new URLSearchParams();
  params.set("local", config.restaurantName.trim().slice(0, 48));
  params.set("ciudad", config.city.trim().slice(0, 32));
  params.set("mesas", String(clampTableCount(config.tableCount)));
  params.set("rubro", config.presetId);
  params.set("color", config.accentId);
  if (config.featuredDishName.trim()) {
    params.set("plato", config.featuredDishName.trim().slice(0, 48));
  }
  if (
    config.featuredDishPriceUsd !== null &&
    Number.isFinite(config.featuredDishPriceUsd) &&
    config.featuredDishPriceUsd >= 1 &&
    config.featuredDishPriceUsd <= 500
  ) {
    params.set("precio", String(config.featuredDishPriceUsd));
  }
  return params.toString();
}
