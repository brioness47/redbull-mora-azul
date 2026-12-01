"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { gsap, SplitText, useGSAP, reducido } from "@/lib/gsap";
import { enviar, iniciarSesion, K, local } from "@/lib/api";
import { COMPRARIA, ESCALA, EXPECTATIVAS, LUGARES, RANGOS_EDAD, TEMPORADAS } from "@/lib/opciones";
import { Magnetico } from "../Interaccion";

type Paso = 1 | 2 | 3;
const CORREO_OK = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

const chip =
  "relative flex min-h-11 cursor-pointer select-none items-center justify-center rounded-full border px-4 py-2 text-sm transition-[background-color,border-color,color,transform] active:scale-95 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#8fb4ff]";
const chipOff = "border-blanco/20 text-blanco/85 hover:border-lila";
const chipOn = "border-lila bg-mora text-blanco";

function Opcion({
  tipo,
  nombre,
  valor,
  marcado,
  onChange,
  children,
  className = "",
}: {
  tipo: "radio" | "checkbox";
  nombre: string;
  valor: string;
  marcado: boolean;
  onChange: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`${chip} ${marcado ? chipOn : chipOff} ${className}`}>
      <input type={tipo} name={nombre} value={valor} checked={marcado} onChange={onChange} className="sr-only" />
      {tipo === "checkbox" && marcado && <span aria-hidden="true" className="mr-1.5">✓</span>}
      {children}
    </label>
  );
}

