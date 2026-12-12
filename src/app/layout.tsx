import type { Metadata } from "next";
import { Jost } from "next/font/google";
import { DemoBrandProvider } from "@/context/demo-brand-context";
import { SimulationProvider } from "@/context/simulation-context";
import "./globals.css";

const jost = Jost({
  subsets: ["latin"],
  variable: "--font-jost",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Menu4D · Carta digital por QR, Cocina KDS y Tasa BCV para Venezuela",
  description:
    "Carta digital visual por QR sin descargar aplicaciones ni pagar comisiones por venta. Pedidos directos a cocina (KDS), precios anclados en vivo al BCV y autopago con Pago Móvil y Zelle.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-VE" className={jost.variable}>
      <body className="min-h-screen bg-background text-foreground font-sans antialiased">
        <DemoBrandProvider>
          <SimulationProvider>{children}</SimulationProvider>
        </DemoBrandProvider>
      </body>
    </html>
  );
}
