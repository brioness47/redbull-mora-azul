"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, SplitText, useGSAP, reducido } from "@/lib/gsap";
import { escena } from "@/lib/escena";
import { Inclinable, MorasSVG } from "../Interaccion";
import { POSTER } from "./Inicio";

function Etiqueta({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.3em] text-lila">
      <span className="inline-block -skew-x-12 bg-mora px-2 py-0.5 text-blanco">{n}</span>
      {children}
    </p>
  );
}

// Revelar titulares letra por letra al entrar en pantalla.
function useTitulares(scope: React.RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      if (reducido()) return;
      gsap.utils.toArray<HTMLElement>(".titular").forEach((t) => {
        const s = SplitText.create(t, { type: "words,chars", wordsClass: "inline-block whitespace-nowrap", charsClass: "inline-block" });
        gsap.from(s.chars, {
          yPercent: 100,
          opacity: 0,
          duration: 0.9,
          ease: "expo.out",
          stagger: 0.025,
          scrollTrigger: { trigger: t, start: "top 82%" },
        });
      });
    },
    { scope },
  );
}

// 1 · La lata gira y crece; los detalles de la etiqueta entran en foco.
export function Detalle() {
  const raiz = useRef<HTMLElement>(null);
  useTitulares(raiz);
  useGSAP(
    () => {
      const notas = gsap.utils.toArray<HTMLElement>(".nota-detalle");
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.set(notas, { opacity: 0, filter: "blur(10px)", scale: 0.92 });
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: raiz.current,
            start: "top top",
            end: "+=170%",
            pin: true,
            scrub: 0.8,
            onUpdate: (s) => {
              escena.giro = s.progress * Math.PI * 2;
            },
          },
        });
        notas.forEach((n, i) => {
          tl.to(n, { opacity: 1, filter: "blur(0px)", scale: 1, duration: 0.5 }, i * 0.6);
          tl.from(n.querySelector(".trazo"), { scaleX: 0, duration: 0.4 }, i * 0.6 + 0.1);
        });
        tl.to({}, { duration: 0.6 });
        return () => {
          escena.giro = 0;
        };
      });
    },
    { scope: raiz },
  );

  const NOTAS = [
    { titulo: "Lata slim 250 ml", texto: "La silueta de siempre, fría y lista para llevar.", lado: "izq", y: "top-[24%]" },
    { titulo: "Azul eléctrico y plata", texto: "Los colores de la marca con un acento morado de mora.", lado: "der", y: "top-[30%]" },
    { titulo: "Sabor mora azul", texto: "Arándano: dulce, un toque ácido y muy refrescante.", lado: "izq", y: "top-[58%]" },
    { titulo: "Edición limitada", texto: "Solo por temporada. Cuando se acaba, se acaba.", lado: "der", y: "top-[64%]" },
  ];

  return (
    <section id="detalle" ref={raiz} className="relative overflow-hidden bg-gradient-to-b from-marino to-noche md:h-svh">
      <div className="relative z-20 px-5 py-24 md:h-full md:px-10 md:py-0">
        <div className="md:absolute md:left-1/2 md:top-28 md:-translate-x-1/2 md:text-center">
          <Etiqueta n="01">Mírala de cerca</Etiqueta>
          <h2 className="titular mt-3 font-display text-6xl uppercase leading-none md:text-8xl">El detalle</h2>
        </div>

        {/* móvil: póster + lista */}
        <div className="relative mx-auto mt-8 h-72 w-48 md:hidden">
          <Image src={POSTER} alt="" fill sizes="192px" className="object-contain" />
        </div>

        <ul className="mt-8 grid gap-4 md:mt-0">
          {NOTAS.map((n) => (
            <li
              key={n.titulo}
              className={`nota-detalle md:absolute md:w-[26vw] ${n.y} ${n.lado === "izq" ? "md:left-10 md:text-right" : "md:right-10"}`}
            >
              <Inclinable className="rounded-2xl border border-blanco/10 bg-marino/60 p-5 backdrop-blur-md">
                <div className={`flex items-center gap-3 ${n.lado === "izq" ? "md:flex-row-reverse" : ""}`}>
                  <span className="h-2 w-2 shrink-0 rounded-full bg-lila shadow-[0_0_12px_#b9a6ee]" />
                  <span className={`trazo hidden h-px flex-1 bg-gradient-to-r from-lila to-transparent md:block ${n.lado === "izq" ? "origin-right rotate-180" : "origin-left"}`} />
                </div>
                <h3 className="mt-3 font-display text-3xl uppercase">{n.titulo}</h3>
                <p className="mt-1 text-sm text-niebla">{n.texto}</p>
              </Inclinable>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// 2 · El sabor: las moras estallan contra una textura macro de piel de fruta.
export function Sabor() {
  const raiz = useRef<HTMLElement>(null);
  useTitulares(raiz);
  useGSAP(
    () => {
      if (reducido()) return;
      gsap.fromTo(
        ".fondo-piel",
        { scale: 1.25 },
        { scale: 1, ease: "none", scrollTrigger: { trigger: raiz.current, start: "top bottom", end: "bottom top", scrub: true } },
      );
      gsap.from(".nota-sabor", {
        y: 40,
        opacity: 0,
        stagger: 0.12,
        duration: 1,
        ease: "expo.out",
        scrollTrigger: { trigger: ".notas-sabor", start: "top 80%" },
      });
    },
    { scope: raiz },
  );

  return (
    <section id="sabor" ref={raiz} className="relative min-h-svh overflow-hidden">
      <div className="fondo-piel piel-mora absolute inset-0" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-r from-noche/30 via-noche/40 to-noche/85" aria-hidden="true" />
      <div className="relative z-20 flex min-h-svh flex-col justify-center px-5 py-24 md:ml-[48%] md:px-10">
        <Etiqueta n="02">El sabor</Etiqueta>
        <h2 className="titular mt-3 font-display text-[clamp(4rem,13vw,10rem)] uppercase leading-[0.86]">Muerde la mora</h2>
        <p className="mt-6 max-w-lg text-lg text-blanco/90">
          Dulce primero, luego un toque ácido que despierta. Como una mora azul recién sacada del refri, pero con la
          energía que ya conoces.
        </p>
        <ul className="notas-sabor mt-8 flex flex-wrap gap-3">
          {["Dulce", "Un toque ácido", "Muy frío", "Afrutado"].map((n) => (
            <li key={n} className="nota-sabor rounded-full border border-lila/40 bg-mora/30 px-4 py-2 text-sm font-medium backdrop-blur">
              {n}
            </li>
          ))}
        </ul>
        <MorasSVG className="mt-10 w-40 md:hidden" />
      </div>
    </section>
  );
}

// 3 · La energía: la lata se separa en capas luminosas.
export function Energia() {
  const raiz = useRef<HTMLElement>(null);
  useTitulares(raiz);
  useGSAP(
    () => {
      const capas = gsap.utils.toArray<HTMLElement>(".capa");
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.set(capas, { opacity: 0, x: (i) => (i % 2 ? 40 : -40) });
        const tl = gsap.timeline({
          scrollTrigger: { trigger: raiz.current, start: "top top", end: "+=150%", pin: true, scrub: 0.8 },
        });
        capas.forEach((c, i) => tl.to(c, { opacity: 1, x: 0, duration: 0.5 }, 0.3 + i * 0.45));
        tl.to({}, { duration: 0.5 });
      });
    },
    { scope: raiz },
  );

  const CAPAS = [
    { n: "A", titulo: "La tapa", texto: "Aluminio cepillado, frío al tacto.", pos: "md:left-10 md:top-[26%]" },
    { n: "B", titulo: "La lata", texto: "Slim de 250 ml, azul y plata.", pos: "md:right-10 md:top-[34%]" },
    { n: "C", titulo: "El sabor", texto: "Mora azul, de principio a fin.", pos: "md:left-10 md:top-[58%]" },
    { n: "D", titulo: "La energía", texto: "Red Bull que te impulsa.", pos: "md:right-10 md:top-[66%]" },
  ];

  return (
    <section id="energia" ref={raiz} className="relative overflow-hidden bg-noche md:h-svh">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(106,75,216,0.35),transparent_45%)]"
        aria-hidden="true"
      />
      <div className="relative z-20 px-5 py-24 md:h-full md:px-10 md:py-0">
        <div className="md:absolute md:left-1/2 md:top-28 md:-translate-x-1/2 md:text-center">
          <Etiqueta n="03">Por dentro</Etiqueta>
          <h2 className="titular mt-3 font-display text-6xl uppercase leading-none md:text-8xl">La energía</h2>
        </div>
        {/* móvil: capas como pila */}
        <div className="mx-auto mt-10 flex w-40 flex-col items-center gap-2 md:hidden" aria-hidden="true">
          <div className="h-5 w-28 rounded-t-xl bg-gradient-to-b from-plata to-niebla" />
          <div className="h-36 w-32 rounded-md bg-gradient-to-b from-electrico to-profundo shadow-[0_0_40px_rgba(106,75,216,0.6)]" />
          <div className="h-4 w-28 rounded-b-xl bg-gradient-to-t from-plata to-niebla" />
        </div>
        <ul className="mt-10 grid gap-4 md:mt-0">
          {CAPAS.map((c) => (
            <li key={c.n} className={`capa rounded-2xl border border-lila/20 bg-marino/50 p-5 backdrop-blur-md md:absolute md:w-[24vw] ${c.pos}`}>
              <span className="font-display text-sm text-lila">CAPA {c.n}</span>
              <h3 className="font-display text-3xl uppercase">{c.titulo}</h3>
              <p className="text-sm text-niebla">{c.texto}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// 4 · Edición limitada de primavera.
export function Primavera() {
  const raiz = useRef<HTMLElement>(null);
  useTitulares(raiz);
  useGSAP(
    () => {
      if (reducido()) return;
      gsap.utils.toArray<HTMLElement>(".flor").forEach((f, i) => {
        gsap.to(f, {
          y: -120 - i * 30,
          rotate: 90 + i * 40,
          ease: "none",
          scrollTrigger: { trigger: raiz.current, start: "top bottom", end: "bottom top", scrub: true },
        });
      });
      gsap.from(".mes", {
        scaleY: 0,
        transformOrigin: "bottom",
        stagger: 0.06,
        duration: 0.9,
        ease: "expo.out",
        scrollTrigger: { trigger: ".meses", start: "top 85%" },
      });
    },
    { scope: raiz },
  );

  const MESES = [
    ["E", 0.45], ["F", 0.7], ["M", 0.85], ["A", 1], ["M", 0.9], ["J", 0.6],
    ["J", 0.3], ["A", 0.25], ["S", 0.25], ["O", 0.35], ["N", 0.4], ["D", 0.45],
  ] as const;

  return (
    <section id="primavera" ref={raiz} className="escarcha relative min-h-svh overflow-hidden bg-gradient-to-br from-profundo via-marino to-noche">
      {[...Array(6)].map((_, i) => (
        <svg
          key={i}
          viewBox="0 0 40 40"
          className="flor pointer-events-none absolute w-10 opacity-70 md:w-14"
          style={{ left: `${8 + i * 14}%`, top: `${20 + ((i * 37) % 60)}%` }}
          aria-hidden="true"
        >
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="20" cy="10" rx="6" ry="10" fill={i % 2 ? "#e6dcff" : "#cfe0ff"} transform={`rotate(${a} 20 20)`} opacity=".85" />
          ))}
          <circle cx="20" cy="20" r="4" fill="#b9a6ee" />
        </svg>
      ))}
      <div className="relative z-20 flex min-h-svh flex-col justify-center px-5 py-24 md:w-[56%] md:px-10">
        <Etiqueta n="04">Temporada</Etiqueta>
        <h2 className="titular mt-3 font-display text-[clamp(3.2rem,8vw,7rem)] uppercase leading-[0.88]">
          Edición limitada de primavera
        </h2>
        <p className="mt-6 max-w-lg text-lg text-blanco/90">
          La mora azul vive su mejor momento en primavera, y esta edición también. Llega con el calor y se va cuando
          se acaba.
        </p>
        <div className="mt-10 max-w-lg">
          <div className="meses flex h-28 items-end gap-1.5" role="img" aria-label="Temporada de mora azul en México: fuerte de octubre a junio, con pico en abril">
            {MESES.map(([m, v], i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className={`mes w-full rounded-t ${i >= 1 && i <= 4 ? "bg-gradient-to-t from-electrico to-lila" : "bg-blanco/15"}`}
                  style={{ height: `${v * 88}px` }}
                />
                <span className="text-[10px] text-niebla">{m}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-niebla">
            Mora azul en México: temporada fuerte de octubre a junio, con pico en abril; el auge se concentra de febrero a
            mayo (en morado). Fuente: IFPA (2023). Gráfica ilustrativa, no son volúmenes reales.
          </p>
        </div>
      </div>
    </section>
  );
}

// 5 · Cerca de tu campus: mapa-diagrama que se dibuja con el scroll.
export function Campus() {
  const raiz = useRef<HTMLElement>(null);
  useTitulares(raiz);
  useGSAP(
    () => {
      const trazos = gsap.utils.toArray<SVGPathElement>(".calle");
      trazos.forEach((p) => {
        const l = p.getTotalLength();
        gsap.set(p, { strokeDasharray: l, strokeDashoffset: reducido() ? 0 : l });
      });
      if (reducido()) return;
      const tl = gsap.timeline({
        scrollTrigger: { trigger: ".mapa", start: "top 75%", end: "bottom 60%", scrub: 0.6 },
      });
      tl.to(trazos, { strokeDashoffset: 0, stagger: 0.08, duration: 1, ease: "none" })
        .from(".punto", { scale: 0, transformOrigin: "center", stagger: 0.12, duration: 0.4, ease: "back.out(3)" }, "-=0.4")
        .from(".rotulo", { opacity: 0, y: 6, stagger: 0.12, duration: 0.4 }, "<");
    },
    { scope: raiz },
  );

  const LUGARES = [
    { x: 120, y: 90, t: "Tienda de conveniencia" },
    { x: 470, y: 70, t: "Cafetería" },
    { x: 520, y: 300, t: "Gimnasio" },
    { x: 90, y: 330, t: "Supermercado" },
    { x: 300, y: 380, t: "Máquinas" },
  ];

  return (
    <section id="campus" ref={raiz} className="relative min-h-svh bg-marino px-5 py-24 md:px-10 md:py-32">
      <div className="relative z-20 grid items-center gap-10 md:grid-cols-[1fr_1.2fr]">
        <div>
          <Etiqueta n="05">Dónde encontrarla</Etiqueta>
          <h2 className="titular mt-3 font-display text-[clamp(3.5rem,10vw,8rem)] uppercase leading-[0.86]">Cerca de tu campus</h2>
          <p className="mt-6 max-w-md text-lg text-blanco/90">
            Cerca del campus, fuera de él: en los lugares donde ya compras tu bebida, sin buscarla.
          </p>
        </div>
        <svg viewBox="0 0 600 440" className="mapa w-full" role="img" aria-label="Diagrama: el campus al centro y tiendas, cafetería, gimnasio, supermercado y máquinas alrededor">
          <defs>
            <pattern id="cuadricula" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M30 0H0V30" fill="none" stroke="rgba(244,245,248,0.05)" />
            </pattern>
          </defs>
          <rect width="600" height="440" rx="24" fill="url(#cuadricula)" stroke="rgba(244,245,248,0.1)" />
          {[
            "M0 150 H600", "M0 290 H600", "M200 0 V440", "M400 0 V440",
            "M20 420 L580 20", "M120 90 L240 170", "M470 70 L380 170", "M520 300 L380 260", "M90 330 L240 260", "M300 380 V270",
          ].map((d, i) => (
            <path key={i} d={d} className="calle" fill="none" stroke={i < 5 ? "rgba(201,207,219,0.35)" : "#b9a6ee"} strokeWidth={i < 5 ? 10 : 2.5} strokeLinecap="round" />
          ))}
          <g className="punto">
            <rect x="240" y="170" width="140" height="100" rx="14" fill="#2d63c8" />
            <text x="310" y="226" textAnchor="middle" fill="#f4f5f8" fontFamily="var(--font-anton)" fontSize="26">CAMPUS</text>
          </g>
          {LUGARES.map((l) => (
            <g key={l.t}>
              <circle className="punto" cx={l.x} cy={l.y} r="13" fill="#4b2c7b" stroke="#f4f5f8" strokeWidth="3" />
              <text className="rotulo" x={l.x} y={l.y - 22} textAnchor="middle" fill="#f4f5f8" fontSize="15" fontWeight="500">
                {l.t}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <p className="relative z-20 mt-4 text-xs text-niebla md:text-right">Diagrama ilustrativo, no es un mapa real.</p>
    </section>
  );
}
