import { createClient } from '@insforge/sdk';
import {
  Chart, BarController, BarElement, LineController, LineElement, PointElement,
  CategoryScale, LinearScale, Tooltip,
} from 'chart.js';
import { CONFIG, ORIGENES, COMPRARIA, EXPECTATIVAS, TEMPORADAS, LUGARES, INTERES, VERSIONES } from './catalogo.js';

Chart.register(BarController, BarElement, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip);

const insforge = createClient({ baseUrl: CONFIG.url, anonKey: CONFIG.anonKey });
const $ = (id) => document.getElementById(id);
const META = 100;

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('es-MX');
const pct = (x, dec = 1) => (Number.isFinite(x) ? `${(x * 100).toFixed(dec)}%` : '—');
const div = (a, b) => (b > 0 ? a / b : NaN);
const fechaCorta = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' });
const fechaHora = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const claveDia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const masReciente = (a, b) => (a.creado < b.creado ? 1 : a.creado > b.creado ? -1 : 0);
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

function mostrar(id) {
  document.querySelectorAll('.vista').forEach((v) => { v.hidden = v.id !== id; });
}
function error(el, msg) {
  el.textContent = msg || '';
  el.hidden = !msg;
}

// ---------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------
const datos = { visitas: [], respuestas: [], registros: [], admins: [] };
const estado = { canal: 'todos', version: 'todas', pruebas: false, buscar: '' };
const ver = (r) => r.version || 'sin';
let usuario = null;
const graficas = {};

// ---------------------------------------------------------------------------
// Sesión
// ---------------------------------------------------------------------------
async function iniciar() {
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo')) {
    usuario = { email: 'demo@local' };
    $('sesion-correo').textContent = 'Modo demo (datos ficticios)';
    $('sesion').hidden = false;
    Object.assign(datos, generarDemo());
    mostrar('v-panel');
    pintar();
    return;
  }
  const { data } = await insforge.auth.getCurrentUser();
  if (data?.user) await entrar(data.user);
  else mostrar('v-login');
}

async function entrar(user) {
  usuario = user;
  $('sesion-correo').textContent = user.email;
  $('sesion').hidden = false;
  const { data: esAdmin, error: e } = await insforge.database.rpc('es_admin');
  if (e) {
    mostrar('v-login');
    error(document.querySelector('#f-correo .msg-error'), `No se pudo verificar tu acceso (${e.message}).`);
    return;
  }
  if (esAdmin !== true) {
    $('sin-permiso-correo').textContent = user.email;
    mostrar('v-sin-permiso');
    return;
  }
  mostrar('v-panel');
  await cargar();
}

async function salir() {
  await insforge.auth.signOut();
  location.reload();
}
$('salir').addEventListener('click', salir);
$('salir-2').addEventListener('click', salir);

let correoLogin = '';
$('f-correo').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const msg = f.querySelector('.msg-error');
  const correo = f.correo.value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) { error(msg, 'Escribe un correo válido.'); return; }
  error(msg, '');
  const btn = f.querySelector('button');
  btn.disabled = true;
  btn.textContent = 'Enviando…';
  const { error: err } = await insforge.auth.signInWithOtp({ email: correo });
  btn.disabled = false;
  btn.textContent = 'Enviarme el código';
  if (err) { error(msg, `No se pudo enviar el código: ${err.message}`); return; }
  correoLogin = correo;
  $('codigo-correo').textContent = correo;
  f.hidden = true;
  $('f-codigo').hidden = false;
  $('f-codigo').codigo.focus();
});

$('f-codigo').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const msg = f.querySelector('.msg-error');
  const otp = f.codigo.value.replace(/\D/g, '');
  if (otp.length !== 6) { error(msg, 'El código tiene 6 dígitos.'); return; }
  const btn = f.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Verificando…';
  const { data, error: err } = await insforge.auth.verifyOtp({ email: correoLogin, otp });
  btn.disabled = false;
  btn.textContent = 'Entrar';
  if (err) { error(msg, 'Código incorrecto o vencido. Revísalo o pide uno nuevo.'); return; }
  await entrar(data.user);
});

$('otro-correo').addEventListener('click', () => {
  $('f-codigo').hidden = true;
  $('f-codigo').reset();
  $('f-correo').hidden = false;
});

// ---------------------------------------------------------------------------
// Carga de datos (solo funciona si es_admin(); lo garantiza RLS en la base)
// ---------------------------------------------------------------------------
async function traerTodo(tabla, columnas) {
  const filas = [];
  const paso = 1000;
  for (let desde = 0; ; desde += paso) {
    const { data, error: e } = await insforge.database
      .from(tabla).select(columnas).order('id', { ascending: true }).range(desde, desde + paso - 1);
    if (e) throw new Error(`${tabla}: ${e.message}`);
    filas.push(...data);
    if (data.length < paso) break;
  }
  return filas;
}

