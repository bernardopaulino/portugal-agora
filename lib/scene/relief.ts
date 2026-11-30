import type { MapLevel } from "@/lib/state/levels";

/*
 * O relevo dos distritos: a altura e a cor de cada um, entre o nível de
 * aviso e a classe de risco de incêndio (na secção do risco).
 */

/** Altura de cada nível de aviso, em unidades do mapa. */
export const LEVEL_HEIGHT: Record<MapLevel, number> = {
  none: 8,
  unknown: 5,
  yellow: 24,
  orange: 40,
  red: 58,
};
/** Altura de cada classe de risco de incêndio. */
export const RISK_UNIT = 11;
/** Quanto sobe o distrito apontado. */
export const LIFT = 14;
/** Cor da terra em cada nível de aviso. */
export const LAND: Record<MapLevel, string> = {
  none: "#4f9d63",
  yellow: "#f2c200",
  orange: "#f07f1a",
  red: "#d7262b",
  unknown: "#8797a3",
};

/** O estado de um distrito neste momento da cena. */
export interface DistrictLook {
  level: MapLevel;
  /** Classe de risco de incêndio (0 sem dados). */
  risk: number;
  /** Esbatido (numa página de outro distrito). */
  dim: boolean;
  /** Quanto se mostra o risco (0 a 1). */
  wRisk: number;
  /** Quanto se mostram os avisos (0 a 1). */
  wWarn: number;
}

/** A altura de um distrito: a do nível de aviso, a caminho da do risco. */
export function districtHeight({ level, risk, dim, wRisk }: DistrictLook): number {
  return (dim ? 2 : LEVEL_HEIGHT[level]) * (1 - wRisk) + (risk > 0 ? risk * RISK_UNIT : 3) * wRisk;
}

/**
 * A cor de um distrito: uma cor de base e as misturas por cima, por ordem
 * (cor, fração). As cores do risco vêm de quem chama (são da interface).
 */
export function districtPaint(
  { level, risk, dim, wRisk, wWarn }: DistrictLook,
  palette: { dim: string; risk: Record<number, string> },
): { base: string; mixes: [string, number][] } {
  const mixes: [string, number][] = [];
  if (risk > 0 && wRisk > 0) mixes.push([palette.risk[risk]!, wRisk]);
  // Sem risco publicado (as ilhas): apagado, para não parecer um nível.
  else if (wRisk > 0) mixes.push([palette.dim, wRisk]);
  if (wWarn > 0 && level === "none") mixes.push([palette.dim, wWarn * 0.7]);
  return { base: dim ? palette.dim : LAND[level], mixes };
}
