# REGLAS DE DISEÑO, ARQUITECTURA Y MERCADO — MENU4D (VENEZUELA)

## 1. STACK Y SISTEMA DE COMPONENTES (SHADCN/UI CUSTOM)
- **Base obligatoria:** Usa `shadcn/ui` con Tailwind CSS y Lucide Icons.
- **Anti-default de shadcn:** Está PROHIBIDO dejar el tema por defecto de shadcn (`zinc` genérico con bordes estándar y fuente `Inter`). Sobrescribe las variables CSS en `globals.css` (`--background`, `--foreground`, `--primary`, `--border`, `--radius`) según el contexto de cada vista.
- **Componentes clave a usar:** `Tabs` (para selector Foto | Video | 3D), `Drawer` (para carrito y cuenta en móvil), `Badge` (estados de comanda y tasas), `Table` / `Card` (con borde de `1px` sólido y cero sombras difusas `shadow-none`).

## 2. CONTEXTO MERCADO VENEZOLANO (MONEDA Y PAGOS)
- **Doble Moneda (USD / Bs.):** Todos los precios deben mostrarse con jerarquía clara: monto principal en **USD** (`$14.50`) y conversión automática en **Bolívares** (`Bs. 580,00` o según tasa BCV configurable en tiempo real en el sistema).
- **Métodos de Pago Locales (Autopago en mesa):** En la vista `Tu cuenta`, reemplaza pasarelas extranjeras por flujo nativo de Venezuela: **Pago Móvil** (con botón de copiar datos rápidos: RIF, teléfono, banco y monto exacto en Bs. + campo para referencia), **Zelle**, **Efectivo ($/Bs.)** y **Punto de Venta / Biopago en mesa**.
- **Ejemplos y copy local:** Usa platos y precios realistas del mercado venezolano (ej. *Hamburguesa Doble Smash — $12.00 / Bs. 480,00*, *Pepito Gratinado — $10.50*, *Tequeños de Queso Blanco — $6.00*). Vocabulario natural: *mesonero* o *mozo*, *cuenta*, *referencia*, *tasa BCV*.

## 3. PROHIBICIONES ESTRICTAS (ANTI-CLICHÉ DE IA)
- PROHIBIDO usar degradados púrpura/azul, efectos glassmorphism genéricos o esquinas súper redondeadas (`rounded-3xl`) en cada tarjeta.
- PROHIBIDO usar las fuentes `Inter`, `Roboto`, `Fraunces` o `Plus Jakarta Sans`. Toda la aplicación debe usar obligatoriamente **`Jost`**.
- PROHIBIDO crear una landing page SaaS tradicional con 3 tarjetas de precios simétricas e ilustraciones vectoriales genéricas.

## 4. IDENTIDAD DUAL DEL ECOSISTEMA

### A. Landing Page & App del Comensal (Mobile-First)
- **Estética:** Editorial gastronómico moderno y táctil (inspirado en cartas físicas de autor, alto contraste, fotografía/3D protagonista).
- **Paleta:** Fondo crema cálido (`#F7F5F0`), tinta oscura (`#141413`), acento terracota/fuego (`#E84A27`) para acciones de pedido (`Pedir · Mesa 5`), verde oliva (`#2E5A44`) para confirmaciones.
- **Tipografía única obligatoria (`Jost`):** Importar `Jost` desde `next/font/google` (pesos `400, 500, 600, 700`) como fuente principal (`font-sans` y títulos) de toda la web y el simulador. Usar `tabular-nums` sobre `Jost` para precios en `$` y `Bs.`.
- **Visor 3D/AR:** Ocupa el 55% superior de la pantalla sin cajas encerrándolo, usando `Tabs` minimalistas (`Foto | Video | 3D`) y un botón flotante sólido `Ver en mi mesa (AR)`.

### B. Vistas Operativas: Cocina (KDS), Mesonero y Dashboard Dueño
- **Estética:** Utilitaria de alta densidad (estilo POS industrial de alta velocidad). Cero adornos, legibilidad a 2 metros.
- **Paleta:** Modo oscuro industrial (`#0D0E10` fondo, `#181A1F` tarjetas, bordes sólidos de 1px `#2A2D35`).
- **Semántica de Estado (`Badge`):**
  - `NUEVO`: Ámbar intenso (`#F59E0B`)
  - `CORRIENDO`: Rojo alerta (`#EF4444`)
  - `LISTO ✓`: Verde esmeralda sólido (`#10B981`)
- **Tipografía:** Números de mesa (`MESA 5`), cronómetros (`03:02`) y totales de caja (`$1,240.50 / Bs. 49.620,00`) obligatoriamente en `Jost` con `tabular-nums`.

## 5. MOTOR CAMBIARIO ANCLADO AL BCV (REGLA OBLIGATORIA)
- **Fuente de datos en tiempo real:** El sistema debe consumir una API pública y gratuita de tasas de Venezuela (ej. `https://dolarapi.com` o `https://pydolarve.org`) desde un endpoint/hook centralizado (`useBcvRate`) con caché de 30 minutos (`revalidate: 1800`) para evitar bloqueos por límite de peticiones.
- **Tolerancia a fallos (Fallback):** Si la API externa falla o tarda más de 3 segundos, debe usar automáticamente la última tasa guardada en `localStorage` / base de datos, y permitir al dueño hacer un **ajuste manual de emergencia** desde el Dashboard de Caja.
- **Inmutabilidad del precio base:** Todos los productos en la base de datos se almacenan únicamente en **USD** (`basePriceUsd`). El monto en Bolívares (`priceVes`) se calcula dinámicamente en tiempo real (`basePriceUsd * bcvRate`) usando redondeo bancario a 2 decimales (`es-VE`: `Bs. 1.250,50`).
- **Transparencia en interfaz:**
  - En la **App del Comensal**: Mostrar discretamente en el pie o encabezado del carrito: `Tasa oficial BCV: Bs. XX,XX` con la fecha/hora de actualización.
  - En el **Dashboard del Dueño / Caja**: Incluir un indicador en vivo en la barra superior (`BCV: Bs. XX,XX · Sincronizado`) con botón de recarga forzada (`↻`) y opción de edición manual protegida.