async function cargar() {
  const btn = $('recargar');
  btn.disabled = true;
  error($('error-panel'), '');
  try {
    const [visitas, respuestas, registros, admins] = await Promise.all([
      traerTodo('visitas', 'id,creado,origen,dispositivo,version'),
      traerTodo('respuestas', 'id,creado,origen,interes,compraria,expectativas,comentario,temporada,lugares,version'),
      traerTodo('registros', 'id,creado,origen,nombre,correo,ciudad,edad,rango_edad,version'),
      insforge.database.from('admins').select('correo,agregado_por,creado').order('creado').then((r) => {
        if (r.error) throw new Error(r.error.message);
        return r.data;
      }),
    ]);
    Object.assign(datos, { visitas, respuestas, registros, admins });
    $('actualizado').textContent = `Actualizado ${new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}`;
    pintar();
  } catch (e) {
    error($('error-panel'), `No se pudieron cargar los datos: ${e.message}`);
  } finally {
    btn.disabled = false;
  }
}
$('recargar').addEventListener('click', () => (import.meta.env.DEV && usuario?.email === 'demo@local' ? pintar() : cargar()));

// ---------------------------------------------------------------------------
// Filtros
// ---------------------------------------------------------------------------
const selCanal = $('f-canal');
selCanal.innerHTML = `<option value="todos">Todos los canales</option>${Object.entries(ORIGENES)
  .map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}`;
selCanal.addEventListener('change', () => { estado.canal = selCanal.value; pintar(); });
const selVersion = $('f-version');
selVersion.innerHTML = `<option value="todas">v1 y v2</option>${Object.entries(VERSIONES)
  .map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}`;
selVersion.addEventListener('change', () => { estado.version = selVersion.value; pintar(); });
$('f-pruebas').addEventListener('change', (e) => { estado.pruebas = e.target.checked; pintar(); });
$('buscar').addEventListener('input', (e) => { estado.buscar = e.target.value.trim().toLowerCase(); pintarRegistros(filtrados()); });

function pasaFiltro(r) {
  if (!estado.pruebas && r.origen === 'prueba') return false;
  if (estado.canal !== 'todos' && r.origen !== estado.canal) return false;
  if (estado.version !== 'todas' && ver(r) !== estado.version) return false;
  return true;
}
function filtrados() {
  return {
    visitas: datos.visitas.filter(pasaFiltro),
    respuestas: datos.respuestas.filter(pasaFiltro),
    registros: datos.registros.filter(pasaFiltro),
  };
}

// ---------------------------------------------------------------------------
// Cálculos
// ---------------------------------------------------------------------------
function resumen(f) {
  const V = f.visitas.length;
  const R = f.respuestas.length;
  const G = f.registros.length;
  const suma = f.respuestas.reduce((s, r) => s + r.interes, 0);
  const alto = f.respuestas.filter((r) => r.interes >= 4).length;
  const si = f.respuestas.filter((r) => r.compraria === 'si').length;
  const talvez = f.respuestas.filter((r) => r.compraria === 'tal_vez').length;
  return {
    V, R, G,
    tasaRespuesta: div(R, V),
    tasaRegistro: div(G, V),
    interesProm: div(suma, R),
    interesAlto: div(alto, R),
    compraria: div(si, R),
    talvez: div(talvez, R),
  };
}

function porCanal(f) {
  const canales = Object.keys(ORIGENES).filter((c) => estado.pruebas || c !== 'prueba');
  return canales.map((c) => {
    const v = f.visitas.filter((r) => r.origen === c).length;
    const rs = f.respuestas.filter((r) => r.origen === c);
    const g = f.registros.filter((r) => r.origen === c).length;
    return {
      canal: c,
      nombre: ORIGENES[c],
      visitas: v,
      respuestas: rs.length,
      registros: g,
      tasaRespuesta: div(rs.length, v),
      tasaRegistro: div(g, v),
      interesProm: div(rs.reduce((s, r) => s + r.interes, 0), rs.length),
    };
  });
}

// Mismo cálculo que por canal, pero separando v1, v2 y "sin dato".
function porVersion(f) {
  return Object.keys(VERSIONES).map((k) => {
    const v = f.visitas.filter((r) => ver(r) === k).length;
    const rs = f.respuestas.filter((r) => ver(r) === k);
    const g = f.registros.filter((r) => ver(r) === k).length;
    return {
      clave: k,
      nombre: VERSIONES[k],
      visitas: v,
      respuestas: rs.length,
      registros: g,
      tasaRespuesta: div(rs.length, v),
      tasaRegistro: div(g, v),
      interesProm: div(rs.reduce((s, r) => s + r.interes, 0), rs.length),
    };
  }).filter((x) => x.clave !== 'sin' || x.visitas || x.respuestas || x.registros);
}

