import type { RainLevel } from "@/lib/radar/scale";
import type { MapLevel } from "@/lib/state/levels";

/*
 * As cores das camadas do mapa. Os valores vêm de components/map/live-map/palette.ts
 * (lib/ não decide cores); aqui só o formato e as expressões que as aplicam.
 */

/** As cores do mapa num tema (claro ou escuro). */
export interface MapPalette {
  /** Cor de cada nível (avisos, ar, incêndios, sismos); "info" nos sismos sem nível. */
  levels: Record<MapLevel | "info", string>;
  /** Cor de cada classe do risco de incêndio (1 a 5). */
  risk: Record<number, string>;
  /** Cor do fundo: contorno dos pontos e linhas entre concelhos. */
  casing: string;
  /** Cor do texto: etiquetas e contornos fortes. */
  ink: string;
  /** Limites dos distritos. */
  districtLine: string;
  /** Véu sobre o resto do país numa página de distrito. */
  mask: string;
  /** Realce do que está selecionado. */
  selection: string;
  /** Pontos do tempo observado e do mar. */
  observed: string;
  sea: string;
  /** Os nomes das localidades; sem ela, ficam com a cor do mapa base. */
  placeNames?: string;
  /** Cor de cada intensidade da chuva no radar. */
  rain: Record<RainLevel, string>;
  /** Incêndios sem nível (já resolvidos). */
  fireNone: string;
  /** Sombreado do relevo na vista 3D dos incêndios. */
  hillshade: { exaggeration: number; shadow: string; highlight: string; accent: string };
}

/**
 * Uma expressão "match" montada a partir de uma tabela. O tipo do MapLibre
 * é uma união de tuplos que um array construído não satisfaz.
 */
type Expression = string;

/** A cor de cada nível (propriedade "level"). */
export function levelColor(levels: MapPalette["levels"]): Expression {
  return [
    "match",
    ["get", "level"],
    "yellow",
    levels.yellow,
    "orange",
    levels.orange,
    "red",
    levels.red,
    "unknown",
    levels.unknown,
    levels.none,
  ] as unknown as Expression;
}

/** A cor de cada classe do risco (propriedade "risk"); 0 é transparente. */
export function riskColor(risk: MapPalette["risk"]): Expression {
  return [
    "match",
    ["get", "risk"],
    1,
    risk[1]!,
    2,
    risk[2]!,
    3,
    risk[3]!,
    4,
    risk[4]!,
    5,
    risk[5]!,
    "rgba(0,0,0,0)",
  ] as unknown as Expression;
}
