# Contexto del proyecto — Red Bull sabor mora azul

> Documento de traspaso. Pégalo como `CLAUDE.md` o `CONTEXTO.md` en la carpeta del
> proyecto en Claude Code para que el asistente retome desde aquí.

---

## 1. Qué es el proyecto

Reto académico del Tec (Equipo 1) con **Red Bull** como socio formador: proponer y
validar un **nuevo sabor mora azul** en edición limitada.

- **Equipo:** 5 integrantes.
- **Target:** estudiantes universitarios de 18 a 24 años.
- **Método:** pretotipado. El pretotipo elegido es una **landing page** (fake door)
  que mide interés antes de producir nada.
- **Indicador clave:** **tasa de registro** = registros ÷ visitas a la landing page.
- **Meta de participación:** 100+ personas como mínimo.

### Cambio importante de dirección
La maestra recomendó pasar de **sabor mora** a **sabor mora azul**
(un sabor que ya fue lanzado y probado en el mercado, para evitar problemas de
formulación y producción). La presentación ya está actualizada a mora azul;
esa slide de retroalimentación **se eliminó** del deck.

---

## 2. Estado actual de los entregables

### A. Presentación (10 slides, archivo `Red_Bull_sabor_mora_landing.pptx`)

| # | Slide | Notas |
|---|---|---|
| 1 | Portada | "Red Bull sabor mora azul: validación de una nueva propuesta" + nombres del equipo |
| 2 | Experimento: landing page | Hipótesis, qué se muestra, qué se mide, objetivo |
| 3 | ¿Dónde y con quién lo probamos? | 3 tarjetas (grupos estudiantiles, campus, clases LiFE) + meta 100+ |
| 4 | ¿Cómo sería el experimento? | 4 pasos + mockup + QR |
| 5 | Qué preguntaremos y qué observaremos | 3 preguntas + embudo visitas/respuestas/interés + tasa de registro |
| 6 | ¿Qué esperamos aprender? | 3 aprendizajes + resultado esperado |
| 7 | Temporalidad: ¿cuándo lanzarlo? | Gráfica por mes, pico abr–may, línea de tiempo de 4 fases |
| 8 | Marketing: distribución | "Cerca del campus, fuera de él" + diagrama de tiendas |
| 9 | Marketing: eventos y festivales | Donde Red Bull ya está presente, 0 acuerdos nuevos |
| 10 | Gracias | |

**Pendiente en el deck:** las slides 7 y 9 todavía dicen "sabor mora" en algunos
títulos y textos; falta homologar todo a "mora azul".

### B. Landing page + panel de administrador (PUBLICADOS)

> Se reconstruyó el 17-nov-2026: el `index.html` + `Codigo.gs` originales (Apps Script)
> nunca llegaron a esta Mac. Ya **no se usa Google Sheets**: todo vive en InsForge.

| Qué | URL |
|---|---|
| Landing (pública) | https://moraazul.insforge.site |
| Panel de administrador | https://moraazul.insforge.site/admin |
| Proyecto InsForge | `mora-azul-landing` (id `da2670b5-…`, región us-east, plan gratis) |

**Arquitectura:** Vite (vanilla JS, multipágina) → hosting de InsForge (Vercel).
Base de datos Postgres de InsForge. Carpeta: `~/Documents/RedBull-mora-azul`.

- `index.html` + `src/landing.js` + `src/landing.css`: landing de 3 pasos
  (opinión anónima → registro opcional → compartir). Inserta con `fetch` a la API REST
  usando la anon key (`Prefer: return=minimal`).
- `admin/index.html` + `src/admin.js` + `src/admin.css`: panel. Login **sin contraseña**
  con código de 6 dígitos por correo (`signInWithOtp` / `verifyOtp`). KPIs, 8 gráficas
  (Chart.js), tabla de registros con buscador, comentarios, gestión de accesos y botón
  **Descargar Excel** (SheetJS: hojas Resumen, Registros, Respuestas, Visitas, Por día).
  En local, `/admin/?demo=1` muestra datos ficticios (solo en `npm run dev`).
- `src/catalogo.js`: claves de opciones; deben coincidir con los `CHECK` de la migración.
- `migrations/…_esquema-landing.sql`: tablas `visitas`, `respuestas`, `registros`, `admins`
  + función `es_admin()` + RLS. **El público solo puede INSERTAR; solo los correos en
  `admins` (con correo verificado) pueden LEER.** `registros` no guarda el id de visitante
  para que la opinión siga siendo anónima.
- `?src=` canales válidos: `grupos`, `campus`, `life`, `evento`, `compartido`, `directo`,
  `prueba`. Se guarda el **primer** canal por navegador. `prueba` se oculta en el panel
  por defecto (casilla "Incluir pruebas"): úsalo para probar sin ensuciar datos.
