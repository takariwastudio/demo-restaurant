# PLAN DE ARQUITECTURA Y DISEÑO — MENU4D (VENEZUELA)

> **Propuesta de valor:** *"Tu mesonero no puede estar en todas las mesas al mismo tiempo. Pero tu carta, sí."*
> SaaS gastronómico 100% web (sin descargas, **0% comisión por venta**) diseñado para la operación real de restaurantes en Venezuela: catálogo en USD inmutable con conversión automática a la tasa oficial del **BCV**, visor inmersivo (`Foto | Video | 3D + AR`), comanda directa a **Cocina (KDS)** y autopago local (**Pago Móvil, Efectivo y Punto/Biopago en mesa**).

---

## 1. Stack Técnico y Principios Anti-Cliché

- **Framework:** Next.js 14 (App Router, TypeScript estricto) + React 18.
- **UI & Primitivas:** `shadcn/ui` personalizado sobre Radix UI / Vaul (`Drawer`, `Tabs`, `Badge`, `Card`, `Table`, `Dialog`) + Tailwind CSS + `solar-icons/react`.
- **Reglas estrictas de diseño aplicadas:**
  - **Cero tema por defecto (`zinc`) y cero `Inter` / `Roboto`.**
  - **Cero adornos genéricos de IA:** prohibidos los degradados púrpura/azul, glassmorphism difuso, sombras blandas (`shadow-none` obligatorio en tarjetas/tablas) y bordes `rounded-3xl`. Todas las superficies se separan con bordes sólidos de `1px`.
  - **Cero landing SaaS de 3 cajas de precios simétricas:** la conversión comercial gira alrededor de la demostración operativa en vivo (*Sábado 21:30 · 12 mesas, 1 mesonero*) y una tabla editorial de impacto operativo sin comisiones.

---

## 2. Identidad Dual en `globals.css` (`shadcn/ui` Custom)

El ecosistema convive en dos contextos ergonómicos radicalmente distintos, gobernados mediante variables CSS semánticas:

### A. Superficie Editorial Gastronómica (`:root` / `[data-surface="editorial"]`)
Usada en la **Landing Page** y en la **App del Comensal (Mobile-First)**:
- **Fondo papel cálido (`--background`):** `#F7F5F0` (`43 30% 95.5%`)
- **Tinta principal (`--foreground`):** `#141413` (`60 3% 7.6%`)
- **Superficie tarjeta (`--card`):** `#FAF8F4` con borde sólido `1px` `#D8D3C8`
- **Acento primario terracota/fuego (`--primary`):** `#E84A27` (`11 81% 53.1%`) para CTAs de pedido (`Pedir · Mesa 5`)
- **Confirmación verde oliva (`--confirm`):** `#2E5A44` (`150 32% 26.7%`)
- **Radio base (`--radius`):** `0.25rem` (`4px`)
- **Tipografía:**
  - Títulos de platos y titulares editoriales: **`Fraunces`** (`--font-display`)
  - Interfaz y controles táctiles: **`Plus Jakarta Sans`** (`--font-sans`)
  - Precios (`$12.00` / `Bs. 480,00`), cantidades y referencias: **`JetBrains Mono`** (`--font-mono`, `tabular-nums`)

### B. Superficie Operativa Industrial (`[data-surface="ops"]` / `.theme-ops`)
Usada en **Cocina (KDS)**, **Alertas de Salón / Mesonero** y **Dashboard de Caja**:
- **Fondo industrial (`--background`):** `#0D0E10` (`220 10% 5.7%`)
- **Tarjeta de comanda/métrica (`--card`):** `#181A1F` (`223 13% 10.8%`)
- **Borde estructural `1px` (`--border`):** `#2A2D35` (`224 12% 18.6%`)
- **Semántica de estados (`Badge` de alto contraste a 2 metros):**
  - `NUEVO`: Ámbar intenso `#F59E0B`
  - `CORRIENDO`: Rojo alerta `#EF4444`
  - `LISTO ✓`: Verde esmeralda sólido `#10B981`
- **Tipografía:** Mesas (`MESA 5`), cronómetros (`03:02`), tasas y arqueos de caja (`$486.30 / Bs. ...`) estrictamente en **`JetBrains Mono`** con `tabular-nums`.

