import * as THREE from "three";
import { azar } from "@/lib/azar";

function fuente(variable: string, respaldo: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return v || respaldo;
}

export async function fuentesListas() {
  const display = fuente("--font-anton", "Impact, sans-serif");
  const sans = fuente("--font-roboto", "Arial, sans-serif");
  try {
    await Promise.all([document.fonts.load(`300px ${display}`), document.fonts.load(`700 40px ${sans}`)]);
  } catch {
    /* fuente de respaldo */
  }
  return { display, sans };
}
type Fuentes = Awaited<ReturnType<typeof fuentesListas>>;

// Paleta por "modo": color real o mapa de metal/rugosidad (G = rugosidad, B = metal).
type Modo = "color" | "mr";
const mr = (rug: number, metal: number) => `rgb(0, ${Math.round(rug * 255)}, ${Math.round(metal * 255)})`;

function moraAzul(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, modo: Modo) {
  if (modo === "mr") {
    ctx.fillStyle = mr(0.5, 0.2);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, "#6f86d8");
  g.addColorStop(0.45, "#2c3f92");
  g.addColorStop(1, "#141c4c");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0d1236";
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r * 0.28 : r * 0.12;
    ctx.lineTo(x + r * 0.15 + Math.cos(a) * rr, y - r * 0.45 + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function dibujarEtiqueta(ctx: CanvasRenderingContext2D, W: number, H: number, f: Fuentes, modo: Modo) {
  const c = (color: string, rug: number, metal: number) => (modo === "color" ? color : mr(rug, metal));

  // Fondo azul eléctrico con degradado vertical
  if (modo === "color") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#3d78e0");
    g.addColorStop(0.55, "#2a5fc4");
    g.addColorStop(1, "#163f8e");
    ctx.fillStyle = g;
  } else ctx.fillStyle = mr(0.32, 0.38);
  ctx.fillRect(0, 0, W, H);

  // Paneles plateados en diagonal (dos por vuelta, uno de cada lado)
  for (const desfase of [0, W / 2]) {
    ctx.save();
    ctx.translate(desfase, 0);
    ctx.beginPath();
    ctx.moveTo(W * 0.06, 0);
    ctx.lineTo(W * 0.3, 0);
    ctx.lineTo(W * 0.14, H);
    ctx.lineTo(-W * 0.1, H);
    ctx.closePath();
    if (modo === "color") {
      const p = ctx.createLinearGradient(0, 0, W * 0.3, H);
      p.addColorStop(0, "#eef1f6");
      p.addColorStop(0.5, "#b9c1cf");
      p.addColorStop(1, "#dfe4ec");
      ctx.fillStyle = p;
    } else ctx.fillStyle = mr(0.2, 0.95);
    ctx.fill();
    // filete morado en el borde de la diagonal
    ctx.strokeStyle = c("#4b2c7b", 0.35, 0.3);
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(W * 0.3, 0);
    ctx.lineTo(W * 0.14, H);
    ctx.stroke();
    ctx.restore();
  }

  // Bandas superior e inferior
  ctx.fillStyle = c("#c9cfdb", 0.2, 1);
  ctx.fillRect(0, 0, W, 26);
  ctx.fillRect(0, H - 26, W, 26);

  const cx = W / 2; // frente de la lata
  // Palabra vertical "RED BULL" a la izquierda del frente
  ctx.save();
  ctx.translate(cx - 250, H * 0.56);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `230px ${f.display}`;
  if (modo === "color") {
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#f4f5f8";
    ctx.strokeText("RED BULL", 0, 0);
    ctx.fillStyle = "#d2203b";
  } else ctx.fillStyle = mr(0.4, 0.15);
  ctx.fillText("RED BULL", 0, 0);
  ctx.restore();

  // Bloque central: edición y sabor
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = c("#f4f5f8", 0.4, 0.1);
  ctx.font = `700 46px ${f.sans}`;
  ctx.letterSpacing = "14px";
  ctx.fillText("EDICIÓN LIMITADA", cx - 110, H * 0.24);
  ctx.letterSpacing = "0px";
  ctx.font = `250px ${f.display}`;
  ctx.fillText("MORA", cx - 115, H * 0.47);
  ctx.fillStyle = c("#c9b8ef", 0.4, 0.15);
  ctx.fillText("AZUL", cx - 115, H * 0.68);
  ctx.fillStyle = c("#f4f5f8", 0.4, 0.1);
  ctx.font = `700 40px ${f.sans}`;
  ctx.letterSpacing = "10px";
  ctx.fillText("ENERGY DRINK", cx - 110, H * 0.77);
  ctx.font = `500 34px ${f.sans}`;
  ctx.letterSpacing = "6px";
  ctx.fillText("250 ml · PRIMAVERA", cx - 110, H * 0.88);
  ctx.letterSpacing = "0px";

  // Racimo de moras azules
  const r = azar(21);
  for (let i = 0; i < 7; i += 1) {
    moraAzul(ctx, cx + 470 + (r() - 0.5) * 180, H * 0.62 + (r() - 0.5) * 220, 46 + r() * 26, modo);
  }

  // Texto lateral (se ve al girar)
  ctx.save();
  ctx.translate(cx + 760, H / 2);
  ctx.rotate(Math.PI / 2);
  ctx.textAlign = "center";
  ctx.fillStyle = c("#f4f5f8", 0.4, 0.1);
  ctx.font = `700 34px ${f.sans}`;
  ctx.letterSpacing = "12px";
  ctx.fillText("CONCEPTO · PROYECTO ACADÉMICO", 0, 0);
  ctx.restore();
}

function lienzo(W: number, H: number) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  return [c, c.getContext("2d")!] as const;
}

