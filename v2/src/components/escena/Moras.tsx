"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { escena } from "@/lib/escena";
import { azar } from "@/lib/azar";

// Zarzamora: racimo de drupas fusionadas en una sola geometría.
function geometriaZarzamora() {
  const partes: THREE.BufferGeometry[] = [];
  const n = 54;
  const dorado = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i += 1) {
    const y = 1 - (i / (n - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const a = i * dorado;
    const g = new THREE.SphereGeometry(0.34, 10, 8);
    g.translate(Math.cos(a) * rad, y * 1.25, Math.sin(a) * rad);
    partes.push(g);
  }
  const m = mergeGeometries(partes)!;
  partes.forEach((p) => p.dispose());
  return m;
}

type Fruta = {
  tipo: "azul" | "zarza";
  radio: number;
  angulo: number;
  vel: number;
  y: number;
  z: number;
  escala: number;
  giro: THREE.Euler;
  fase: number;
};

export default function Moras({ cantidad = 16 }: { cantidad?: number }) {
  const grupo = useRef<THREE.Group>(null);
  const azules = useRef<THREE.InstancedMesh>(null);
  const coronas = useRef<THREE.InstancedMesh>(null);
  const zarzas = useRef<THREE.InstancedMesh>(null);
  const chispas = useRef<THREE.Group>(null);

  const geoZarza = useMemo(() => geometriaZarzamora(), []);
  const frutas = useMemo<Fruta[]>(() => {
    const r = azar(5);
    return Array.from({ length: cantidad }, (_, i) => ({
      tipo: i % 3 === 2 ? "zarza" : "azul",
      radio: 1.15 + r() * 0.95,
      angulo: (i / cantidad) * Math.PI * 2 + r() * 0.4,
      vel: 0.18 + r() * 0.16,
      y: -1.2 + r() * 2.6,
      z: (r() - 0.5) * 0.6,
      escala: 0.1 + r() * 0.07,
      giro: new THREE.Euler(r() * 6, r() * 6, r() * 6),
      fase: r() * 6,
    }));
  }, [cantidad]);
  const nAzul = frutas.filter((f) => f.tipo === "azul").length;
  const nZarza = frutas.length - nAzul;

  const m = useMemo(() => new THREE.Matrix4(), []);
  const mc = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const s = useMemo(() => new THREE.Vector3(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const off = useMemo(() => new THREE.Matrix4().makeTranslation(0, 0.98, 0), []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const d = Math.min(dt, 0.05);
    const estallido = escena.pose.moras;
    let ia = 0;
    let iz = 0;
    for (const f of frutas) {
      const a = f.angulo + t * f.vel * (1 + estallido * 2);
      const rad = f.radio * (1 + estallido * 1.8);
      v.set(Math.sin(a) * rad, f.y * (1 + estallido * 0.6) + Math.sin(t * 0.9 + f.fase) * 0.08, Math.cos(a) * rad * 0.75 + f.z);
      e.set(f.giro.x + t * 0.3, f.giro.y + t * 0.4, f.giro.z);
      q.setFromEuler(e);
      const k = f.escala * (1 - estallido * 0.85);
      if (f.tipo === "azul") {
        s.set(k, k * 0.86, k);
        m.compose(v, q, s);
        azules.current?.setMatrixAt(ia, m);
        // corona: encima de la mora, en su sistema local
        mc.copy(m).multiply(off);
        coronas.current?.setMatrixAt(ia, mc);
        ia += 1;
      } else {
        s.set(k * 0.8, k * 0.8, k * 0.8);
        m.compose(v, q, s);
        zarzas.current?.setMatrixAt(iz, m);
        iz += 1;
      }
    }
    if (azules.current) azules.current.instanceMatrix.needsUpdate = true;
    if (coronas.current) coronas.current.instanceMatrix.needsUpdate = true;
    if (zarzas.current) zarzas.current.instanceMatrix.needsUpdate = true;

    if (grupo.current) {
      grupo.current.rotation.y = THREE.MathUtils.damp(grupo.current.rotation.y, escena.puntero.x * 0.3, 2.5, d);
      grupo.current.rotation.x = THREE.MathUtils.damp(grupo.current.rotation.x, -escena.puntero.y * 0.15, 2.5, d);
    }
    if (chispas.current) {
      const sc = 0.3 + estallido * 1.2;
      chispas.current.scale.setScalar(sc);
      chispas.current.visible = estallido > 0.05;
    }
  });

  return (
    <group ref={grupo}>
      <instancedMesh ref={azules} args={[undefined, undefined, nAzul]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshPhysicalMaterial color="#2a3b86" roughness={0.55} sheen={1} sheenColor="#9fb2e6" sheenRoughness={0.75} clearcoat={0.2} />
      </instancedMesh>
      <instancedMesh ref={coronas} args={[undefined, undefined, nAzul]}>
        <cylinderGeometry args={[0.24, 0.14, 0.08, 5]} />
        <meshStandardMaterial color="#0e1338" roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={zarzas} args={[geoZarza, undefined, nZarza]}>
        <meshPhysicalMaterial color="#1d0b2b" roughness={0.22} clearcoat={1} clearcoatRoughness={0.08} sheen={0.4} sheenColor="#6b2a9a" />
      </instancedMesh>
      <group ref={chispas}>
        <Sparkles count={140} scale={[5, 4, 3]} size={5} speed={0.6} opacity={0.9} color="#8fa9ff" noise={1.2} />
        <Sparkles count={80} scale={[4, 3.5, 2.5]} size={7} speed={0.4} opacity={0.8} color="#b48cff" noise={1} />
      </group>
    </group>
  );
}