---

## 3. Motor Cambiario Anclado al BCV (`Paso 1`)

### Arquitectura en 3 capas
1. **`src/lib/bcv.ts` (Dominio monetario puro e inmutable):**
   - `basePriceUsd` es la única verdad contable de cada plato.
   - `roundBankers(value, 2)`: redondeo bancario (*round half to even*) a 2 decimales para evitar sesgos acumulados en facturación.
   - `convertUsdToVes(basePriceUsd, bcvRate)` → `roundBankers(basePriceUsd * bcvRate, 2)`.
   - `formatUsd(usd)` → `en-US` (`$12.00`, `$1,240.50`).
   - `formatVes(ves)` → `es-VE` (`Bs. 580,00`, `Bs. 49.620,00`).
   - `formatDualPrice(basePriceUsd, bcvRate)` → `{ usd, ves, priceVes }`.

2. **`src/app/api/bcv/route.ts` (Proxy Server-Side con caché de 30 min):**
   - Consulta `GET https://ve.dolarapi.com/v1/dolares/oficial` con `next: { revalidate: 1800 }` (30 minutos) para proteger de límites de peticiones.
   - Implementa `AbortController` estricto de **3.000 ms** (`3s`).
   - Soporta `?force=1` (`cache: "no-store"`) para el botón de recarga forzada (`↻`) del Dashboard de Caja.

3. **`src/hooks/use-bcv-rate.ts` (Hook React centralizado + tolerancia a fallos + bus en vivo):**
   - **Orden de resolución:**
     1. **Override manual de emergencia (`source: "manual"`):** si el encargado de Caja fijó una tasa manual de contingencia, prevalece hasta que restaure o sincronice con BCV.
     2. **Caché local vigente (`< 30 min` en `localStorage`):** hidratación instantánea sin bloqueo visual.
     3. **Sincronización con `/api/bcv`** (con timeout cliente de `3s`).
     4. **Fallback automático a `localStorage` (`source: "cache-fallback"`):** si la API falla o excede 3 segundos, conserva la última tasa válida guardada sin interrumpir las ventas.
     5. **Semilla de seguridad (`source: "seed-fallback"`):** respaldo inicial en caso de primer arranque totalmente offline.
   - **Sincronización instantánea entre paneles:** emite un evento local (`menu4d:bcv-sync` + `storage`) para que al editar o recargar la tasa en Caja (lado derecho del simulador), todos los precios en `Bs.` del Comensal (lado izquierdo) se actualicen en `0ms`.

---

## 4. Plan de Pantallas — Landing Comercial + Simulador en Vivo (`Paso 2`)

Una vez aprobado este plan, construiremos la experiencia principal en una estructura editorial sin plantillas genéricas:

### 4.1 Apertura Editorial Operativa (Hero Narrativo)
- Contexto horario real: `SÁBADO · 21:30 · CARACAS · 12 MESAS, 1 MESONERO`.
- Titular en `Fraunces`: *"Tu mesonero no puede estar en todas las mesas al mismo tiempo. Pero tu carta, sí."*
- Indicador reactivo conectado al simulador: píldora `MESAS ESPERANDO` que responde a la interacción en vivo y lleva al usuario directo a operar la **Mesa 5**.

### 4.2 Simulador Interactivo Dividido en Tiempo Real (Split-Screen 50/50 en Desktop, Tabs conmutables en Mobile)
Ambos lados comparten un **Store Reactivo en Memoria (`SimulationProvider`)** que conecta Comensal, Cocina, Salón y Caja sin latencia:

#### Lado Izquierdo — App del Comensal (`Mesa 5` · Tema Editorial `#F7F5F0`)
1. **Visor Superior Inmersivo (55% de alto, sin caja contenedora):**
   - Selector `Tabs` minimalista: **`Foto` | `Video` | `3D`**.
   - En modo `Foto`: fotografía gastronómica editorial local de alto contraste (cero dependencias externas frágiles).
   - En modo `Video`: cinemagraph en vivo a 60fps sobre `<canvas>` (sellado en plancha, vapor artesanal e iluminación cálida) sin depender de archivos externos.
   - En modo `3D`: motor volumétrico 3D interactivo en `<canvas>` 100% autónomo (rotación 360° fluida con mouse/touch, inercia, control de ángulo vertical y cotas de porción reales), **sin depender de archivos `.glb` externos** que puedan fallar al cargar.
   - Botón flotante sólido: **`Ver en mi mesa (AR)`** que abre una simulación realista e interactiva de cámara sobre la madera de la **Mesa 5** (con opción de activar cámara real del dispositivo `getUserMedia`, retícula de detección de superficie, rotación táctil 360°, escala 1:1 y sombra proyectada sobre la mesa antes de ordenar).
