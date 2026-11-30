import { useMemo } from "react";

/**
 * O mesmo objeto enquanto o conteúdo não muda (só para dados JSON). Os
 * sismos e a grelha recalculam-se a cada render, mas a cena só refaz
 * geometria e a câmara só viaja quando mudam a sério.
 */
export function useStructural<T>(value: T): T {
  const key = JSON.stringify(value);
  return useMemo(() => JSON.parse(key) as T, [key]);
}