function contar(lista, catalogo, campo, multiple) {
  const n = Object.fromEntries(Object.keys(catalogo).map((k) => [k, 0]));
  lista.forEach((r) => {
    const v = r[campo];
    if (multiple) (v || []).forEach((x) => { if (x in n) n[x] += 1; });
    else if (v in n) n[v] += 1;
  });
  return n;
}

function porDia(f) {
  const todos = [...f.visitas, ...f.respuestas, ...f.registros].map((r) => new Date(r.creado));
  if (!todos.length) return [];
  const min = new Date(Math.min(...todos));
  const max = new Date(Math.max(...todos));
  const dias = [];
  for (let d = new Date(min.getFullYear(), min.getMonth(), min.getDate()); d <= max; d.setDate(d.getDate() + 1)) {
    dias.push({ clave: claveDia(d), fecha: new Date(d), visitas: 0, respuestas: 0, registros: 0 });
  }
  const idx = Object.fromEntries(dias.map((d, i) => [d.clave, i]));
  for (const t of ['visitas', 'respuestas', 'registros']) {
    f[t].forEach((r) => { const i = idx[claveDia(new Date(r.creado))]; if (i !== undefined) dias[i][t] += 1; });
  }
  return dias;
}

// ---------------------------------------------------------------------------
// Pintar
// ---------------------------------------------------------------------------
function pintar() {
  const f = filtrados();
  const s = resumen(f);
  pintarKpis(s);
  pintarMeta(s);
  pintarGraficas(f, s);
  pintarTablaCanal(porCanal(f));
  pintarTablaVersion(porVersion(f));
  pintarRegistros(f);
  pintarComentarios(f);
  pintarAdmins();
}

function pintarKpis(s) {
  const tarjetas = [
    { et: 'Visitas', val: nf.format(s.V), det: 'personas que abrieron la página' },
    { et: 'Respuestas', val: nf.format(s.R), det: `${pct(s.tasaRespuesta)} de las visitas` },
    { et: 'Registros', val: nf.format(s.G), det: 'dejaron su correo' },
    { et: 'Tasa de registro', val: pct(s.tasaRegistro), det: 'registros ÷ visitas · indicador clave', destacado: true },
    { et: 'Interés promedio', val: Number.isFinite(s.interesProm) ? s.interesProm.toFixed(2) : '—', det: 'en escala de 1 a 5' },
    { et: 'Interés alto', val: pct(s.interesAlto, 0), det: 'contestaron 4 o 5' },
    { et: 'Lo comprarían', val: pct(s.compraria, 0), det: `dijeron "Sí" · ${pct(s.talvez, 0)} "Tal vez"` },
  ];
  $('kpis').innerHTML = tarjetas.map((t) => `
    <div class="kpi${t.destacado ? ' destacado' : ''}">
      <div class="k-et">${t.et}</div>
      <div class="k-val">${t.val}</div>
      <div class="k-det">${esc(t.det)}</div>
    </div>`).join('');
}

function pintarMeta(s) {
  const avance = Math.min(1, s.R / META);
  $('meta').innerHTML = `
    <div class="meta-fila"><span>Meta de participación: <b>${META}+ personas</b> que contesten</span>
    <span><b>${nf.format(s.R)}</b> de ${META} · ${pct(s.R / META, 0)}</span></div>
    <div class="pista" role="progressbar" aria-valuemin="0" aria-valuemax="${META}" aria-valuenow="${s.R}"><span style="width:${(avance * 100).toFixed(1)}%"></span></div>`;
}

// Etiquetas de valor en la punta de cada barra (texto en color de texto, no de la serie).
const etiquetasPlugin = {
  id: 'etiquetas',
  afterDatasetsDraw(chart, _args, opts) {
    if (!opts?.formato) return;
    const { ctx } = chart;
    const horizontal = chart.options.indexAxis === 'y';
    ctx.save();
    ctx.fillStyle = css('--texto-2');
    ctx.font = '500 12px Roboto, system-ui, sans-serif';
    chart.getDatasetMeta(0).data.forEach((bar, i) => {
      const v = chart.data.datasets[0].data[i];
      if (v === null || v === undefined || Number.isNaN(v)) return;
      const txt = opts.formato(v, i);
      if (horizontal) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, bar.x + 6, bar.y);
      } else {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(txt, bar.x, bar.y - 4);
      }
    });
    ctx.restore();
  },
};

function base() {
  const texto = css('--texto-3');
  const rejilla = css('--rejilla');
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 250 },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: css('--superficie'),
        titleColor: css('--texto'),
        bodyColor: css('--texto-2'),
        borderColor: css('--borde'),
        borderWidth: 1,
        padding: 10,
        cornerRadius: 4,
        displayColors: true,
        boxPadding: 4,
        titleFont: { family: 'Roboto', weight: '600' },
        bodyFont: { family: 'Roboto' },
      },
    },
    scales: {
      x: { grid: { color: rejilla, drawTicks: false }, border: { display: false }, ticks: { color: texto, font: { family: 'Roboto', size: 12 }, padding: 6 } },
      y: { grid: { color: rejilla, drawTicks: false }, border: { display: false }, ticks: { color: texto, font: { family: 'Roboto', size: 12 }, padding: 6 } },
    },
  };
}

