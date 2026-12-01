"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { escena, poseActual } from "@/lib/escena";
import Lata from "./Lata";
import Moras from "./Moras";
import { Niebla, Salpicadura, Sombra } from "./Efectos";
import { texturaHalo } from "./texturas";

function Montaje({ alListo }: { alListo: () => void }) {
  const raiz = useRef<THREE.Group>(null);
  const brillo = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>(null);
  const clave = useRef<THREE.SpotLight>(null);
  const borde = useRef<THREE.PointLight>(null);
  const sigue = useRef<THREE.PointLight>(null);
  const { viewport } = useThree();
  const texBrillo = useMemo(() => texturaHalo(110, 90, 255), []);

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05);
    const t = state.clock.elapsedTime;
    const objetivo = poseActual();
    const p = escena.pose;
    (Object.keys(objetivo) as (keyof typeof objetivo)[]).forEach((k) => {
      p[k] = THREE.MathUtils.damp(p[k], objetivo[k], 4.5, d);
    });
    const g = raiz.current;
    if (g) {
      const base = Math.min(viewport.height / 4.3, viewport.width / 2.4);
      g.position.set(p.x * viewport.width, p.y * viewport.height, 0);
      g.scale.setScalar(base * p.s);
      g.rotation.z = p.inclina;
      g.visible = p.y < 1;
    }
    if (clave.current) clave.current.intensity = 90 + Math.sin(t * 1.3) * 6;
    if (borde.current) borde.current.intensity = 45 + p.moras * 25;
    if (sigue.current) sigue.current.position.set(escena.puntero.x * 5, escena.puntero.y * 3, 3);
    if (brillo.current) brillo.current.material.opacity = 0.38 + Math.sin(t * 0.8) * 0.05 + p.capas * 0.3;
  });

  return (
    <>
      <ambientLight intensity={0.15} color="#9fb6ff" />
      <spotLight ref={clave} position={[4, 5, 6]} angle={0.5} penumbra={1} intensity={90} color="#b4d0ff" />
      <directionalLight position={[-3, 1, 5]} intensity={1.1} color="#e6eeff" />
      <pointLight ref={borde} position={[-3.5, 1.5, -2.5]} intensity={45} color="#9b5cff" />
      <pointLight position={[3.5, -1, -2]} intensity={18} color="#2d63c8" />
      <pointLight ref={sigue} position={[0, 0, 3]} intensity={10} color="#dfe8ff" />

      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={4} color="#ffffff" position={[-4, 1, 3]} rotation-y={Math.PI / 3} scale={[1, 10, 1]} />
        <Lightformer form="rect" intensity={3} color="#cfe0ff" position={[4.5, 0, 2]} rotation-y={-Math.PI / 3} scale={[0.5, 10, 1]} />
        <Lightformer form="rect" intensity={2} color="#ffffff" position={[0, 6, 1]} rotation-x={Math.PI / 2} scale={[8, 1.5, 1]} />
        <Lightformer form="ring" intensity={3} color="#7b4dff" position={[-2, 0, -6]} scale={4} />
        <Lightformer form="rect" intensity={2.5} color="#2d63c8" position={[3, -2, -5]} scale={[6, 3, 1]} />
      </Environment>

      <group ref={raiz}>
        <mesh ref={brillo} position={[0, 0, -1.8]} scale={[4.2, 5.4, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={texBrillo} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.5} toneMapped={false} />
        </mesh>
        <Float speed={1.4} rotationIntensity={0.08} floatIntensity={0.25}>
          <Lata alListo={alListo} />
          <Salpicadura />
        </Float>
        <Moras />
        <Niebla />
        <Sombra />
      </group>
    </>
  );
}

export default function Escena({ efectos = true }: { efectos?: boolean }) {
  useEffect(() => {
    const mover = (e: PointerEvent) => {
      escena.puntero.x = (e.clientX / innerWidth) * 2 - 1;
      escena.puntero.y = -((e.clientY / innerHeight) * 2 - 1);
    };
    addEventListener("pointermove", mover, { passive: true });
    return () => removeEventListener("pointermove", mover);
  }, []);

  const alListo = useCallback(() => {
    escena.listo = true;
    window.dispatchEvent(new Event("rbma:escena-lista"));
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-10" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 7.5], fov: 30, near: 0.1, far: 40 }}
        gl={{ antialias: !efectos, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: false }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
        fallback={null}
      >
        <Montaje alListo={alListo} />
        {efectos && (
          <EffectComposer multisampling={4}>
            <Bloom intensity={0.55} luminanceThreshold={0.75} luminanceSmoothing={0.2} mipmapBlur />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