- `?reset=1` borra el `localStorage` para volver a contestar desde el mismo teléfono.
- Aviso de proyecto académico arriba y en el pie. **No quitar.**
- Las fotos de zarzamora se reemplazaron en la landing por moras azules (arándanos) en SVG.

**Admins:** al inicio solo el correo del responsable del proyecto. Se agregan más desde la sección
*Accesos* del panel (o `insert into public.admins (correo) values ('...')`).

**Redesplegar:** `npm run build` (verificar) y luego
`npx -y @insforge/cli deployments deploy .` (las env vars `VITE_INSFORGE_*` ya están guardadas).

**Ojo, plan gratis:** InsForge pausa proyectos gratis tras ~1 semana sin actividad. Si se
pausa, la landing carga pero no guarda; se reactiva con `npx -y @insforge/cli projects restore`.

### B2. Versión 2 (Next.js + 3D) — URL aparte

| Qué | URL |
|---|---|
| Landing v2 | https://moraazul-v2.insforge.site |
| Proyecto InsForge de hosting | `mora-azul-v2` (solo frontend) |

- Carpeta `v2/`: Next.js 16 (App Router) + Tailwind 4 + React Three Fiber/drei + GSAP
  ScrollTrigger + Framer Motion + Lenis. **Guarda en la MISMA base** que la v1 (proyecto
  `mora-azul-landing`) vía `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_API_KEY`, así que el panel
  `/admin` de la v1 ve todo junto.
- Lata 3D procedural (`v2/src/components/escena/`): etiqueta dibujada en canvas (sin logo
  de Red Bull), gotas de condensación como normal map, aluminio cepillado, moras y
  zarzamoras en órbita, listón de jugo, niebla, brillo (bloom). Sin profundidad de campo:
  el postproceso DoF volvía opaco el lienzo.
- Móvil (<768 px), equipos de gama baja y "reducir movimiento": sin WebGL, se muestra el
  póster `v2/public/img/poster-lata.webp` (foto de la lata del deck).
- Secciones: inicio → detalle → sabor → energía → primavera → campus → opina (formulario).
- El formulario pide **rango de edad** (`registros.rango_edad`, migración `…_rango-edad.sql`);
  el panel y el Excel ya lo muestran.
- Columna `version` en visitas/respuestas/registros (migración `…_version-pagina.sql`):
  `v1` por defecto (la v1 no la envía), `v2` la manda la v2, y NULL = "sin dato" (2 visitas
  del 18-nov 15:05 y 15:08 UTC, entre que salió la v2 y empezó a marcarse). El panel tiene
  filtro "Versión de la página", el apartado "Resultados por versión", columna Versión en
  registros/comentarios y en todas las hojas del Excel.
- Las dos versiones ignoran visitas de navegadores automatizados (`navigator.webdriver`):
  los robots de captura de cada despliegue inflaban las visitas.
- Redesplegar v2: `cd v2 && npx next build && npx -y @insforge/cli deployments deploy .`
- **Pendiente de decidir:** si la v2 reemplaza a la v1 en `moraazul.insforge.site` (los QR
  impresos apuntan ahí). El respaldo de la v1 está en la etiqueta git `v1-landing-vite` y en
  `~/Documents/RedBull-mora-azul-respaldos/`.

### C. Códigos QR (`qr/`)

- `qr/QR_carteles.pdf`: 1 cartel tamaño carta por canal (grupos, campus, life, evento).
- `qr/QR_volantes.pdf`: 4 volantes por hoja carta, una hoja por canal.
- `qr/png/QR_*.png` (1600 px) y `qr/svg/QR_*.svg`; `QR_general` (sin canal) es para la slide 4.
- Regenerar: `node herramientas/generar-qr.mjs` (PNG/SVG) y
  `python herramientas/generar_pdf_qr.py` (PDFs; requiere `pymupdf` y `qrcode`).
- Todos se verificaron decodificándolos: apuntan a la URL correcta.

---

## 3. Archivos

| Archivo | Qué es |
|---|---|
| `~/Downloads/Red_Bull_sabor_mora_landing.pptx` | La presentación de 10 slides |
| Esta carpeta | Landing, panel, migraciones, QR y herramientas |

Los PDFs fuente (`Red Bull sabor mora azul.pdf` y anteriores, en `~/Downloads`) son
las versiones de la presentación hechas en Canva, de donde se extrajeron las
imágenes y el estilo.

---

## 4. Cómo se construyó (por si hay que regenerar)