export function texturasEtiqueta(f: Fuentes) {
  const W = 2048;
  const H = 1300;
  const [c1, x1] = lienzo(W, H);
  dibujarEtiqueta(x1, W, H, f, "color");
  const [c2, x2] = lienzo(W, H);
  dibujarEtiqueta(x2, W, H, f, "mr");
  const color = new THREE.CanvasTexture(c1);
  color.colorSpace = THREE.SRGBColorSpace;
  color.anisotropy = 8;
  const metal = new THREE.CanvasTexture(c2);
  metal.anisotropy = 8;
  return { color, metal };
}

// Mapa normal de gotas de condensación (mosaico repetible).
export function texturaGotas(semilla = 3) {
  const S = 1024;
  const [c, ctx] = lienzo(S, S);
  const img = ctx.createImageData(S, S);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 128;
    d[i + 1] = 128;
    d[i + 2] = 255;
    d[i + 3] = 255;
  }
  const r = azar(semilla);
  const gota = (cx: number, cy: number, rx: number, ry: number) => {
    for (let y = -ry; y <= ry; y += 1) {
      for (let x = -rx; x <= rx; x += 1) {
        const nx = x / rx;
        const ny = y / ry;
        const q = nx * nx + ny * ny;
        if (q > 1) continue;
        const nz = Math.sqrt(1 - q);
        const px = (((cx + x) % S) + S) % S;
        const py = (((cy + y) % S) + S) % S;
        const k = (py * S + px) * 4;
        d[k] = Math.round((nx * 0.9 * 0.5 + 0.5) * 255);
        d[k + 1] = Math.round((-ny * 0.9 * 0.5 + 0.5) * 255);
        d[k + 2] = Math.round(nz * 255);
      }
    }
  };
  for (let i = 0; i < 1400; i += 1) {
    const rad = 1.5 + r() ** 3 * 9;
    gota(Math.floor(r() * S), Math.floor(r() * S), Math.ceil(rad), Math.ceil(rad * (1 + r() * 0.3)));
  }
  // escurrimientos verticales
  for (let i = 0; i < 26; i += 1) {
    const x = Math.floor(r() * S);
    let y = Math.floor(r() * S);
    const largo = 60 + r() * 200;
    for (let j = 0; j < largo; j += 3) {
      gota(x + Math.round(Math.sin(j * 0.05) * 2), y, 3, 3);
      y += 3;
    }
    gota(x, y, 8, 11);
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1.4);
  return t;
}

export function texturaSuave(centro = "rgba(255,255,255,1)") {
  const S = 128;
  const [c, ctx] = lienzo(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, centro);
  g.addColorStop(0.4, centro.replace(/[\d.]+\)$/, "0.45)"));
  g.addColorStop(1, centro.replace(/[\d.]+\)$/, "0)"));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Halo de luz: cae a cero bastante antes del borde para que no se note el plano.
export function texturaHalo(r: number, g: number, b: number) {
  const S = 256;
  const [c, ctx] = lienzo(S, S);
  const gr = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.46);
  gr.addColorStop(0, `rgba(${r},${g},${b},0.9)`);
  gr.addColorStop(0.35, `rgba(${r},${g},${b},0.35)`);
  gr.addColorStop(0.7, `rgba(${r},${g},${b},0.08)`);
  gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

