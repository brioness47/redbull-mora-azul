"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { escena } from "@/lib/escena";
import { azar } from "@/lib/azar";
import { texturaSuave } from "./texturas";

// Listón de jugo congelado en el aire que se enrosca alrededor de la lata.
export function Salpicadura() {
  const grupo = useRef<THREE.Group>(null);
  const { geo, gotas } = useMemo(() => {
    const puntos: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i += 1) {
      const u = i / 40;
      const a = -Math.PI * 0.9 + u * Math.PI * 2.5;
      const r = 0.72 + Math.sin(u * Math.PI) * 0.22;
      puntos.push(new THREE.Vector3(Math.sin(a) * r, -1.1 + u * 2.3 + Math.sin(u * 9) * 0.06, Math.cos(a) * r));
    }
    const curva = new THREE.CatmullRomCurve3(puntos);
    const seg = 320;
    const radial = 20;
    const geo = new THREE.TubeGeometry(curva, seg, 0.075, radial, false);
    // adelgazar las puntas y dar ondulación
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const centro = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i <= seg; i += 1) {
      const u = i / seg;
      curva.getPointAt(u, centro);
      const k = Math.pow(Math.sin(Math.PI * u), 0.7) * (1 + 0.35 * Math.sin(u * 23));
      for (let j = 0; j <= radial; j += 1) {
        const idx = i * (radial + 1) + j;
        v.fromBufferAttribute(pos, idx).sub(centro);
        v.x *= k;
        v.z *= k;
        v.y *= k * 0.55; // listón aplanado
        pos.setXYZ(idx, centro.x + v.x, centro.y + v.y, centro.z + v.z);
      }
    }
    geo.computeVertexNormals();

    const r = azar(9);
    const gotas = Array.from({ length: 26 }, () => {
      const u = r() < 0.5 ? r() * 0.12 : 0.88 + r() * 0.12;
      const p = curva.getPointAt(u).clone();
      p.add(new THREE.Vector3((r() - 0.5) * 0.35, (r() - 0.5) * 0.35, (r() - 0.5) * 0.35));
      return { p, s: 0.015 + r() * 0.035 };
    });
    return { geo, gotas };
  }, []);

  useFrame((state, dt) => {
    const g = grupo.current;
    if (!g) return;
    const d = Math.min(dt, 0.05);
    const v = escena.pose.splash;
    g.visible = v > 0.02;
    const s = THREE.MathUtils.damp(g.scale.x, 0.6 + v * 0.4, 4, d);
    g.scale.setScalar(s * Math.max(0.001, v));
    g.rotation.y = state.clock.elapsedTime * 0.12;
  });

  return (
    <group ref={grupo}>
      <mesh geometry={geo}>
        <meshPhysicalMaterial
          color="#5b2a8c"
          roughness={0.06}
          transmission={0.55}
          thickness={0.4}
          ior={1.34}
          clearcoat={1}
          clearcoatRoughness={0.04}
          attenuationColor="#3b0f63"
          attenuationDistance={0.6}
          emissive="#2a0e52"
          emissiveIntensity={0.35}
        />
      </mesh>
      {gotas.map((g, i) => (
        <mesh key={i} position={g.p} scale={g.s}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshPhysicalMaterial color="#6a33a0" roughness={0.05} transmission={0.5} thickness={0.2} clearcoat={1} />
        </mesh>
      ))}
    </group>
  );
}

// Niebla fría que se arrastra en la base.
export function Niebla({ cantidad = 14 }: { cantidad?: number }) {
  const grupo = useRef<THREE.Group>(null);
  const tex = useMemo(() => texturaSuave("rgba(205,222,255,1)"), []);
  const nubes = useMemo(() => {
    const r = azar(17);
    return Array.from({ length: cantidad }, (_, i) => ({
      fase: i / cantidad,
      y: -1.35 + r() * 0.35,
      z: (r() - 0.5) * 1.6,
      vel: 0.03 + r() * 0.03,
      tam: 1.2 + r() * 1.4,
      dir: r() < 0.5 ? -1 : 1,
    }));
  }, [cantidad]);

  useFrame((state) => {
    const g = grupo.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const nivel = escena.pose.niebla;
    g.visible = nivel > 0.02;
    g.children.forEach((hijo, i) => {
      const n = nubes[i];
      const m = hijo as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
      const vida = (n.fase + t * n.vel) % 1;
      m.position.set(n.dir * (-2.2 + vida * 4.4), n.y + Math.sin(t * 0.5 + i) * 0.04, n.z);
      m.scale.set(n.tam * 1.8, n.tam * 0.55, 1);
      m.material.opacity = Math.sin(vida * Math.PI) * 0.1 * nivel;
    });
  });

  return (
    <group ref={grupo}>
      {nubes.map((_, i) => (
        <mesh key={i} renderOrder={6}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={tex} transparent depthWrite={false} opacity={0} />
        </mesh>
      ))}
    </group>
  );
}

// Sombra de contacto suave (barata: un degradado radial bajo la lata).
export function Sombra() {
  const tex = useMemo(() => texturaSuave("rgba(0,6,20,0.85)"), []);
  return (
    <mesh position={[0, -1.27, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.9, 1.9, 1]} renderOrder={1}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}
