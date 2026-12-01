"use client";

import { ORIGENES, type Origen } from "./opciones";

// Endpoint configurable. Por defecto apunta a la API REST de InsForge del proyecto
// (las tablas solo aceptan INSERT del público; leer requiere ser admin).
const URL_API = process.env.NEXT_PUBLIC_API_URL ?? "";
const LLAVE = process.env.NEXT_PUBLIC_API_KEY ?? "";
// Marca de versión: el panel /admin separa lo que llega de la v1 y de esta v2.
const VERSION = "v2";

export type Resultado = "ok" | "duplicado";

export async function enviar(tabla: "visitas" | "respuestas" | "registros", fila: Record<string, unknown>): Promise<Resultado> {
  if (!URL_API) {
    console.info("[sin endpoint configurado]", tabla, fila);
    return "ok";
  }
  const r = await fetch(`${URL_API.replace(/\/$/, "")}/api/database/records/${tabla}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LLAVE}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify([{ ...fila, version: VERSION }]),
    keepalive: true,
  });
  if (r.ok) return "ok";
  if (r.status === 409) return "duplicado";
  let detalle = "";
  try {
    detalle = ((await r.json()) as { message?: string }).message ?? "";
  } catch {
    /* sin cuerpo */
  }
  throw new Error(`HTTP ${r.status} ${detalle}`);
}

// ---------------------------------------------------------------------------
// Almacenamiento local seguro + identidad anónima del visitante
// ---------------------------------------------------------------------------
const memoria: Record<string, string> = {};
export const local = {
  get(k: string) {
    try {
      return localStorage.getItem(k);
    } catch {
      return memoria[k] ?? null;
    }
  },
  set(k: string, v: string) {
    try {
      localStorage.setItem(k, v);
    } catch {
      memoria[k] = v;
    }
  },
  del(k: string) {
    try {
      localStorage.removeItem(k);
    } catch {
      delete memoria[k];
    }
  },
};

export const K = {
  visitante: "rbma_visitante",
  origen: "rbma_origen",
  visita: "rbma_visita_ok",
  respondio: "rbma_respondio",
  registro: "rbma_registro",
} as const;

function nuevoId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export type Sesion = { visitante: string; origen: Origen; dispositivo: "movil" | "escritorio" };

let sesion: Sesion | null = null;

// Lee ?src= y ?reset=1, fija el canal de primer contacto y registra la visita (una por navegador).
export function iniciarSesion(): Sesion {
  if (sesion) return sesion;
  const params = new URLSearchParams(location.search);
  if (params.get("reset") === "1") {
    Object.values(K).forEach(local.del);
    params.delete("reset");
    history.replaceState(null, "", location.pathname + (params.toString() ? `?${params}` : "") + location.hash);
  }
  const src = (params.get("src") ?? "").toLowerCase().trim();
  let origen = local.get(K.origen) as Origen | null;
  if (!origen || !ORIGENES.includes(origen)) {
    origen = (ORIGENES as readonly string[]).includes(src) ? (src as Origen) : "directo";
    local.set(K.origen, origen);
  }
  let visitante = local.get(K.visitante);
  if (!visitante) {
    visitante = nuevoId();
    local.set(K.visitante, visitante);
  }
  const dispositivo = matchMedia("(pointer: coarse)").matches || innerWidth < 768 ? "movil" : "escritorio";
  sesion = { visitante, origen, dispositivo };

  // Los robots (capturas del despliegue, pruebas automáticas) no cuentan como visita.
  if (!local.get(K.visita) && !navigator.webdriver) {
    enviar("visitas", { visitante, origen, dispositivo })
      .then(() => local.set(K.visita, "1"))
      .catch((e: Error) => console.warn("No se registró la visita:", e.message));
  }
  return sesion;
}
