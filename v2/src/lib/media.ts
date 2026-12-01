"use client";

import { useSyncExternalStore } from "react";

export function useMedia(consulta: string, enServidor = false) {
  return useSyncExternalStore(
    (avisar) => {
      const m = matchMedia(consulta);
      m.addEventListener("change", avisar);
      return () => m.removeEventListener("change", avisar);
    },
    () => matchMedia(consulta).matches,
    () => enServidor,
  );
}
