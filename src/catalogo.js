// Catálogo único de opciones. Las claves deben coincidir con los CHECK de la
// base de datos (migrations/…_esquema-landing.sql).

export const ORIGENES = {
  grupos: 'Grupos estudiantiles',
  campus: 'Campus',
  life: 'Clases LiFE',
  evento: 'Eventos',
  compartido: 'Compartido',
  directo: 'Directo (sin QR)',
  prueba: 'Prueba',
};

export const COMPRARIA = {
  si: 'Sí',
  tal_vez: 'Tal vez',
  no: 'No',
};

export const EXPECTATIVAS = {
  sabor: 'Sabor intenso a mora azul',
  energia: 'Que me dé energía',
  sin_azucar: 'Versión sin azúcar',
  precio: 'Buen precio',
  edicion_limitada: 'Que sea edición limitada',
  diseno: 'Lata con diseño llamativo',
};

export const TEMPORADAS = {
  primavera: 'Primavera',
  verano: 'Verano',
  otono: 'Otoño',
  invierno: 'Invierno',
  todo_el_ano: 'Todo el año',
};

export const LUGARES = {
  conveniencia: 'Tiendas de conveniencia',
  campus: 'Cafetería o tienda del campus',
  maquinas: 'Máquinas expendedoras',
  super: 'Supermercado',
  gimnasio: 'Gimnasio',
  eventos: 'Eventos y festivales',
};

// Versión de la página que generó cada fila ('sin' = no se puede atribuir).
export const VERSIONES = {
  v1: 'v1 · Landing original',
  v2: 'v2 · Landing 3D',
  sin: 'Sin dato',
};

export const INTERES = {
  1: 'Nada',
  2: 'Poco',
  3: 'Algo',
  4: 'Bastante',
  5: 'Muchísimo',
};

export const CONFIG = {
  url: import.meta.env.VITE_INSFORGE_URL,
  anonKey: import.meta.env.VITE_INSFORGE_ANON_KEY,
};
