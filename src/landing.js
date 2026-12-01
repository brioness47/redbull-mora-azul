import { CONFIG, EXPECTATIVAS, TEMPORADAS, LUGARES, ORIGENES } from './catalogo.js';

// ---------------------------------------------------------------------------
// Almacenamiento local seguro (en modo incógnito puede fallar)
// ---------------------------------------------------------------------------
const memoria = {};
const local = {
  get(k) { try { return localStorage.getItem(k); } catch { return memoria[k] ?? null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { memoria[k] = v; } },
  del(k) { try { localStorage.removeItem(k); } catch { delete memoria[k]; } },
};
const K = {
  visitante: 'rbma_visitante',
  origen: 'rbma_origen',
  visita: 'rbma_visita_ok',
  respondio: 'rbma_respondio',
  registro: 'rbma_registro',
};

// ---------------------------------------------------------------------------
// Parámetros de la URL: ?src=canal y ?reset=1
// ---------------------------------------------------------------------------
const params = new URLSearchParams(location.search);
if (params.get('reset') === '1') {
  Object.values(K).forEach(local.del);
  params.delete('reset');
  const limpia = location.pathname + (params.toString() ? `?${params}` : '') + location.hash;
  history.replaceState(null, '', limpia);
}

const srcURL = (params.get('src') || '').toLowerCase().trim();
// Primer contacto: si ya llegó antes por un canal, se queda con ese.
let origen = local.get(K.origen);
if (!origen || !(origen in ORIGENES)) {
  origen = srcURL in ORIGENES ? srcURL : 'directo';
  local.set(K.origen, origen);
}

function nuevoId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
let visitante = local.get(K.visitante);
if (!visitante) {
  visitante = nuevoId();
  local.set(K.visitante, visitante);
}

const dispositivo = matchMedia('(pointer: coarse)').matches || innerWidth < 768 ? 'movil' : 'escritorio';

// ---------------------------------------------------------------------------
// Envío a InsForge (solo INSERT; el público no puede leer nada)
// ---------------------------------------------------------------------------
async function guardar(tabla, fila) {
  const r = await fetch(`${CONFIG.url}/api/database/records/${tabla}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${CONFIG.anonKey}`,
      Prefer: 'return=minimal',
    },
    body: JSON.stringify([fila]),
    keepalive: true,
  });
  if (r.ok) return 'ok';
  if (r.status === 409) return 'duplicado';
  let detalle = '';
  try { detalle = (await r.json()).message || ''; } catch { /* sin cuerpo */ }
  throw new Error(`HTTP ${r.status} ${detalle}`);
}

// Una visita por persona (por navegador). Los robots (capturas del despliegue) no cuentan.
if (!local.get(K.visita) && !navigator.webdriver) {
  guardar('visitas', { visitante, origen, dispositivo })
    .then(() => local.set(K.visita, '1'))
    .catch((e) => console.warn('No se registró la visita:', e.message));
}

// ---------------------------------------------------------------------------
// Construir opciones
// ---------------------------------------------------------------------------
function pintarOpciones(grupo, catalogo, tipo) {
  const cont = document.querySelector(`[data-grupo="${grupo}"]`);
  cont.innerHTML = Object.entries(catalogo)
    .map(([clave, texto]) => `<label class="chip"><input type="${tipo}" name="${grupo}" value="${clave}" /><span>${texto}</span></label>`)
    .join('');
}
pintarOpciones('expectativas', EXPECTATIVAS, 'checkbox');
pintarOpciones('temporada', TEMPORADAS, 'radio');
pintarOpciones('lugares', LUGARES, 'checkbox');

// Permitir desmarcar la temporada (es opcional) tocando de nuevo.
document.querySelectorAll('input[name="temporada"]').forEach((el) => {
  el.addEventListener('mousedown', () => { el.dataset.antes = el.checked ? '1' : ''; });
  el.addEventListener('click', () => { if (el.dataset.antes) { el.checked = false; el.dataset.antes = ''; } });
});