function barras(id, etiquetas, valores, { horizontal = true, formato, tooltip, max, porcentaje = false } = {}) {
  graficas[id]?.destroy();
  const lienzo = $(id);
  const caja = lienzo.parentElement;
  caja.querySelector('.vacio')?.remove();
  const hayDatos = valores.some((v) => Number.isFinite(v) && v > 0);
  lienzo.hidden = !hayDatos;
  if (!hayDatos) {
    caja.insertAdjacentHTML('beforeend', '<div class="vacio">Todavía no hay datos para esta gráfica.</div>');
    return;
  }
  const o = base();
  o.indexAxis = horizontal ? 'y' : 'x';
  const valorEje = horizontal ? 'x' : 'y';
  const catEje = horizontal ? 'y' : 'x';
  o.scales[catEje].grid.display = false;
  o.scales[valorEje].beginAtZero = true;
  if (max !== undefined) o.scales[valorEje].max = max;
  if (porcentaje) {
    o.scales[valorEje].ticks.callback = (v) => `${Math.round(v * 100)}%`;
    o.scales[valorEje].ticks.maxTicksLimit = 6;
  } else {
    o.scales[valorEje].ticks.precision = 0;
  }
  // Deja aire para la etiqueta de la punta.
  if (horizontal) o.layout = { padding: { right: 56 } };
  else o.layout = { padding: { top: 18 } };
  o.plugins.etiquetas = { formato };
  if (tooltip) o.plugins.tooltip.callbacks = { label: (c) => tooltip(c.dataIndex, c.raw) };
  graficas[id] = new Chart(lienzo, {
    type: 'bar',
    data: {
      labels: etiquetas,
      datasets: [{
        data: valores,
        backgroundColor: css('--serie'),
        hoverBackgroundColor: css('--serie'),
        borderRadius: 4,
        borderSkipped: 'start',
        maxBarThickness: 24,
        categoryPercentage: 0.75,
        barPercentage: 0.9,
      }],
    },
    options: o,
    plugins: [etiquetasPlugin],
  });
}

function pintarGraficas(f, s) {
  const R = f.respuestas.length;

  barras('g-embudo', ['Visitas', 'Respuestas', 'Registros'], [s.V, s.R, s.G], {
    formato: (v, i) => (i === 0 ? nf.format(v) : `${nf.format(v)} · ${pct(div(v, s.V), 0)}`),
    tooltip: (i, v) => [`${nf.format(v)} personas`, i ? `${pct(div(v, s.V))} de las visitas` : ''].filter(Boolean),
  });

  const canales = porCanal(f).filter((c) => c.visitas > 0 || c.registros > 0);
  barras('g-canal', canales.map((c) => c.nombre), canales.map((c) => (Number.isFinite(c.tasaRegistro) ? c.tasaRegistro : 0)), {
    porcentaje: true,
    formato: (v) => pct(v),
    tooltip: (i) => {
      const c = canales[i];
      return [`Tasa de registro: ${pct(c.tasaRegistro)}`, `${nf.format(c.registros)} registros de ${nf.format(c.visitas)} visitas`];
    },
  });

  const versiones = porVersion(f).filter((v) => v.visitas > 0 || v.registros > 0);
  barras('g-version', versiones.map((v) => v.nombre), versiones.map((v) => (Number.isFinite(v.tasaRegistro) ? v.tasaRegistro : 0)), {
    porcentaje: true,
    formato: (v) => pct(v),
    tooltip: (i) => {
      const v = versiones[i];
      return [`Tasa de registro: ${pct(v.tasaRegistro)}`, `${nf.format(v.registros)} registros de ${nf.format(v.visitas)} visitas`];
    },
  });

  const interes = contar(f.respuestas, INTERES, 'interes', false);
  barras('g-interes', Object.keys(INTERES).map((k) => `${k} · ${INTERES[k]}`), Object.values(interes), {
    horizontal: false,
    formato: (v) => nf.format(v),
    tooltip: (i, v) => [`${nf.format(v)} respuestas`, `${pct(div(v, R))} del total`],
  });

  const compra = contar(f.respuestas, COMPRARIA, 'compraria', false);
  barras('g-compraria', Object.values(COMPRARIA), Object.values(compra).map((v) => div(v, R)), {
    porcentaje: true,
    max: 1,
    formato: (v) => pct(v, 0),
    tooltip: (i) => { const v = Object.values(compra)[i]; return [`${nf.format(v)} respuestas`, `${pct(div(v, R))} del total`]; },
  });

  const ordenar = (conteo, catalogo) => Object.entries(conteo).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k, v, nombre: catalogo[k] }));

  const exp = ordenar(contar(f.respuestas, EXPECTATIVAS, 'expectativas', true), EXPECTATIVAS);
  barras('g-expectativas', exp.map((e) => e.nombre), exp.map((e) => div(e.v, R)), {
    porcentaje: true,
    max: 1,
    formato: (v) => pct(v, 0),
    tooltip: (i) => [`${nf.format(exp[i].v)} respuestas`, `${pct(div(exp[i].v, R))} del total`],
  });

  const lug = ordenar(contar(f.respuestas, LUGARES, 'lugares', true), LUGARES);
  barras('g-lugares', lug.map((e) => e.nombre), lug.map((e) => div(e.v, R)), {
    porcentaje: true,
    max: 1,
    formato: (v) => pct(v, 0),
    tooltip: (i) => [`${nf.format(lug[i].v)} respuestas`, `${pct(div(lug[i].v, R))} del total`],
  });

  const temp = contar(f.respuestas, TEMPORADAS, 'temporada', false);
  const conTemp = Object.values(temp).reduce((a, b) => a + b, 0);
  barras('g-temporada', Object.values(TEMPORADAS), Object.values(temp), {
    formato: (v) => `${nf.format(v)} · ${pct(div(v, conTemp), 0)}`,
    tooltip: (i, v) => [`${nf.format(v)} respuestas`, `${pct(div(v, conTemp))} de quienes eligieron temporada`],
  });

  pintarLinea(f);
}

