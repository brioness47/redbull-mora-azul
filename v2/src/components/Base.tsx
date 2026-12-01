"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Lenis from "lenis";
import { motion, useMotionValue, useScroll, useSpring } from "framer-motion";
import { ScrollTrigger, gsap } from "@/lib/gsap";
import { escena, SECCIONES } from "@/lib/escena";
import { iniciarSesion } from "@/lib/api";

const Escena = dynamic(() => import("./escena/Escena"), { ssr: false });

// ¿Se puede (y conviene) mostrar la escena 3D? Escritorio ≥768 px, sin
// "reducir movimiento", con WebGL2 y un equipo que no sea de gama baja.
// El equipo y WebGL no cambian durante la visita: se revisan una sola vez
// (crear contextos WebGL en cada render agota el límite del navegador).
let equipoApto: boolean | null = null;
function equipoCapaz() {
  if (equipoApto !== null) return equipoApto;
  const nav = navigator as Navigator & { deviceMemory?: number };
  if ((nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4) return (equipoApto = false);
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2");
    equipoApto = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    equipoApto = false;
  }
  return equipoApto;
}

function capaz3D() {
  if (innerWidth < 768) return false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return equipoCapaz();
}

function suscribir(avisar: () => void) {
  const a = matchMedia("(min-width: 768px)");
  const b = matchMedia("(prefers-reduced-motion: reduce)");
  a.addEventListener("change", avisar);
  b.addEventListener("change", avisar);
  return () => {
    a.removeEventListener("change", avisar);
    b.removeEventListener("change", avisar);
  };
}

export function useModo3D() {
  return useSyncExternalStore(suscribir, capaz3D, () => false);
}

export function useEscenaLista() {
  const [lista, setLista] = useState(false);
  useEffect(() => {
    const ok = () => setLista(true);
    if (escena.listo) queueMicrotask(ok);
    addEventListener("rbma:escena-lista", ok);
    return () => removeEventListener("rbma:escena-lista", ok);
  }, []);
  return lista;
}

export function EscenaCliente() {
  const modo3D = useModo3D();
  if (!modo3D) return null;
  return <Escena efectos />;
}

// Scroll suave conectado al reloj de GSAP + registro de la visita.
export function Arranque() {
  useEffect(() => {
    iniciarSesion();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tic = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tic);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tic);
      lenis.destroy();
      delete (window as unknown as { __lenis?: Lenis }).__lenis;
    };
  }, []);
  return null;
}

// Mezcla de poses de la lata según la sección. Va al final de la página para
// que los pines de cada sección existan antes de calcular posiciones.
export function Coreografia() {
  useEffect(() => {
    const ts = SECCIONES.slice(1).map((id, i) =>
      ScrollTrigger.create({
        trigger: `#${id}`,
        start: "top bottom",
        end: "top 30%",
        onUpdate: (s) => {
          escena.mezcla[i] = s.progress;
        },
        onRefresh: (s) => {
          escena.mezcla[i] = s.progress;
        },
      }),
    );
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    const refrescar = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refrescar);
    addEventListener("load", refrescar);
    return () => {
      ts.forEach((t) => t.kill());
      removeEventListener("load", refrescar);
    };
  }, []);
  return null;
}

export function BarraProgreso() {
  const { scrollYProgress } = useScroll();
  const x = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-gradient-to-r from-electrico via-lila to-mora"
      style={{ scaleX: x }}
      aria-hidden="true"
    />
  );
}

export function BrilloCursor() {
  const mx = useMotionValue(-999);
  const my = useMotionValue(-999);
  const x = useSpring(mx, { stiffness: 120, damping: 22, mass: 0.6 });
  const y = useSpring(my, { stiffness: 120, damping: 22, mass: 0.6 });
  const fino = useSyncExternalStore(
    (a) => {
      const m = matchMedia("(pointer: fine)");
      m.addEventListener("change", a);
      return () => m.removeEventListener("change", a);
    },
    () => matchMedia("(pointer: fine)").matches,
    () => false,
  );
  useEffect(() => {
    if (!fino) return;
    const mover = (e: PointerEvent) => {
      mx.set(e.clientX - 280);
      my.set(e.clientY - 280);
    };
    addEventListener("pointermove", mover, { passive: true });
    return () => removeEventListener("pointermove", mover);
  }, [fino, mx, my]);
  if (!fino) return null;
  return (
    <motion.div
      className="brillo-cursor pointer-events-none fixed left-0 top-0 z-[5] h-[560px] w-[560px] rounded-full mix-blend-screen"
      style={{ x, y }}
      aria-hidden="true"
    />
  );
}
