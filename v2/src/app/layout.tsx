import type { Metadata, Viewport } from "next";
import { Anton, Roboto } from "next/font/google";
import "./globals.css";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton", display: "swap" });
const roboto = Roboto({ weight: ["400", "500", "700"], subsets: ["latin"], variable: "--font-roboto", display: "swap" });

export const metadata: Metadata = {
  title: "Nuevo sabor mora azul · Danos tu opinión",
  description:
    "Proyecto académico: concepto de una edición limitada sabor mora azul. Danos tu opinión en menos de 1 minuto. No es un sitio oficial de Red Bull.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#081f3b",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className={`${anton.variable} ${roboto.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
