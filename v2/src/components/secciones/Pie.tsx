import { AVISO } from "./Encabezado";

export default function Pie() {
  return (
    <footer className="relative z-20 border-t border-blanco/10 bg-noche px-5 py-10 md:px-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <p className="font-display text-5xl uppercase leading-none md:text-7xl">
          Mora <span className="text-lila">azul</span>
        </p>
        <div className="max-w-xl text-sm text-niebla md:text-right">
          <p className="font-medium text-plata">{AVISO}</p>
          <p className="mt-2">
            Las respuestas se usan solo con fines académicos. Equipo 1 · Tec, 2026.
          </p>
        </div>
      </div>
    </footer>
  );
}
