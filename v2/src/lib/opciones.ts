// Claves que deben coincidir con los CHECK de la base (migrations/ en la raíz).

export const ORIGENES = ["grupos", "campus", "life", "evento", "compartido", "directo", "prueba"] as const;
export type Origen = (typeof ORIGENES)[number];

export const COMPRARIA = [
  { clave: "si", texto: "Sí" },
  { clave: "tal_vez", texto: "Tal vez" },
  { clave: "no", texto: "No" },
] as const;

export const EXPECTATIVAS = [
  { clave: "sabor", texto: "Sabor intenso a mora azul" },
  { clave: "energia", texto: "Que me dé energía" },
  { clave: "sin_azucar", texto: "Versión sin azúcar" },
  { clave: "precio", texto: "Buen precio" },
  { clave: "edicion_limitada", texto: "Que sea edición limitada" },
  { clave: "diseno", texto: "Lata con diseño llamativo" },
] as const;

export const TEMPORADAS = [
  { clave: "primavera", texto: "Primavera" },
  { clave: "verano", texto: "Verano" },
  { clave: "otono", texto: "Otoño" },
  { clave: "invierno", texto: "Invierno" },
  { clave: "todo_el_ano", texto: "Todo el año" },
] as const;

export const LUGARES = [
  { clave: "conveniencia", texto: "Tiendas de conveniencia" },
  { clave: "campus", texto: "Cafetería o tienda del campus" },
  { clave: "maquinas", texto: "Máquinas expendedoras" },
  { clave: "super", texto: "Supermercado" },
  { clave: "gimnasio", texto: "Gimnasio" },
  { clave: "eventos", texto: "Eventos y festivales" },
] as const;

export const RANGOS_EDAD = [
  { clave: "18-20", texto: "18 a 20" },
  { clave: "21-24", texto: "21 a 24" },
  { clave: "25-29", texto: "25 a 29" },
  { clave: "30+", texto: "30 o más" },
] as const;

export const ESCALA = [
  { valor: 1, texto: "Nada" },
  { valor: 2, texto: "Poco" },
  { valor: 3, texto: "Algo" },
  { valor: 4, texto: "Bastante" },
  { valor: 5, texto: "Muchísimo" },
] as const;