// ---------------------------------------------------------------------------
// Navegación entre pasos
// ---------------------------------------------------------------------------
const pasos = { 1: document.getElementById('paso1'), 2: document.getElementById('paso2'), 3: document.getElementById('paso3') };
function irA(n) {
  Object.entries(pasos).forEach(([k, el]) => { el.hidden = Number(k) !== n; });
  document.querySelectorAll('.pasos li').forEach((li) => {
    const p = Number(li.dataset.paso);
    li.classList.toggle('activo', p === n);
    li.classList.toggle('hecho', p < n);
  });
  if (n === 3) prepararCompartir();
  const tarjeta = document.getElementById('contenido');
  if (tarjeta.getBoundingClientRect().top < 0) tarjeta.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function mostrarError(form, msg) {
  const p = form.querySelector('.error-envio');
  p.textContent = msg;
  p.hidden = !msg;
}

// ---------------------------------------------------------------------------
// Paso 1: opinión
// ---------------------------------------------------------------------------
const f1 = pasos[1];
f1.addEventListener('change', (e) => {
  const fs = e.target.closest('.pregunta.invalida');
  if (fs) { fs.classList.remove('invalida'); fs.querySelector('.error').hidden = true; }
});

f1.addEventListener('submit', async (e) => {
  e.preventDefault();
  mostrarError(f1, '');
  const fd = new FormData(f1);
  const interes = Number(fd.get('interes'));
  const compraria = fd.get('compraria');

  let primero = null;
  for (const [id, ok] of [['p-interes', interes >= 1], ['p-compraria', !!compraria]]) {
    const fs = document.getElementById(id);
    fs.classList.toggle('invalida', !ok);
    fs.querySelector('.error').hidden = ok;
    if (!ok && !primero) primero = fs;
  }
  if (primero) { primero.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }

  const fila = {
    visitante,
    origen,
    interes,
    compraria,
    expectativas: fd.getAll('expectativas'),
    comentario: (fd.get('comentario') || '').trim().slice(0, 500) || null,
    temporada: fd.get('temporada') || null,
    lugares: fd.getAll('lugares'),
  };

  const btn = f1.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Guardando…';
  try {
    await guardar('respuestas', fila);
    local.set(K.respondio, '1');
    irA(local.get(K.registro) ? 3 : 2);
  } catch (err) {
    console.error(err);
    mostrarError(f1, 'No pudimos guardar tu respuesta. Revisa tu conexión e inténtalo otra vez.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Siguiente';
  }
});

// ---------------------------------------------------------------------------
// Paso 2: registro opcional
// ---------------------------------------------------------------------------
const f2 = pasos[2];
const CORREO_OK = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

function marcar(id, ok) {
  const c = document.getElementById(id);
  c.classList.toggle('invalido', !ok);
  const e = c.querySelector('.error');
  if (e) e.hidden = ok;
  return ok;
}

f2.addEventListener('input', (e) => {
  const c = e.target.closest('.campo.invalido');
  if (c) { c.classList.remove('invalido'); const er = c.querySelector('.error'); if (er) er.hidden = true; }
  if (e.target.name === 'consentimiento') document.getElementById('e-consentimiento').hidden = true;
});

f2.addEventListener('submit', async (e) => {
  e.preventDefault();
  mostrarError(f2, '');
  const fd = new FormData(f2);
  const nombre = (fd.get('nombre') || '').trim();
  const correo = (fd.get('correo') || '').trim().toLowerCase();
  const ciudad = (fd.get('ciudad') || '').trim();
  const edadTxt = (fd.get('edad') || '').toString().trim();
  const edad = edadTxt ? Number(edadTxt) : null;
  const consentimiento = fd.get('consentimiento') === 'on';

  const okNombre = marcar('c-nombre', nombre.length >= 2);
  const okCorreo = marcar('c-correo', CORREO_OK.test(correo));
  const okEdad = marcar('c-edad', edad === null || (Number.isInteger(edad) && edad >= 18 && edad <= 99));
  if (edad !== null && edad < 18) {
    document.querySelector('#c-edad .error').textContent = 'Solo mayores de 18.';
  }
  document.getElementById('e-consentimiento').hidden = consentimiento;
  if (!(okNombre && okCorreo && okEdad && consentimiento)) {
    const primero = f2.querySelector('.campo.invalido input') || (!consentimiento && f2.querySelector('[name="consentimiento"]'));
    if (primero) primero.focus();
    return;
  }

  const btn = f2.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Guardando…';
  try {
    const r = await guardar('registros', {
      origen,
      nombre: nombre.slice(0, 80),
      correo: correo.slice(0, 120),
      ciudad: ciudad.slice(0, 60) || null,
      edad,
      consentimiento: true,
    });
    local.set(K.registro, '1');
    document.getElementById('titulo-gracias').textContent =
      r === 'duplicado' ? '¡Ya estabas registrado! Gracias' : '¡Listo! Te avisaremos si sale';
    irA(3);
  } catch (err) {
    console.error(err);
    mostrarError(f2, 'No pudimos guardar tu registro. Revisa tu conexión e inténtalo otra vez.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Quiero recibir novedades';
  }
});

document.getElementById('saltar').addEventListener('click', () => irA(3));
document.getElementById('ir-registro').addEventListener('click', () => irA(2));

// ---------------------------------------------------------------------------
// Paso 3: compartir
// ---------------------------------------------------------------------------
const enlace = `${location.origin}/?src=compartido`;
const mensaje = '¿Te late un Red Bull sabor mora azul? Estamos validando la idea para un proyecto del Tec, contesta en 1 minuto:';

function prepararCompartir() {
  document.getElementById('whatsapp').href = `https://wa.me/?text=${encodeURIComponent(`${mensaje} ${enlace}`)}`;
  document.getElementById('nativo').hidden = !navigator.share;
  document.getElementById('ir-registro').hidden = !!local.get(K.registro);
}

document.getElementById('nativo').addEventListener('click', async () => {
  try { await navigator.share({ title: 'Red Bull sabor mora azul', text: mensaje, url: enlace }); } catch { /* cancelado */ }
});

document.getElementById('copiar').addEventListener('click', async () => {
  const aviso = document.getElementById('copiado');
  try {
    await navigator.clipboard.writeText(enlace);
  } catch {
    const t = document.createElement('textarea');
    t.value = enlace;
    document.body.appendChild(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
  aviso.hidden = false;
  setTimeout(() => { aviso.hidden = true; }, 2500);
});

// ---------------------------------------------------------------------------
// Si ya contestó antes desde este teléfono, no se le vuelve a preguntar.
// ---------------------------------------------------------------------------
if (local.get(K.respondio)) {
  document.getElementById('titulo-gracias').textContent = 'Ya nos diste tu opinión, ¡gracias!';
  irA(3);
}