function pintarLinea(f) {
  const id = 'g-dia';
  graficas[id]?.destroy();
  const lienzo = $(id);
  const caja = lienzo.parentElement;
  caja.querySelector('.vacio')?.remove();
  const dias = porDia(f);
  const series = [
    { clave: 'visitas', nombre: 'Visitas', color: css('--s-visitas') },
    { clave: 'respuestas', nombre: 'Respuestas', color: css('--s-respuestas') },
    { clave: 'registros', nombre: 'Registros', color: css('--s-registros') },
  ];
  $('leyenda-dia').innerHTML = series.map((s) => `<span><i style="background:${s.color}"></i>${s.nombre}</span>`).join('');
  lienzo.hidden = !dias.length;
  if (!dias.length) {
    caja.insertAdjacentHTML('beforeend', '<div class="vacio">Todavía no hay actividad.</div>');
    return;
  }
  const o = base();
  o.interaction = { mode: 'index', intersect: false };
  o.scales.x.grid.display = false;
  o.scales.y.beginAtZero = true;
  o.scales.y.ticks.precision = 0;
  o.plugins.tooltip.callbacks = {
    title: (items) => fechaCorta.format(dias[items[0].dataIndex].fecha),
    label: (c) => ` ${c.dataset.label}: ${nf.format(c.raw)}`,
  };
  const superficie = css('--superficie');
  graficas[id] = new Chart(lienzo, {
    type: 'line',
    data: {
      labels: dias.map((d) => fechaCorta.format(d.fecha)),
      datasets: series.map((s) => ({
        label: s.nombre,
        data: dias.map((d) => d[s.clave]),
        borderColor: s.color,
        backgroundColor: s.color,
        borderWidth: 2,
        borderJoinStyle: 'round',
        borderCapStyle: 'round',
        pointRadius: dias.length > 31 ? 0 : 4,
        pointHoverRadius: 6,
        pointBorderColor: superficie,
        pointBorderWidth: 2,
        pointHitRadius: 12,
        tension: 0,
      })),
    },
    options: o,
  });
}

// Crosshair vertical para la gráfica de línea.
Chart.register({
  id: 'cruz',
  afterDraw(chart) {
    if (chart.config.type !== 'line') return;
    const act = chart.tooltip?.getActiveElements?.() || [];
    if (!act.length) return;
    const { ctx, chartArea } = chart;
    const x = act[0].element.x;
    ctx.save();
    ctx.strokeStyle = css('--borde');
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, chartArea.top);
    ctx.lineTo(x, chartArea.bottom);
    ctx.stroke();
    ctx.restore();
  },
});

function pintarTablaCanal(filas) {
  const t = $('t-canal');
  const visibles = filas.filter((c) => c.visitas || c.respuestas || c.registros);
  t.innerHTML = `<thead><tr><th>Canal</th><th class="num">Visitas</th><th class="num">Respuestas</th><th class="num">Registros</th><th class="num">Tasa de registro</th><th class="num">Interés prom.</th></tr></thead>
  <tbody>${visibles.length ? visibles.map((c) => `<tr>
    <td>${esc(c.nombre)}</td><td class="num">${nf.format(c.visitas)}</td><td class="num">${nf.format(c.respuestas)}</td>
    <td class="num">${nf.format(c.registros)}</td><td class="num">${pct(c.tasaRegistro)}</td>
    <td class="num">${Number.isFinite(c.interesProm) ? c.interesProm.toFixed(2) : '—'}</td></tr>`).join('')
    : '<tr><td colspan="6" class="vacia">Sin datos todavía.</td></tr>'}</tbody>`;
}

