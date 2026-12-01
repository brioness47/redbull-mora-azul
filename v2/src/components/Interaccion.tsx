"use client";

import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

// El hijo se acerca al cursor (solo con mouse).
export function Magnetico({ children, fuerza = 0.3, className = "" }: { children: ReactNode; fuerza?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 });
  const y = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 });
  return (
    <motion.div
      ref={ref}
      className={`inline-block ${className}`}
      style={{ x, y }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = ref.current!.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * fuerza);
        y.set((e.clientY - (r.top + r.height / 2)) * fuerza);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

// Tarjeta que se inclina siguiendo el cursor.
export function Inclinable({ children, className = "" }: { children: ReactNode; className?: string }) {
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const rx = useSpring(useTransform(y, [0, 1], [6, -6]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(x, [0, 1], [-7, 7]), { stiffness: 200, damping: 20 });
  const luz = useTransform([x, y], ([a, b]: number[]) => `radial-gradient(circle at ${a * 100}% ${b * 100}%, rgba(143,180,255,0.18), transparent 55%)`);
  return (
    <motion.div
      className={`relative [transform-style:preserve-3d] ${className}`}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left) / r.width);
        y.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        x.set(0.5);
        y.set(0.5);
      }}
    >
      <motion.div className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ background: luz }} />
      {children}
    </motion.div>
  );
}

// Moras azules ilustradas (para las versiones sin 3D).
export function MorasSVG({ className = "" }: { className?: string }) {
  const moras = [
    [40, 70, 30],
    [92, 58, 34],
    [70, 104, 28],
    [128, 96, 24],
    [18, 112, 20],
  ];
  return (
    <svg viewBox="0 0 160 140" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="mz" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#7c93df" />
          <stop offset=".4" stopColor="#2c3f92" />
          <stop offset="1" stopColor="#10173f" />
        </radialGradient>
      </defs>
      {moras.map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill="url(#mz)" />
          <circle cx={x} cy={y} r={r} fill="#c3ccee" opacity=".12" />
          <path
            transform={`translate(${x + r * 0.15} ${y - r * 0.5}) scale(${r / 30})`}
            d="M0-9 3-3 9-3 4.5 1.5 6.5 8 0 4.5-6.5 8-4.5 1.5-9-3-3-3Z"
            fill="#0c1236"
          />
        </g>
      ))}
    </svg>
  );
}