function Pregunta({ n, titulo, nota, error, id, children }: { n: number; titulo: string; nota?: string; error?: string; id: string; children: React.ReactNode }) {
  return (
    <fieldset id={id} className="min-w-0" aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-3 font-medium">
        <span className="mr-1 font-display text-lila">{n}.</span> {titulo}
        {nota && <span className="mt-0.5 block text-sm font-normal text-niebla">{nota}</span>}
      </legend>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export default function Opina() {
  const raiz = useRef<HTMLElement>(null);
  const [paso, setPaso] = useState<Paso>(1);
  const [yaRespondio, setYaRespondio] = useState(false);
  const [yaRegistrado, setYaRegistrado] = useState(false);

  // Paso 1
  const [interes, setInteres] = useState<number | null>(null);
  const [compraria, setCompraria] = useState<string | null>(null);
  const [expectativas, setExpectativas] = useState<string[]>([]);
  const [comentario, setComentario] = useState("");
  const [temporada, setTemporada] = useState<string | null>(null);
  const [lugares, setLugares] = useState<string[]>([]);
  const [errores1, setErrores1] = useState<{ interes?: string; compraria?: string }>({});

  // Paso 2
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [rango, setRango] = useState<string | null>(null);
  const [acepta, setAcepta] = useState(false);
  const [errores2, setErrores2] = useState<{ nombre?: string; correo?: string; acepta?: string }>({});

  const [enviando, setEnviando] = useState(false);
  const [falla, setFalla] = useState("");
  const [tituloFinal, setTituloFinal] = useState("¡Gracias! Tu opinión ya quedó guardada");
  const [copiado, setCopiado] = useState(false);
  const [puedeCompartir, setPuedeCompartir] = useState(false);
  const [enlace, setEnlace] = useState("");

  // Estado guardado en este navegador (se lee después de montar para no romper la hidratación).
  useEffect(() => {
    iniciarSesion();
    const t = setTimeout(() => {
      const respondio = !!local.get(K.respondio);
      setYaRespondio(respondio);
      setYaRegistrado(!!local.get(K.registro));
      setPuedeCompartir(typeof navigator.share === "function");
      setEnlace(`${location.origin}/?src=compartido`);
      if (respondio) {
        setTituloFinal("Ya nos diste tu opinión, ¡gracias!");
        setPaso(3);
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useGSAP(
    () => {
      const t = raiz.current!.querySelector(".titulo-opina")!;
      const s = SplitText.create(t, { type: "words,chars", wordsClass: "inline-block whitespace-nowrap", charsClass: "inline-block" });
      if (reducido()) return;
      gsap.from(s.chars, {
        yPercent: 120,
        opacity: 0,
        rotate: 8,
        duration: 1,
        ease: "expo.out",
        stagger: 0.04,
        scrollTrigger: { trigger: t, start: "top 80%" },
      });
    },
    { scope: raiz },
  );

  const tarjeta = useRef<HTMLDivElement>(null);
  const irAPaso = (p: Paso) => {
    setFalla("");
    setPaso(p);
    requestAnimationFrame(() => {
      const top = tarjeta.current?.getBoundingClientRect().top ?? 0;
      if (top < 80) tarjeta.current?.scrollIntoView({ behavior: reducido() ? "auto" : "smooth", block: "start" });
      tarjeta.current?.querySelector<HTMLElement>("h3")?.focus();
    });
  };

  const alternar = (lista: string[], v: string) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);

  async function enviarOpinion(e: React.FormEvent) {
    e.preventDefault();
    const errs: typeof errores1 = {};
    if (!interes) errs.interes = "Elige un número del 1 al 5.";
    if (!compraria) errs.compraria = "Elige una opción.";
    setErrores1(errs);
    if (errs.interes || errs.compraria) {
      document.getElementById(errs.interes ? "p-interes" : "p-compraria")?.querySelector("input")?.focus();
      return;
    }
    const s = iniciarSesion();
    setEnviando(true);
    setFalla("");
    try {
      await enviar("respuestas", {
        visitante: s.visitante,
        origen: s.origen,
        interes,
        compraria,
        expectativas,
        comentario: comentario.trim().slice(0, 500) || null,
        temporada,
        lugares,
      });
      local.set(K.respondio, "1");
      setYaRespondio(true);
      irAPaso(yaRegistrado ? 3 : 2);
    } catch (err) {
      console.error(err);
      setFalla("No pudimos guardar tu respuesta. Revisa tu conexión e inténtalo otra vez.");
    } finally {
      setEnviando(false);
    }
  }

  async function enviarRegistro(e: React.FormEvent) {
    e.preventDefault();
    const c = correo.trim().toLowerCase();
    const errs: typeof errores2 = {};
    if (nombre.trim().length < 2) errs.nombre = "Escribe tu nombre.";
    if (!CORREO_OK.test(c)) errs.correo = "Revisa tu correo, parece que le falta algo.";
    if (!acepta) errs.acepta = "Para registrarte necesitamos que marques esta casilla.";
    setErrores2(errs);
    if (Object.keys(errs).length) {
      const id = errs.nombre ? "f-nombre" : errs.correo ? "f-correo" : "f-acepta";
      document.getElementById(id)?.focus();
      return;
    }
    const s = iniciarSesion();
    setEnviando(true);
    setFalla("");
    try {
      const r = await enviar("registros", {
        origen: s.origen,
        nombre: nombre.trim().slice(0, 80),
        correo: c.slice(0, 120),
        ciudad: ciudad.trim().slice(0, 60) || null,
        rango_edad: rango,
        consentimiento: true,
      });
      local.set(K.registro, "1");
      setYaRegistrado(true);
      setTituloFinal(r === "duplicado" ? "¡Ya estabas registrado! Gracias" : "¡Listo! Te avisamos si sale");
      irAPaso(3);
    } catch (err) {
      console.error(err);
      setFalla("No pudimos guardar tu registro. Revisa tu conexión e inténtalo otra vez.");
    } finally {
      setEnviando(false);
    }
  }

  const mensaje = "¿Te late un Red Bull sabor mora azul? Es un proyecto del Tec, contesta en menos de 1 minuto:";
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
    } catch {
      const t = document.createElement("textarea");
      t.value = enlace;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  const campo =
    "mt-1.5 block min-h-12 w-full rounded-xl border border-blanco/20 bg-noche/60 px-4 text-base text-blanco placeholder:text-niebla/70 focus:border-lila focus:outline-none focus:ring-3 focus:ring-lila/30";
  const boton =
    "min-h-12 w-full rounded-full bg-blanco px-6 text-sm font-bold uppercase tracking-[0.15em] text-marino transition-[transform,background-color] hover:bg-lila active:scale-[0.97] disabled:cursor-progress disabled:opacity-60";

  const PASOS = ["Opinión", "Registro", "Comparte"];

  return (
    <section id="opina" ref={raiz} className="relative bg-gradient-to-b from-noche via-marino to-marino px-5 py-24 md:px-10 md:py-32">
      <div className="relative z-20 mx-auto max-w-3xl">
        <p className="text-center text-[11px] font-bold uppercase tracking-[0.3em] text-lila">06 · Tu turno</p>
        <h2 className="titulo-opina mt-3 overflow-hidden text-center font-display text-[clamp(3.5rem,12vw,9rem)] uppercase leading-[0.9]">
          ¿Te late?
        </h2>
        <p className="mx-auto mt-3 max-w-md text-center text-lg text-blanco/85">
          Danos tu opinión. Es anónima y toma menos de 1 minuto.
        </p>

        <div ref={tarjeta} className="mt-10 scroll-mt-28 rounded-3xl border border-blanco/10 bg-marino/80 p-5 shadow-[0_30px_80px_rgba(4,16,31,0.6)] backdrop-blur-xl md:p-10">
          <ol className="mb-8 grid grid-cols-3 gap-2" aria-label="Avance">
            {PASOS.map((t, i) => {
              const n = i + 1;
              const activo = n === paso;
              const hecho = n < paso;
              return (
                <li key={t} className="flex flex-col gap-2" aria-current={activo ? "step" : undefined}>
                  <span className="h-1 overflow-hidden rounded-full bg-blanco/10">
                    <motion.span
                      className="block h-full bg-gradient-to-r from-electrico to-lila"
                      initial={false}
                      animate={{ width: hecho || activo ? "100%" : "0%" }}
                      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </span>
                  <span className={`text-[11px] font-semibold uppercase tracking-[0.06em] sm:text-xs sm:tracking-[0.15em] ${activo ? "text-blanco" : "text-niebla"}`}>
                    {n}. {t}
                  </span>
                </li>
              );
            })}
          </ol>

          <AnimatePresence mode="wait" initial={false}>
            {paso === 1 && (
              <motion.form
                key="p1"
                onSubmit={enviarOpinion}
                noValidate
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.35 }}
                className="grid gap-8"
              >
                <div>
                  <h3 tabIndex={-1} className="font-display text-3xl uppercase outline-none md:text-4xl">Tu opinión</h3>
                  <p className="text-sm text-niebla">Anónima: aquí no te pedimos ningún dato personal.</p>
                </div>

                <Pregunta n={1} id="p-interes" titulo="¿Qué tanto se te antoja probar un Red Bull sabor mora azul?" error={errores1.interes}>
                  <div className="grid grid-cols-5 gap-2">
                    {ESCALA.map((e) => (
                      <label
                        key={e.valor}
                        className={`${chip} h-14 rounded-2xl font-display text-2xl ${interes === e.valor ? chipOn : chipOff}`}
                      >
                        <input
                          type="radio"
                          name="interes"
                          value={e.valor}
                          checked={interes === e.valor}
                          onChange={() => {
                            setInteres(e.valor);
                            setErrores1((x) => ({ ...x, interes: undefined }));
                          }}
                          className="sr-only"
                        />
                        <span aria-hidden="true">{e.valor}</span>
                        <span className="sr-only">
                          {e.valor} de 5, {e.texto}
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="mt-1.5 flex justify-between text-xs text-niebla" aria-hidden="true">
                    <span>Nada</span>
                    <span>Muchísimo</span>
                  </div>
                </Pregunta>

                <Pregunta n={2} id="p-compraria" titulo="Si lo encontraras en tu tienda de siempre, ¿lo comprarías?" error={errores1.compraria}>
                  <div className="grid grid-cols-3 gap-2">
                    {COMPRARIA.map((o) => (
                      <Opcion
                        key={o.clave}
                        tipo="radio"
                        nombre="compraria"
                        valor={o.clave}
                        marcado={compraria === o.clave}
                        onChange={() => {
                          setCompraria(o.clave);
                          setErrores1((x) => ({ ...x, compraria: undefined }));
                        }}
                      >
                        {o.texto}
                      </Opcion>
                    ))}
                  </div>
                </Pregunta>

                <Pregunta n={3} id="p-expectativas" titulo="¿Qué esperas de este producto?" nota="Elige las que quieras">
                  <div className="flex flex-wrap gap-2">
                    {EXPECTATIVAS.map((o) => (
                      <Opcion
                        key={o.clave}
                        tipo="checkbox"
                        nombre="expectativas"
                        valor={o.clave}
                        marcado={expectativas.includes(o.clave)}
                        onChange={() => setExpectativas((l) => alternar(l, o.clave))}
                      >
                        {o.texto}
                      </Opcion>
                    ))}
                  </div>
                  <label className="mt-4 block text-sm font-medium" htmlFor="f-comentario">
                    ¿Algo más que quieras decirnos? <span className="font-normal text-niebla">(opcional)</span>
                  </label>
                  <textarea
                    id="f-comentario"
                    rows={2}
                    maxLength={500}
                    value={comentario}
                    onChange={(e) => setComentario(e.target.value)}
                    placeholder="Ej. que venga en lata más grande…"
                    className={`${campo} min-h-20 py-3`}
                  />
                </Pregunta>

                <Pregunta n={4} id="p-temporada" titulo="¿En qué temporada se te antojaría más?">
                  <div className="flex flex-wrap gap-2">
                    {TEMPORADAS.map((o) => (
                      <Opcion
                        key={o.clave}
                        tipo="radio"
                        nombre="temporada"
                        valor={o.clave}
                        marcado={temporada === o.clave}
                        onChange={() => setTemporada(o.clave)}
                      >
                        {o.texto}
                      </Opcion>
                    ))}
                  </div>
                </Pregunta>

                <Pregunta n={5} id="p-lugares" titulo="¿Dónde te gustaría encontrarlo?" nota="Elige las que quieras">
                  <div className="flex flex-wrap gap-2">
                    {LUGARES.map((o) => (
                      <Opcion
                        key={o.clave}
                        tipo="checkbox"
                        nombre="lugares"
                        valor={o.clave}
                        marcado={lugares.includes(o.clave)}
                        onChange={() => setLugares((l) => alternar(l, o.clave))}
                      >
                        {o.texto}
                      </Opcion>
                    ))}
                  </div>
                </Pregunta>

                {falla && (
                  <p className="text-sm text-error" role="alert">
                    {falla}
                  </p>
                )}
                <Magnetico className="w-full">
                  <button type="submit" disabled={enviando} className={boton}>
                    {enviando ? "Guardando…" : "Siguiente"}
                  </button>
                </Magnetico>
              </motion.form>
            )}

            {paso === 2 && (
              <motion.form
                key="p2"
                onSubmit={enviarRegistro}
                noValidate
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.35 }}
                className="grid gap-5"
              >
                <div>
                  <h3 tabIndex={-1} className="font-display text-3xl uppercase outline-none md:text-4xl">¿Quieres enterarte si sale?</h3>
                  <p className="text-sm text-niebla">Déjanos tus datos y te avisamos. Es opcional.</p>
                </div>
                <div>
                  <label htmlFor="f-nombre" className="text-sm font-medium">
                    Nombre <span className="text-error">*</span>
                  </label>
                  <input
                    id="f-nombre"
                    autoComplete="name"
                    maxLength={80}
                    value={nombre}
                    onChange={(e) => {
                      setNombre(e.target.value);
                      setErrores2((x) => ({ ...x, nombre: undefined }));
                    }}
                    aria-invalid={!!errores2.nombre}
                    aria-describedby={errores2.nombre ? "e-nombre" : undefined}
                    className={campo}
                  />
                  {errores2.nombre && <p id="e-nombre" className="mt-1.5 text-sm text-error">{errores2.nombre}</p>}
                </div>
                <div>
                  <label htmlFor="f-correo" className="text-sm font-medium">
                    Correo electrónico <span className="text-error">*</span>
                  </label>
                  <input
                    id="f-correo"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    maxLength={120}
                    value={correo}
                    onChange={(e) => {
                      setCorreo(e.target.value);
                      setErrores2((x) => ({ ...x, correo: undefined }));
                    }}
                    aria-invalid={!!errores2.correo}
                    aria-describedby={errores2.correo ? "e-correo" : undefined}
                    className={campo}
                  />
                  {errores2.correo && <p id="e-correo" className="mt-1.5 text-sm text-error">{errores2.correo}</p>}
                </div>
                <div>
                  <label htmlFor="f-ciudad" className="text-sm font-medium">
                    Ciudad <span className="font-normal text-niebla">(opcional)</span>
                  </label>
                  <input id="f-ciudad" autoComplete="address-level2" maxLength={60} value={ciudad} onChange={(e) => setCiudad(e.target.value)} className={campo} />
                </div>
                <fieldset>
                  <legend className="text-sm font-medium">
                    Rango de edad <span className="font-normal text-niebla">(opcional)</span>
                  </legend>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {RANGOS_EDAD.map((r) => (
                      <Opcion key={r.clave} tipo="radio" nombre="rango" valor={r.clave} marcado={rango === r.clave} onChange={() => setRango(r.clave)}>
                        {r.texto}
                      </Opcion>
                    ))}
                  </div>
                </fieldset>
                <div>
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border border-blanco/10 bg-noche/50 p-4 text-sm text-blanco/90">
                    <input
                      id="f-acepta"
                      type="checkbox"
                      checked={acepta}
                      onChange={(e) => {
                        setAcepta(e.target.checked);
                        setErrores2((x) => ({ ...x, acepta: undefined }));
                      }}
                      aria-invalid={!!errores2.acepta}
                      aria-describedby={errores2.acepta ? "e-acepta" : undefined}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[#7b5cd6]"
                    />
                    <span>Tengo 18 años o más y acepto que mis datos se usen solo con fines académicos para este proyecto.</span>
                  </label>
                  {errores2.acepta && <p id="e-acepta" className="mt-1.5 text-sm text-error">{errores2.acepta}</p>}
                </div>
                {falla && (
                  <p className="text-sm text-error" role="alert">
                    {falla}
                  </p>
                )}
                <Magnetico className="w-full">
                  <button type="submit" disabled={enviando} className={boton}>
                    {enviando ? "Guardando…" : "Quiero recibir novedades"}
                  </button>
                </Magnetico>
                <button type="button" onClick={() => irAPaso(3)} className="min-h-11 text-sm text-niebla underline underline-offset-4 hover:text-blanco">
                  Prefiero no registrarme
                </button>
              </motion.form>
            )}

            {paso === 3 && (
              <motion.div
                key="p3"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="text-center"
              >
                <motion.div
                  className="mx-auto grid h-16 w-16 -skew-x-12 place-items-center bg-gradient-to-br from-electrico to-mora text-3xl"
                  initial={{ scale: 0, rotate: -30 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 15, delay: 0.1 }}
                  aria-hidden="true"
                >
                  <span className="skew-x-12">✓</span>
                </motion.div>
                <h3 tabIndex={-1} className="mt-6 font-display text-4xl uppercase outline-none md:text-5xl">{tituloFinal}</h3>
                <p className="mx-auto mt-3 max-w-md text-blanco/85">
                  Entre más personas opinen, mejor sabremos si vale la pena. ¿Nos ayudas a compartirlo?
                </p>
                <div className="mx-auto mt-8 grid max-w-sm gap-3">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${mensaje} ${enlace}`)}`}
                    target="_blank"
                    rel="noopener"
                    className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1f8a4c] px-6 text-sm font-bold uppercase tracking-[0.06em] text-white transition-[transform,background-color] hover:bg-[#17703d] active:scale-[0.97]"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                      <path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-1 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
                    </svg>
                    Compartir por WhatsApp
                  </a>
                  {puedeCompartir && (
                    <button
                      type="button"
                      onClick={() => navigator.share({ title: "Red Bull sabor mora azul", text: mensaje, url: enlace }).catch(() => {})}
                      className="min-h-12 rounded-full border border-blanco/30 px-6 text-sm font-bold uppercase tracking-[0.12em] transition-[transform,border-color] hover:border-lila active:scale-[0.97]"
                    >
                      Compartir…
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={copiar}
                    className="min-h-12 rounded-full border border-blanco/30 px-6 text-sm font-bold uppercase tracking-[0.12em] transition-[transform,border-color] hover:border-lila active:scale-[0.97]"
                  >
                    {copiado ? "Enlace copiado ✓" : "Copiar enlace"}
                  </button>
                  <p className="sr-only" role="status">
                    {copiado ? "Enlace copiado" : ""}
                  </p>
                  {yaRespondio && !yaRegistrado && (
                    <button type="button" onClick={() => irAPaso(2)} className="min-h-11 text-sm text-niebla underline underline-offset-4 hover:text-blanco">
                      ¿Quieres registrarte para recibir novedades?
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