function pintarTablaVersion(filas) {
  $('t-version').innerHTML = `<thead><tr><th>Versión</th><th class="num">Visitas</th><th class="num">Respuestas</th><th class="num">Registros</th><th class="num">Tasa resp.</th><th class="num">Tasa registro</th><th class="num">Interés</th></tr></thead>
  <tbody>${filas.map((v) => `<tr>
    <td class="nowrap">${esc(v.nombre)}</td><td class="num">${nf.format(v.visitas)}</td><td class="num">${nf.format(v.respuestas)}</td>
    <td class="num">${nf.format(v.registros)}</td><td class="num">${pct(v.tasaRespuesta)}</td><td class="num">${pct(v.tasaRegistro)}</td>
    <td class="num">${Number.isFinite(v.interesProm) ? v.interesProm.toFixed(2) : '—'}</td></tr>`).join('')}</tbody>`;
}

function pintarRegistros(f) {
  const q = estado.buscar;
  const lista = [...f.registros].sort(masReciente).filter((r) => !q
    || [r.nombre, r.correo, r.ciudad].some((x) => (x || '').toLowerCase().includes(q)));
  $('registros-sub').textContent = `${nf.format(f.registros.length)} en total${q ? ` · ${nf.format(lista.length)} coinciden` : ''} · más recientes primero`;
  $('t-registros').innerHTML = `<thead><tr><th>Fecha</th><th>Nombre</th><th>Correo</th><th>Ciudad</th><th class="num">Edad</th><th>Rango</th><th>Canal</th><th>Versión</th></tr></thead>
  <tbody>${lista.length ? lista.map((r) => `<tr>
    <td class="nowrap">${esc(fechaHora.format(new Date(r.creado)))}</td><td>${esc(r.nombre)}</td>
    <td><a href="mailto:${esc(r.correo)}">${esc(r.correo)}</a></td><td>${esc(r.ciudad || '—')}</td>
    <td class="num">${esc(r.edad ?? '—')}</td><td class="nowrap">${esc(r.rango_edad || '—')}</td><td class="nowrap">${esc(ORIGENES[r.origen] || r.origen)}</td><td class="nowrap">${esc(VERSIONES[ver(r)])}</td></tr>`).join('')
    : `<tr><td colspan="8" class="vacia">${q ? 'Ningún registro coincide con la búsqueda.' : 'Todavía no hay registros.'}</td></tr>`}</tbody>`;
}

function pintarComentarios(f) {
  const lista = [...f.respuestas].sort(masReciente).filter((r) => r.comentario);
  $('t-comentarios').innerHTML = `<thead><tr><th>Fecha</th><th class="num">Interés</th><th>¿Lo compraría?</th><th>Comentario</th><th>Canal</th><th>Versión</th></tr></thead>
  <tbody>${lista.length ? lista.map((r) => `<tr>
    <td class="nowrap">${esc(fechaHora.format(new Date(r.creado)))}</td><td class="num">${r.interes}</td>
    <td>${esc(COMPRARIA[r.compraria])}</td><td class="texto">${esc(r.comentario)}</td>
    <td class="nowrap">${esc(ORIGENES[r.origen] || r.origen)}</td><td class="nowrap">${esc(VERSIONES[ver(r)])}</td></tr>`).join('')
    : '<tr><td colspan="6" class="vacia">Todavía no hay comentarios.</td></tr>'}</tbody>`;
}

// ---------------------------------------------------------------------------
// Accesos (lista de administradores)
// ---------------------------------------------------------------------------
function pintarAdmins() {
  const yo = (usuario?.email || '').toLowerCase();
  $('l-admins').innerHTML = datos.admins.map((a) => `<li>
    <span>${esc(a.correo)}${a.correo === yo ? ' <small>(tú)</small>' : ''}<br><small>Agregado por ${esc(a.agregado_por || '—')}</small></span>
    ${a.correo === yo ? '' : `<button type="button" data-quitar="${esc(a.correo)}">Quitar acceso</button>`}
  </li>`).join('');
}

$('l-admins').addEventListener('click', async (e) => {
  const correo = e.target.dataset?.quitar;
  if (!correo) return;
  if (!confirm(`¿Quitar el acceso de ${correo} al panel?`)) return;
  const { error: err } = await insforge.database.from('admins').delete().eq('correo', correo);
  if (err) { error($('error-admin'), `No se pudo quitar: ${err.message}`); return; }
  datos.admins = datos.admins.filter((a) => a.correo !== correo);
  pintarAdmins();
});

