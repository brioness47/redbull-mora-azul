"use client";

import { useRef } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { gsap, SplitText, useGSAP, irA, reducido } from "@/lib/gsap";
import { useEscenaLista, useModo3D } from "../Base";
import { Magnetico, MorasSVG } from "../Interaccion";

export const POSTER = "/img/poster-lata.webp";

export default function Inicio() {
  const raiz = useRef<HTMLElement>(null);
  const modo3D = useModo3D();
  const lista = useEscenaLista();
  const verPoster = !modo3D || !lista;

  useGSAP(
    () => {
      const lineas = gsap.utils.toArray<HTMLElement>(".linea-titulo");
      const splits = lineas.map((l) =>
        SplitText.create(l, { type: "words,chars", wordsClass: "inline-block whitespace-nowrap", charsClass: "inline-block will-change-transform" }),
      );
      const chars = splits.flatMap((s) => s.chars);
      const resto = gsap.utils.toArray<HTMLElement>(".aparece");
      if (reducido()) return;
      gsap.from(chars, { yPercent: 110, rotate: 6, duration: 1.2, ease: "expo.out", stagger: 0.035, delay: 0.15 });
      gsap.from(resto, { opacity: 0, y: 26, duration: 1, ease: "expo.out", stagger: 0.08, delay: 0.5 });
      gsap.from(".panel-diagonal", { clipPath: "polygon(100% 0, 100% 0, 100% 100%, 100% 100%)", duration: 1.4, ease: "expo.inOut" });
      gsap.to(".titulo-hero", {
        yPercent: -18,
        opacity: 0.2,
        ease: "none",
        scrollTrigger: { trigger: raiz.current, start: "top top", end: "bottom top", scrub: true },
      });
    },
    { scope: raiz },
  );

  return (
    <section id="inicio" ref={raiz} className="relative min-h-svh overflow-hidden" aria-labelledby="titulo-hero">
      {/* panel diagonal azul eléctrico */}
      <div
        className="panel-diagonal cepillado pointer-events-none absolute inset-0 [clip-path:polygon(0_46%,100%_30%,100%_88%,0_100%)] md:[clip-path:polygon(60%_0,100%_0,100%_100%,36%_100%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-plata/70 to-transparent [clip-path:polygon(0_45.6%,100%_29.6%,100%_30.2%,0_46.2%)] md:[clip-path:polygon(59.6%_0,60.1%_0,36.1%_100%,35.6%_100%)]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -left-40 top-1/3 h-[480px] w-[480px] rounded-full bg-mora/40 blur-[120px]" aria-hidden="true" />

      <div className="relative z-20 flex min-h-svh flex-col px-5 pb-10 pt-32 md:justify-center md:px-10 md:pt-28">
        <p className="aparece inline-flex w-fit -skew-x-12 items-center bg-mora px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.25em]">
          <span className="skew-x-12">Edición limitada · Primavera</span>
        </p>

        <h1 id="titulo-hero" className="titulo-hero mt-5 font-display uppercase leading-[0.86]">
          <span className="linea-titulo contorno block overflow-hidden text-[clamp(3.2rem,12vw,7.5rem)] text-plata">Nuevo</span>
          <span className="linea-titulo block overflow-hidden text-[clamp(4rem,17vw,12rem)]">Sabor</span>
          <span className="linea-titulo block overflow-hidden text-[clamp(4rem,17vw,12rem)] text-lila">
            Mora azul
          </span>
        </h1>

        {/* póster (móvil, gama baja, sin movimiento o mientras carga el 3D) */}
        <AnimatePresence>
          {verPoster && (
            <motion.div
              className="pointer-events-none relative mx-auto -mt-2 h-[48svh] w-full max-w-[340px] md:absolute md:left-[60%] md:top-1/2 md:mt-0 md:h-[66vh] md:w-[30vw] md:max-w-none md:-translate-x-1/2 md:-translate-y-1/2"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.6 } }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="absolute inset-x-10 bottom-4 h-10 rounded-[50%] bg-noche/80 blur-xl" />
              <Image
                src={POSTER}
                alt="Lata conceptual de Red Bull sabor mora azul"
                fill
                priority
                sizes="(min-width: 768px) 30vw, 340px"
                className="object-contain drop-shadow-[0_30px_40px_rgba(4,16,31,0.6)] motion-safe:animate-[flotar_6s_ease-in-out_infinite]"
              />
              <MorasSVG className="absolute -bottom-2 -left-2 w-28 md:w-40" />
              <MorasSVG className="absolute right-0 top-[18%] w-16 rotate-45 opacity-90 md:w-24" />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-6 max-w-md md:mt-8">
          <p className="aparece text-lg text-blanco/90 md:text-xl">
            Red Bull que te impulsa. Ahora con sabor mora azul.
          </p>
          <div className="aparece mt-6 flex flex-wrap items-center gap-4">
            <Magnetico>
              <button
                type="button"
                onClick={() => irA("#opina")}
                className="min-h-12 rounded-full bg-blanco px-8 text-sm font-bold uppercase tracking-[0.15em] text-marino shadow-[0_10px_40px_rgba(45,99,200,0.45)] transition-[transform,background-color] hover:bg-lila active:scale-95"
              >
                Dar mi opinión
              </button>
            </Magnetico>
            <p className="text-sm text-niebla">Toma menos de 1 minuto</p>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => irA("#detalle")}
        className="absolute bottom-6 right-6 z-20 hidden min-h-11 items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-niebla md:flex"
      >
        Desliza
        <span className="relative block h-10 w-px overflow-hidden bg-blanco/20">
          <span className="absolute inset-x-0 top-0 h-1/2 bg-lila motion-safe:animate-[bajar_1.8s_ease-in-out_infinite]" />
        </span>
      </button>
    </section>
  );
}
