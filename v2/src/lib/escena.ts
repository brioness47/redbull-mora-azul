// Estado compartido entre el DOM (GSAP/ScrollTrigger) y la escena 3D (R3F).
// Objeto mutable: se lee en cada frame sin re-renderizar React.

export type Pose = {
  x: number; // fracción del ancho visible (-0.5 a 0.5)
  y: number; // fracción del alto visible
  s: number; // escala relativa
  inclina: number; // inclinación en Z (radianes)
  moras: number; // 0 = en órbita, 1 = estallan en partículas
  capas: number; // 0 = lata entera, 1 = capas separadas
  splash: number; // visibilidad del listón de jugo 0..1
  niebla: number; // niebla fría en la base 0..1
};

export const SECCIONES = ["inicio", "detalle", "sabor", "energia", "primavera", "campus", "opina"] as const;

const ESCRITORIO: Pose[] = [
  { x: 0.17, y: -0.02, s: 1, inclina: -0.12, moras: 0, capas: 0, splash: 1, niebla: 1 },
  { x: 0, y: -0.08, s: 1.05, inclina: 0, moras: 0, capas: 0, splash: 0, niebla: 0.6 },
  { x: -0.24, y: 0, s: 0.95, inclina: 0.1, moras: 1, capas: 0, splash: 0.6, niebla: 0.3 },
  { x: 0, y: -0.02, s: 0.92, inclina: 0, moras: 0.2, capas: 1, splash: 0, niebla: 0.2 },
  { x: 0.24, y: -0.02, s: 0.95, inclina: -0.18, moras: 0.1, capas: 0, splash: 0.4, niebla: 1 },
  { x: 0.3, y: 1.2, s: 0.6, inclina: -0.2, moras: 0, capas: 0, splash: 0, niebla: 0 },
  { x: 0.34, y: 1.2, s: 0.45, inclina: -0.2, moras: 0, capas: 0, splash: 0, niebla: 0 },
];

export const escena = {
  mezcla: new Array(SECCIONES.length - 1).fill(0) as number[],
  giro: 0, // vueltas extra por scroll
  puntero: { x: 0, y: 0 },
  listo: false,
  pose: { ...ESCRITORIO[0] } as Pose,
};

export function fijarGiro(v: number) {
  escena.giro = v;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const suave = (t: number) => t * t * (3 - 2 * t);

export function poseActual(): Pose {
  let actual = { ...ESCRITORIO[0] };
  escena.mezcla.forEach((m, i) => {
    if (m <= 0) return;
    const t = suave(Math.min(1, m));
    const sig = ESCRITORIO[i + 1];
    const nueva = { ...actual };
    (Object.keys(actual) as (keyof Pose)[]).forEach((k) => {
      nueva[k] = lerp(actual[k], sig[k], t);
    });
    actual = nueva;
  });
  return actual;
}