$('f-admin').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const correo = f.correo.value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) { error($('error-admin'), 'Escribe un correo válido.'); return; }
  error($('error-admin'), '');
  const { error: err } = await insforge.database.from('admins').insert([{ correo }]);
  if (err) {
    error($('error-admin'), err.code === '23505' ? 'Ese correo ya tiene acceso.' : `No se pudo agregar: ${err.message}`);
    return;
  }
  f.reset();
  const r = await insforge.database.from('admins').select('correo,agregado_por,creado').order('creado');
  if (!r.error) datos.admins = r.data;
  pintarAdmins();
});

// ---------------------------------------------------------------------------
// Excel
// ---------------------------------------------------------------------------
// Fecha local -> número de serie de Excel (respeta la hora local, sin desfase UTC).
function serialExcel(iso) {
  const d = new Date(iso);
  const utc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds());
  return (utc - Date.UTC(1899, 11, 30)) / 86400000;
}
const celFecha = (iso) => ({ t: 'n', v: serialExcel(iso), z: 'yyyy-mm-dd hh:mm' });
const celPct = (x) => (Number.isFinite(x) ? { t: 'n', v: x, z: '0.0%' } : '');
const celNum = (x, z = '0.00') => (Number.isFinite(x) ? { t: 'n', v: x, z } : '');

$('excel').addEventListener('click', async () => {
  const btn = $('excel');
  btn.disabled = true;
  try {
    const XLSX = await import('xlsx');
    const f = filtrados();
    const s = resumen(f);
    const canales = porCanal(f);
    const ahora = new Date();
    const filtro = `${estado.canal === 'todos' ? 'Todos los canales' : ORIGENES[estado.canal]} · ${estado.version === 'todas' ? 'v1 y v2' : VERSIONES[estado.version]} · ${estado.pruebas ? 'incluye pruebas' : 'sin pruebas'}`;
    const versiones = porVersion(f);

    const aoaResumen = [
      ['Red Bull sabor mora azul · Resultados del experimento (landing page)'],
      ['Generado', celFecha(ahora.toISOString())],
      ['Filtro', filtro],
      [],
      ['Métrica', 'Valor'],
      ['Visitas', s.V],
      ['Respuestas', s.R],
      ['Registros', s.G],
      ['Tasa de respuesta (respuestas ÷ visitas)', celPct(s.tasaRespuesta)],
      ['Tasa de registro (registros ÷ visitas)', celPct(s.tasaRegistro)],
      ['Interés promedio (1–5)', celNum(s.interesProm)],
      ['% interés alto (4 o 5)', celPct(s.interesAlto)],
      ['% que lo compraría (Sí)', celPct(s.compraria)],
      ['% que tal vez lo compraría', celPct(s.talvez)],
      [`Avance hacia la meta (${META} respuestas)`, celPct(s.R / META)],
      [],
      ['Canal', 'Visitas', 'Respuestas', 'Registros', 'Tasa de respuesta', 'Tasa de registro', 'Interés promedio'],
      ...canales.map((c) => [c.nombre, c.visitas, c.respuestas, c.registros, celPct(c.tasaRespuesta), celPct(c.tasaRegistro), celNum(c.interesProm)]),
      [],
      ['Versión de la página', 'Visitas', 'Respuestas', 'Registros', 'Tasa de respuesta', 'Tasa de registro', 'Interés promedio'],
      ...versiones.map((v) => [v.nombre, v.visitas, v.respuestas, v.registros, celPct(v.tasaRespuesta), celPct(v.tasaRegistro), celNum(v.interesProm)]),
    ];
    const wsResumen = XLSX.utils.aoa_to_sheet(aoaResumen);
    wsResumen['!cols'] = [{ wch: 44 }, { wch: 18 }, { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 16 }, { wch: 16 }];

    const aoaRegistros = [
      ['Fecha', 'Nombre', 'Correo', 'Ciudad', 'Edad', 'Rango de edad', 'Canal', 'Versión'],
      ...f.registros.map((r) => [celFecha(r.creado), r.nombre, r.correo, r.ciudad || '', r.edad ?? '', r.rango_edad || '', ORIGENES[r.origen] || r.origen, VERSIONES[ver(r)]]),
    ];
    const wsRegistros = XLSX.utils.aoa_to_sheet(aoaRegistros);
    wsRegistros['!cols'] = [{ wch: 17 }, { wch: 26 }, { wch: 32 }, { wch: 18 }, { wch: 6 }, { wch: 13 }, { wch: 20 }, { wch: 22 }];

    const lista = (arr, cat) => (arr || []).map((k) => cat[k] || k).join('; ');
    const aoaRespuestas = [
      ['Fecha', 'Canal', 'Interés (1–5)', '¿Lo compraría?', 'Qué espera', 'Comentario', 'Temporada', 'Dónde le gustaría encontrarlo', 'Versión'],
      ...f.respuestas.map((r) => [
        celFecha(r.creado), ORIGENES[r.origen] || r.origen, r.interes, COMPRARIA[r.compraria] || r.compraria,
        lista(r.expectativas, EXPECTATIVAS), r.comentario || '', TEMPORADAS[r.temporada] || '', lista(r.lugares, LUGARES), VERSIONES[ver(r)],
      ]),
    ];
    const wsRespuestas = XLSX.utils.aoa_to_sheet(aoaRespuestas);
    wsRespuestas['!cols'] = [{ wch: 17 }, { wch: 20 }, { wch: 12 }, { wch: 14 }, { wch: 50 }, { wch: 50 }, { wch: 12 }, { wch: 50 }, { wch: 22 }];

    const aoaVisitas = [
      ['Fecha', 'Canal', 'Dispositivo', 'Versión'],
      ...f.visitas.map((r) => [celFecha(r.creado), ORIGENES[r.origen] || r.origen, r.dispositivo === 'movil' ? 'Móvil' : r.dispositivo === 'escritorio' ? 'Escritorio' : '', VERSIONES[ver(r)]]),
    ];
    const wsVisitas = XLSX.utils.aoa_to_sheet(aoaVisitas);
    wsVisitas['!cols'] = [{ wch: 17 }, { wch: 20 }, { wch: 12 }, { wch: 22 }];

    const aoaDia = [['Día', 'Visitas', 'Respuestas', 'Registros'], ...porDia(f).map((d) => [claveDia(d.fecha), d.visitas, d.respuestas, d.registros])];
    const wsDia = XLSX.utils.aoa_to_sheet(aoaDia);
    wsDia['!cols'] = [{ wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 10 }];

    for (const ws of [wsRegistros, wsRespuestas, wsVisitas, wsDia]) ws['!autofilter'] = { ref: ws['!ref'] };

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen');
    XLSX.utils.book_append_sheet(wb, wsRegistros, 'Registros');
    XLSX.utils.book_append_sheet(wb, wsRespuestas, 'Respuestas');
    XLSX.utils.book_append_sheet(wb, wsVisitas, 'Visitas');
    XLSX.utils.book_append_sheet(wb, wsDia, 'Por día');
    XLSX.writeFile(wb, `mora-azul-resultados-${claveDia(ahora)}.xlsx`, { compression: true });
  } catch (e) {
    error($('error-panel'), `No se pudo generar el Excel: ${e.message}`);
  } finally {
    btn.disabled = false;
  }
});

