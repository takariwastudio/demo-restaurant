export type MenuCategory = "Principales" | "Para Picar" | "Bebidas";

export interface MenuDish {
  id: string;
  name: string;
  shortName: string;
  category: MenuCategory;
  /** Precio base inmutable en USD (única verdad contable) */
  basePriceUsd: number;
  description: string;
  specs: string;
  prepMinutes: number;
  imagePath?: string;
  tag?: string;
}

export const MENU_DISHES: MenuDish[] = [
  {
    id: "smash-burger",
    name: "Hamburguesa Doble Smash",
    shortName: "Hamburguesa Smash",
    category: "Principales",
    basePriceUsd: 12.0,
    description:
      "Doble carne madurada (180g) sellada en plancha de hierro con bordes crocantes, cuádruple cheddar fundido, tocineta ahumada, pepinillos encurtidos y salsa de la casa en pan brioche artesanal.",
    specs: "180g res · Pan brioche · Tocineta",
    prepMinutes: 9,
    imagePath: "/dishes/smash-burger.jpg",
    tag: "Más pedido",
  },
  {
    id: "pepito-gratinado",
    name: "Pepito Gratinado de Lomito",
    shortName: "Pepito Gratinado",
    category: "Principales",
    basePriceUsd: 10.5,
    description:
      "Baguette artesanal tostada de 26 cm rellena con lomito salteado al fuego, costra gratinada de queso de mano y gouda, papitas crocantes y reducción fresca de ajo y cilantro.",
    specs: "26 cm · Lomito · Queso de mano",
    prepMinutes: 10,
    imagePath: "/dishes/pepito-gratinado.jpg",
    tag: "Clásico local",
  },
  {
    id: "tequenos",
    name: "Tequeños de Queso Blanco",
    shortName: "Tequeños x6",
    category: "Para Picar",
    basePriceUsd: 6.0,
    description:
      "Seis tequeños envueltos a mano en masa dorada al momento con corazón tibio de queso blanco semiduro llanero, acompañados de guasacaca cremosa de aguacate.",
    specs: "6 unidades · Guasacaca cremosa",
    prepMinutes: 6,
    imagePath: "/dishes/tequenos.jpg",
  },
  {
    id: "papas-rusticas",
    name: "Papas Rústicas & Alioli Asado",
    shortName: "Papas Rústicas",
    category: "Para Picar",
    basePriceUsd: 5.5,
    description:
      "Gajos de papa andina con piel en doble fritura crocante, romero fresco, escamas de sal marina, lluvia de parmesano curado y alioli de ajo rostizado.",
    specs: "Papa andina · Parmesano · Alioli",
    prepMinutes: 7,
    imagePath: "/dishes/papas-rusticas.jpg",
  },
  {
    id: "papelon-limon",
    name: "Papelón con Limón Granizado",
    shortName: "Papelón Frappé",
    category: "Bebidas",
    basePriceUsd: 3.5,
    description:
      "Melao artesanal de panela orgánica tachirense infusionado con jugo recién exprimido de limón persa, servido bien frío sobre hielo frappé cristalino.",
    specs: "450 ml · Panela tachirense · Limón",
    prepMinutes: 3,
    imagePath: "/dishes/papelon-limon.jpg",
  },
];

export const MERCHANT_PAYMENT_DATA = {
  commerceName: "Brasa CuatroD C.A.",
  pagoMovil: {
    bankName: "Banesco",
    bankCode: "0134",
    rif: "J-50482910-3",
    phone: "0412-9405821",
    phoneDigits: "04129405821",
  },
  zelle: {
    email: "pagos@brasacuatro.com",
    holder: "Brasa Cuatro LLC",
  },
} as const;
