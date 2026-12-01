// Genera los QR por canal (PNG + SVG) y las páginas HTML imprimibles.
// Uso:  node herramientas/generar-qr.mjs
// Luego se convierten a PDF con un navegador Chromium en modo headless
// (ver herramientas/README o el comando al final de este archivo).
import QRCode from 'qrcode';
import { writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const BASE = 'https://moraazul.insforge.site';
const RAIZ = resolve(import.meta.dirname, '..');
const OUT = resolve(RAIZ, 'qr');
const COLOR = '#2A1458';

const CANALES = [
  { src: 'grupos', nombre: 'Grupos estudiantiles' },
  { src: 'campus', nombre: 'Campus' },
  { src: 'life', nombre: 'Clases LiFE' },
  { src: 'evento', nombre: 'Eventos' },
];
// QR sin canal (cuenta como "directo"): para la presentación / slide 4.
const GENERAL = { src: null, nombre: 'General (presentación)', archivo: 'general' };

const url = (c) => (c.src ? `${BASE}/?src=${c.src}` : `${BASE}/`);
const opciones = { errorCorrectionLevel: 'M', margin: 4, color: { dark: COLOR, light: '#FFFFFF' } };

const svgs = {};
for (const c of [...CANALES, GENERAL]) {
  const nombre = c.archivo || c.src;
  await QRCode.toFile(resolve(OUT, `png/QR_${nombre}.png`), url(c), { ...opciones, width: 1600 });
  const svg = await QRCode.toString(url(c), { ...opciones, type: 'svg' });
  await writeFile(resolve(OUT, `svg/QR_${nombre}.svg`), svg);
  svgs[nombre] = svg.replace('<svg ', '<svg class="qr" ');
  console.log('✓', nombre, url(c));
}

const lata = `data:image/webp;base64,${(await readFile(resolve(RAIZ, 'public/img/lata-mora-azul.webp'))).toString('base64')}`;

const estilos = `
@page { size: letter; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: 'Roboto', sans-serif; color: #081F3B; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.cond { font-family: 'Open Sans', sans-serif; font-stretch: 75%; font-weight: 800; text-transform: uppercase; }
.pagina { width: 8.5in; height: 11in; position: relative; overflow: hidden; page-break-after: always; background: #fff; }
.pagina:last-child { page-break-after: auto; }
.qr { display: block; width: 100%; height: auto; }
.etq { display: inline-block; background: #523382; color: #fff; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.aviso { color: #4A5670; }
`;

const fuentes = `<link href="https://fonts.googleapis.com/css2?family=Open+Sans:wdth,wght@75,700;75,800&family=Roboto:wght@400;500;700&display=block" rel="stylesheet">`;

// ---------- Cartel: 1 por hoja carta ----------
function cartel(c) {
  return `<section class="pagina cartel">
    <div class="banda"><span>Proyecto académico del Tec</span><span>Equipo 1</span></div>
    <div class="cuerpo">
      <p class="etq">Edición limitada · Propuesta</p>
      <h1 class="cond">¿Te late un Red Bull<br><b>sabor mora azul?</b></h1>
      <p class="bajada">Danos tu opinión en <b>1 minuto</b>. Es anónima.</p>
      <div class="fila">
        <div class="marco">${svgs[c.src]}<p class="cond escanea">Escanéame con tu cámara</p></div>
        <img class="lata" src="${lata}" alt="">
      </div>
      <p class="url">${url(c).replace('https://', '')}</p>
    </div>
    <div class="pie">
      <p class="aviso">Proyecto académico del Tec con Red Bull como socio formador. <b>No es un sitio oficial de Red Bull</b> ni vende productos; mide el interés por un sabor que todavía no existe.</p>
      <p class="canal">Canal: <b>${c.nombre}</b></p>
    </div>
  </section>`;
}

const estilosCartel = `
.cartel .banda { display: flex; justify-content: space-between; background: #3B1D72; color: #fff; padding: .22in .6in; font-size: 13pt; letter-spacing: .06em; text-transform: uppercase; font-weight: 500; }
.cartel .cuerpo { padding: .45in .6in 0; }
.cartel .etq { font-size: 13pt; padding: 5pt 11pt; margin: 0 0 14pt; }
.cartel h1 { margin: 0; font-size: 58pt; line-height: .95; color: #4B2C7B; }
.cartel h1 b { color: #123574; font-weight: 800; }
.cartel .bajada { font-size: 20pt; margin: 14pt 0 0; color: #203256; }
.cartel .fila { display: flex; align-items: flex-end; gap: .35in; margin-top: .35in; }
.cartel .marco { width: 4.6in; border: 5pt solid #4B2C7B; border-radius: 10pt; padding: .12in .12in .1in; background: #fff; }
.cartel .escanea { text-align: center; margin: 2pt 0 4pt; font-size: 22pt; color: #3B1D72; }
.cartel .lata { height: 5.3in; filter: drop-shadow(0 10pt 12pt rgba(8,31,59,.3)); }
.cartel .url { font-size: 15pt; margin: 16pt 0 0; color: #203256; font-weight: 500; }
.cartel .pie { position: absolute; left: 0; right: 0; bottom: 0; background: #081F3B; color: #C9D3E6; padding: .2in .6in .24in; display: flex; justify-content: space-between; align-items: flex-end; gap: .4in; }
.cartel .pie .aviso { color: #C9D3E6; margin: 0; font-size: 9.5pt; line-height: 1.4; max-width: 5.2in; }
.cartel .pie .aviso b { color: #fff; }
.cartel .canal { margin: 0; font-size: 9pt; color: #9AA6C2; white-space: nowrap; }
.cartel .canal b { color: #fff; }
`;

// ---------- Volantes: 4 por hoja (cortar en cruz) ----------
function volante(c) {
  return `<div class="volante">
    <p class="etq">Proyecto académico del Tec</p>
    <h2 class="cond">¿Te late un Red Bull <b>sabor mora azul?</b></h2>
    <p class="bajada">Opina en 1 minuto. Es anónima.</p>
    <div class="marco">${svgs[c.src]}</div>
    <p class="cond escanea">Escanéame</p>
    <p class="aviso">No es un sitio oficial de Red Bull · Canal: ${c.nombre}</p>
  </div>`;
}
function hojaVolantes(c) {
  return `<section class="pagina volantes">${[1, 2, 3, 4].map(() => volante(c)).join('')}</section>`;
}
const estilosVolantes = `
.volantes { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; }
.volante { border: .5pt dashed #C9CFDB; padding: .28in .3in .2in; text-align: center; display: flex; flex-direction: column; align-items: center; }
.volante .etq { font-size: 7.5pt; padding: 3pt 7pt; margin: 0 0 7pt; }
.volante h2 { margin: 0; font-size: 21pt; line-height: .98; color: #4B2C7B; }
.volante h2 b { color: #123574; font-weight: 800; }
.volante .bajada { margin: 5pt 0 8pt; font-size: 10pt; color: #203256; }
.volante .marco { width: 2.55in; border: 3pt solid #4B2C7B; border-radius: 7pt; padding: 3pt; }
.volante .escanea { margin: 5pt 0 4pt; font-size: 15pt; color: #3B1D72; }
.volante .aviso { margin: auto 0 0; font-size: 7pt; }
`;

const doc = (titulo, css, cuerpo) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${titulo}</title>${fuentes}<style>${estilos}${css}</style></head><body>${cuerpo}</body></html>`;

await writeFile(resolve(OUT, 'carteles.html'), doc('QR carteles', estilosCartel, CANALES.map(cartel).join('')));
await writeFile(resolve(OUT, 'volantes.html'), doc('QR volantes', estilosVolantes, CANALES.map(hojaVolantes).join('')));
console.log('✓ HTML imprimibles en qr/');

// Para convertir a PDF (Chromium/Brave/Chrome headless):
//   "<navegador>" --headless --disable-gpu --no-pdf-header-footer --virtual-time-budget=8000 \
//     --print-to-pdf=qr/QR_carteles.pdf qr/carteles.html