2. **Carta Venezolana Realista (Precios USD + conversión BCV automática):**
   - *Hamburguesa Doble Smash* — `$12.00` · `Bs. XXX,XX`
   - *Pepito Gratinado de Lomito* — `$10.50` · `Bs. XXX,XX`
   - *Tequeños de Queso Blanco (6 uds.)* — `$6.00` · `Bs. XXX,XX`
   - *Papas Rústicas con Alioli de Ajo Asado* — `$5.00` · `Bs. XXX,XX`
   - *Papelón con Limón Granizado* — `$3.50` · `Bs. XXX,XX`
3. **Acciones en Mesa:**
   - **`🔔 Llamar al mesonero`:** dispara al instante un aviso prioritario en el panel derecho (`MESA 5 · LLAMÓ AL MESONERO`) con motivo rápido opcional (*Servilletas / Punto de venta / Consulta*).
   - **Carrito en `Drawer` (`Pedir · Mesa 5`):** resumen de ítems, controles `+/-`, transparencia en pie (`Tasa oficial BCV: Bs. XX,XX · Actualizado HH:mm`) y botón terracota `#E84A27` que envía la comanda en vivo al KDS.
4. **Vista / `Drawer` `Tu cuenta` (Autopago Venezolano + Servicio 10%):**
   - Desglose acumulado de lo pedido por `Mesa 5` en `USD` y `Bs.` exactos.
   - **Interruptor opcional de `10% de servicio / propina`:** recalcula al instante (`0ms`) el subtotal, el 10% de servicio, el total en `USD` y `Bs.` (con redondeo bancario) y actualiza automáticamente el texto copiable de **Pago Móvil**, **Zelle**, **Efectivo** y **Punto de Venta**.
   - Selector de método local:
     - **Pago Móvil:** muestra Banco, RIF, Teléfono y Monto exacto en `Bs.`, con botón **"Copiar datos completos"** (y copiado individual por dato) + campo para ingresar los **últimos 6 dígitos de referencia** y reportar el pago a Caja.
     - **Zelle:** correo copiable + titular + monto exacto en `USD` + campo de referencia/titular emisor.
     - **Efectivo (`$` / `Bs.`):** indica con qué denominación paga para que el mesonero lleve vuelto exacto.
     - **Punto de Venta / Biopago en mesa:** envía alerta inmediata al mesonero con el monto exacto en `Bs.` listo para pasar tarjeta.
   - Cierre post-pago: **reseña rápida de 5 estrellas** sin salir del navegador.

#### Lado Derecho — Consola Operativa (`Cocina KDS + Salón & Caja` · Tema Industrial `#0D0E10`)
1. **Barra Superior de Control y Tasa BCV:**
   - Estado en vivo: `BCV: Bs. XX,XX · Sincronizado` (o badge ámbar `MANUAL`), botón de recarga forzada **`↻`** y panel compacto de **Edición Manual Protegida** para contingencias cambiarias.
   - Métricas instantáneas de Caja (`Turno abierto` en `$` y `Bs.`, mesas activas, `0 esperando`).
2. **Cola KDS de Cocina (Orden de llegada):**
   - Comandas previas en curso (`MESA 2`, `MESA 11`) + entrada inmediata de cada pedido enviado desde `Mesa 5`.
   - Cronómetro en vivo por comanda en `JetBrains Mono` (`00:01`, `00:02`...) y transición interactiva de estados:
     - `NUEVO` (`#F59E0B`) → clic para iniciar preparación `CORRIENDO` (`#EF4444`) → clic para despachar `LISTO ✓` (`#10B981`, notificando al comensal en el panel izquierdo).
