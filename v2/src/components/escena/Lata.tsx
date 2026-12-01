"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { escena } from "@/lib/escena";
import { fuentesListas, texturaGotas, texturasEtiqueta } from "./texturas";

// Lata slim de 250 ml: radio 0.5, cuerpo de 2.0, cuello y fondo torneados.
const R = 0.5;
const MITAD = 1.0;

function perfilSuperior() {
  const p = new THREE.Path();
  p.moveTo(R, MITAD);
  p.quadraticCurveTo(R, MITAD + 0.12, R - 0.06, MITAD + 0.18);
  p.lineTo(0.445, MITAD + 0.22);
  p.quadraticCurveTo(0.462, MITAD + 0.245, 0.452, MITAD + 0.262);
  p.quadraticCurveTo(0.44, MITAD + 0.272, 0.425, MITAD + 0.255);
  p.lineTo(0.415, MITAD + 0.225);
  p.lineTo(0, MITAD + 0.225);
  return p.getPoints(16);
}

function perfilInferior() {
  const p = new THREE.Path();
  p.moveTo(0, -MITAD - 0.14);
  p.quadraticCurveTo(0.3, -MITAD - 0.2, 0.36, -MITAD - 0.24);
  p.quadraticCurveTo(0.42, -MITAD - 0.25, 0.46, -MITAD - 0.18);
  p.quadraticCurveTo(R, -MITAD - 0.1, R, -MITAD);
  return p.getPoints(16);
}

export default function Lata({ alListo }: { alListo?: () => void }) {
  const giro = useRef<THREE.Group>(null);
  const arriba = useRef<THREE.Group>(null);
  const abajo = useRef<THREE.Mesh>(null);
  const cuerpo = useRef<THREE.Mesh>(null);
  const nucleo = useRef<THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>>(null);
  const [tex, setTex] = useState<{ color: THREE.CanvasTexture; metal: THREE.CanvasTexture } | null>(null);

  const geoArriba = useMemo(() => new THREE.LatheGeometry(perfilSuperior(), 128), []);
  const geoAbajo = useMemo(() => new THREE.LatheGeometry(perfilInferior(), 128), []);
  const gotas = useMemo(() => texturaGotas(), []);

  useEffect(() => {
    let vivo = true;
    fuentesListas().then((f) => {
      if (!vivo) return;
      setTex(texturasEtiqueta(f));
    });
    return () => {
      vivo = false;
    };
  }, []);
  // Las texturas viven lo que vive la página (no se liberan: el modo estricto
  // de React monta y desmonta efectos dos veces y las dejaría en blanco).
  useEffect(() => {
    if (tex) alListo?.();
  }, [tex, alListo]);

  useFrame((state, dt) => {
    const g = giro.current;
    if (!g) return;
    const d = Math.min(dt, 0.05);
    const t = state.clock.elapsedTime;
    const p = escena.pose;
    const objetivo = t * 0.35 + escena.giro + escena.puntero.x * 0.45;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, objetivo, 3.5, d);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -escena.puntero.y * 0.1, 3.5, d);

    // vista en capas ("La energía")
    const c = p.capas;
    if (arriba.current) arriba.current.position.y = c * 0.85;
    if (abajo.current) abajo.current.position.y = -c * 0.85;
    if (cuerpo.current) {
      const s = 1 + c * 0.42;
      cuerpo.current.scale.set(s, 1 - c * 0.05, s);
      cuerpo.current.rotation.y = c * Math.sin(t * 0.6) * 0.4;
    }
    if (nucleo.current) {
      nucleo.current.visible = c > 0.02;
      nucleo.current.material.opacity = c * 0.95;
      nucleo.current.material.emissiveIntensity = 1.6 + Math.sin(t * 3) * 0.3;
    }
  });

  return (
    <group ref={giro}>
      {/* cuerpo con etiqueta, metal impreso y gotas de condensación */}
      <mesh ref={cuerpo}>
        <cylinderGeometry args={[R, R, MITAD * 2, 128, 1, true, Math.PI, Math.PI * 2]} />
        <meshPhysicalMaterial
          key={tex ? "con-etiqueta" : "sin-etiqueta"}
          map={tex?.color ?? null}
          color={tex ? "#ffffff" : "#1f4fa8"}
          metalnessMap={tex?.metal ?? null}
          roughnessMap={tex?.metal ?? null}
          metalness={1}
          roughness={1}
          normalMap={gotas}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          clearcoat={1}
          clearcoatRoughness={0.08}
          clearcoatNormalMap={gotas}
          clearcoatNormalScale={new THREE.Vector2(1.1, 1.1)}
          envMapIntensity={1.4}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* núcleo luminoso (solo visible en la vista en capas) */}
      <mesh ref={nucleo} visible={false}>
        <cylinderGeometry args={[0.36, 0.36, 1.7, 64]} />
        <meshStandardMaterial color="#2d63c8" emissive="#6a4bd8" emissiveIntensity={1.6} transparent opacity={0} toneMapped={false} />
      </mesh>

      {/* cuello y tapa de aluminio cepillado */}
      <group ref={arriba}>
        <mesh geometry={geoArriba}>
          <meshPhysicalMaterial color="#c9ced8" metalness={1} roughness={0.26} anisotropy={0.8} anisotropyRotation={Math.PI / 2} clearcoat={0.4} side={THREE.DoubleSide} />
        </mesh>
        {/* anillo de la abertura y lengüeta */}
        <mesh position={[0.12, MITAD + 0.232, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.12, 0.012, 10, 48]} />
          <meshPhysicalMaterial color="#b7bec9" metalness={1} roughness={0.3} />
        </mesh>
        <mesh position={[-0.1, MITAD + 0.24, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.62, 1]}>
          <torusGeometry args={[0.1, 0.022, 10, 40]} />
          <meshPhysicalMaterial color="#d4d9e1" metalness={1} roughness={0.22} anisotropy={0.6} />
        </mesh>
      </group>

      {/* fondo de aluminio */}
      <mesh ref={abajo} geometry={geoAbajo}>
        <meshPhysicalMaterial color="#c3c9d3" metalness={1} roughness={0.3} anisotropy={0.8} anisotropyRotation={Math.PI / 2} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