- **El PPTX** se genera con un script de Node (`build.js`) usando **pptxgenjs**,
  sobre un lienzo de 13.333 × 7.5 in. Las coordenadas se escriben en puntos del PDF
  original (1440 × 810) y se convierten con un factor `S = 1/108`; las fuentes con
  `FS = 2/3`. Las imágenes se extraen del PDF con **PyMuPDF** conservando la
  transparencia (hay que componer el `smask`).
- **QA visual:** `soffice --headless --convert-to pdf` y luego `pdftoppm` para
  revisar cada slide como imagen.
- **QA de la landing:** script de **Playwright** que recorre los 3 pasos en móvil y
  escritorio, simula el entorno de Apps Script y verifica los datos enviados.

### Paleta y tipografía (para mantener consistencia)

```
Morado principal   #4B2C7B      Morado oscuro     #3B1D72
Etiquetas          #523382      Azul (mora azul)  #1F4FA8 / #2D63C8 / #123574
Azul marino texto  #081F3B      Texto secundario  #203256 / #4A5670
Lila claro         #E9E4F2      Marco / bordes    #2B3A55 / #C9CFDB
```

Títulos: **Open Sans Condensed Bold**. Cuerpo: **Roboto**.
(En el PPTX hay que tener esas fuentes instaladas o PowerPoint sustituye.)

---

## 5. Pendientes

1. ~~Publicar la landing~~ ✅ (17-nov-2026, https://moraazul.insforge.site).
2. ~~Generar los 4 códigos QR~~ ✅ (`qr/`). Falta meter `qr/png/QR_general.png` en la slide 4.
3. **Homologar "mora" → "mora azul"** en todo el deck (slides 7 y 9 principalmente).
4. **Cambiar las fotos de la fruta:** la presentación usa imágenes de **zarzamora**,
   pero "mora azul" en México es **arándano**. Conviene sustituirlas para que la
   gente se imagine el sabor correcto.
5. **Correr el experimento** y llevar los resultados reales (botón *Descargar Excel*
   del panel) a una slide nueva de conclusiones. Las tablas se dejaron en cero el 17-nov.
6. **Festivales:** la slide 9 no menciona festivales por nombre porque no se
   encontró fuente que confirme en cuáles distribuye Red Bull en México. Si el
   equipo consigue el dato, agregarlos.

---

## 6. Datos de respaldo encontrados (con fuente)

No existe un dato público del porcentaje de población que consume sabor mora por
estación. Lo que sí hay es evidencia indirecta, y es lo que sostiene la slide 7:

- **Zarzamora en México:** mayor volumen en **abril y mayo**; de julio a octubre el
  volumen cae a la mitad. — IFPA, reportes anuales de zarzamora 2024 y 2024-2025.
- **Mora azul (arándano) en México:** temporada fuerte de octubre a junio, pico en
  abril; los productores movieron su auge a febrero–mayo. — IFPA 2023; USDA vía
  Chilealimentos 2026.
- **Consumo per cápita (SIAP 2022):** 2 kg de fresa, 1 kg de zarzamora, 252 g de
  frambuesa, 70 g de arándano al año. — Milenaria UMich.
- **58%** de los estadounidenses dice que berry es el sabor que más espera en
  primavera-verano. — NCS, encuesta de sabores de temporada.
- **43%** de los jóvenes de 18–24 cambia sus preferencias de sabor según la época
  del año (49% en los de 25–34). — Technomic, Flavor Consumer Trend Report.
- **Bebidas y calor:** el consumo de cerveza llega a su pico entre mayo y junio,
  igual que la temperatura. Energéticas: ~40 millones de litros en junio 2024. —
  Forbes México / Cerveceros de México; INEGI vía Statista.
- **Red Bull ya usa berries por temporada:** Summer Edition de mora y cereza (Perú),
  Winter Edition de pistache y berries, Iced Edition de mora azul y vainilla. —
  redbull.com.
- **Eventos propios de Red Bull en México:** Red Bull Batalla (Final Nacional en
  CDMX), Dance Your Style, Red Bull Tetris. — redbull.com/mx-es.
- **Distribución en México:** Keurig Dr Pepper vende y distribuye Red Bull en
  México, lo que respalda el argumento de "sin acuerdos nuevos". — comunicado de KDP.

---

## 7. Preferencias de trabajo

- Todo en **español**, con acentos correctos.
- El deck debe verse hecho a mano, **no copy-paste**: cada slide varía el layout
  pero conserva los mismos elementos (etiqueta superior en morado, título condensado,
  tarjetas con número en cuadrado morado, barra inferior de conclusión).
- Nada de datos inventados: si no hay fuente, se dice que no la hay y se marca como
  estimación del equipo (así está la gráfica de la slide 7).