3. **Monitor de Salón y Conciliación de Pagos:**
   - Recibe en vivo las alertas `🔔 MESA 5 · LLAMÓ AL MESONERO`, solicitudes de Punto de Venta y pagos reportados con **número de referencia** (Pago Móvil / Zelle) con botón `Verificar y cerrar cuenta ✓`.

### 4.3 Cierre Editorial de Conversión (Sin 3 Cajas SaaS)
- Tabla comparativa `1px` de operación real (*Sábado 21:30 tradicional vs. Operación Menu4D*).
- Bloque de transparencia comercial: **Suscripción plana mensual · 0% comisión por plato vendido · Sin apps ni hardware propietario**.

---

## 5. Plan Rápido de Rutas del Ecosistema Completo (Paso 3)

Todas las vistas comparten el mismo estado reactivo sincronizado entre pestañas (`BroadcastChannel` + `localStorage` en `SimulationProvider`) y el motor cambiario `useBcvRate`, usando exclusivamente la tipografía **`Jost`** (`tabular-nums` en montos y tiempos):

| Ruta | Rol en el Restaurante | Superficie | Capacidades Clave |
| :--- | :--- | :--- | :--- |
| **`/`** | Landing Comercial + Simulador Split | Editorial `#F7F5F0` + KDS `#0D0E11` | Hero narrativo, comparativa visual y demostración interactiva dividida (iPhone Mesa 5 + Consola KDS). |
| **`/mesa/[numero]`** | Web App Real del Comensal (QR en mesa, ej. `/mesa/5`) | Editorial Mobile-First a pantalla completa (sin marco falso) | Carta en vivo con `@google/model-viewer` (`/models/[dish-id].glb` + fallback fotográfico orbital 360°), WebAR en mesa, pedido directo a `/cocina`, llamado al mesonero y `Tu cuenta` (Pago Móvil, Zelle, Efectivo, Punto + propina 10%). |
| **`/cocina`** | Monitor / Tablet KDS a pantalla completa | Oscuro Industrial `#0D0E11` | Cola en tiempo real por orden de llegada desde cualquier `/mesa/[numero]`, cronómetros `tabular-nums`, filtros de estado y **alerta sonora Web Audio opcional** al entrar comanda `NUEVO`. |
| **`/admin`** | Dashboard Dueño y Caja (*"Todo tu local · En vivo"*) | Oscuro Industrial `#0D0E11` | **1. Salón:** mapa interactivo de las 12 mesas con inspector lateral. **2. Cocina:** monitor vivo de marcha. **3. Caja:** arqueo USD/Bs., control de tasa BCV y conciliación de Pago Móvil/Zelle. **4. Métricas:** gráfico interactivo de ventas por hora. |

---

## 6. Estructura de Archivos del Proyecto

```text
demo-restaurant/
├── .antigravity/
│   └── rules.md
├── PLAN.md
├── public/
│   ├── dishes/                     # Fotografías reales de estudio (#F7F5F0)
│   └── models/                     # Carpeta para modelos escaneados [dish-id].glb / .usdz
├── src/
│   ├── app/
│   │   ├── api/bcv/route.ts        # Proxy oficial DolarApi BCV (revalidate: 1800 + timeout 3s)
│   │   ├── mesa/[numero]/page.tsx  # Web App real a pantalla completa por QR de mesa
│   │   ├── cocina/page.tsx         # Pantalla KDS completa con timbre sonoro opcional
│   │   ├── admin/page.tsx          # Dashboard "Todo tu local · En vivo" (12 mesas, Caja, Métricas)
│   │   ├── globals.css             # Tokens duales + Jost tabular-nums
│   │   ├── layout.tsx              # Jost global + SimulationProvider multi-ruta
│   │   └── page.tsx                # Landing Comercial + Simulador Split-Screen
│   ├── context/
│   │   └── simulation-context.tsx  # Bus en tiempo real de 12 mesas (BroadcastChannel + localStorage)
│   ├── hooks/
│   │   └── use-bcv-rate.ts         # Motor cambiario BCV sincronizado entre rutas
│   └── components/
│       ├── ui/                     # Primitivas shadcn/ui custom
│       └── simulator/              # Visor @google/model-viewer + Orbital 360°, iPhone Demo y KDS
```
