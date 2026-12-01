"use client";

import { irA } from "@/lib/gsap";
import { BarraProgreso } from "../Base";
import { Magnetico } from "../Interaccion";

export const AVISO =
  "Proyecto académico. Concepto de producto en fase de prueba: no es un sitio ni un lanzamiento oficial de Red Bull.";

export default function Encabezado() {
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="relative bg-noche px-4 py-1.5 text-center text-[11px] leading-snug text-plata md:text-xs" role="note">
        {AVISO}
        <BarraProgreso />
      </div>
      <nav
        className="flex items-center justify-between bg-marino/70 px-4 py-2 backdrop-blur-md md:px-10 md:py-3"
        aria-label="Principal"
      >
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            irA("#inicio");
          }}
          className="flex min-h-11 items-center gap-2 font-display text-lg uppercase tracking-wide md:text-xl"
        >
          <span className="inline-block h-4 w-4 -skew-x-12 bg-gradient-to-br from-electrico to-mora" aria-hidden="true" />
          Mora azul
          <span className="hidden font-sans text-[11px] font-medium tracking-[0.2em] text-niebla sm:inline">· Concepto</span>
        </a>
        <Magnetico>
          <button
            type="button"
            onClick={() => irA("#opina")}
            className="min-h-11 rounded-full bg-blanco px-5 text-xs font-bold uppercase tracking-[0.15em] text-marino transition-[transform,background-color] hover:bg-lila active:scale-95"
          >
            Dar mi opinión
          </button>
        </Magnetico>
      </nav>
    </header>
  );
}