// Repintar si cambia el modo claro/oscuro del sistema.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!$('v-panel').hidden) pintar(); });

// ---------------------------------------------------------------------------
// Datos ficticios (solo en desarrollo local con ?demo=1)
// ---------------------------------------------------------------------------
function generarDemo() {
  let semilla = 7;
  const azar = () => { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; };
  const elegir = (arr) => arr[Math.floor(azar() * arr.length)];
  const canales = ['grupos', 'campus', 'campus', 'life', 'evento', 'compartido', 'directo'];
  const visitas = []; const respuestas = []; const registros = [];
  const inicio = Date.now() - 9 * 86400000;
  for (let i = 0; i < 260; i += 1) {
    const creado = new Date(inicio + azar() * 9 * 86400000).toISOString();
    const origen = elegir(canales);
    const version = azar() < 0.55 ? 'v1' : 'v2';
    visitas.push({ id: i, creado, origen, version, dispositivo: azar() < 0.85 ? 'movil' : 'escritorio' });
    if (azar() < 0.62) {
      const interes = Math.min(5, Math.max(1, Math.round(3.4 + (azar() - 0.4) * 3)));
      respuestas.push({
        id: i, creado, origen, version, interes,
        compraria: interes >= 4 ? elegir(['si', 'si', 'tal_vez']) : elegir(['tal_vez', 'no', 'no']),
        expectativas: Object.keys(EXPECTATIVAS).filter(() => azar() < 0.4),
        comentario: azar() < 0.15 ? elegir(['Que sea sin azúcar porfa', 'Me encantaría probarlo en el gym', 'Ojalá no sea muy dulce', '¿En lata grande?']) : null,
        temporada: azar() < 0.8 ? elegir(['primavera', 'verano', 'verano', 'otono', 'invierno', 'todo_el_ano']) : null,
        lugares: Object.keys(LUGARES).filter(() => azar() < 0.35),
      });
      if (azar() < 0.38) {
        registros.push({ id: i, creado, origen, version, nombre: `Persona ${i}`, correo: `persona${i}@ejemplo.com`, ciudad: elegir(['Monterrey', 'San Pedro', 'Guadalupe', '']), edad: 18 + Math.floor(azar() * 7) });
      }
    }
  }
  return { visitas, respuestas, registros, admins: [{ correo: 'demo@local', agregado_por: 'configuracion inicial', creado: new Date().toISOString() }] };
}

iniciar();
