import type { Weights } from "./shots";

/*
 * Quanto se mostra cada camada da cena (risco, avisos, incêndios, sismos,
 * ilhas) conforme as secções visíveis, e o ritmo das animações.
 */

/**
 * Quanto se mostram o risco e os avisos nos distritos. Numa página de
 * distrito, nenhum dos dois.
 */
export function layerWeights(weights: Weights, focused: boolean): { risk: number; warn: number } {
  if (focused) return { risk: 0, warn: 0 };
  return { risk: (weights.risco ?? 0) + (weights.ar ?? 0) * 0.6, warn: weights.avisos ?? 0 };
}

/** Colunas de luz (incêndios): sempre à vista, mais vivas na sua secção. */
export function fireVisibility(weights: Weights, focused: boolean): number {
  if (focused) return 1;
  return 0.35 + 0.65 * Math.min(1, (weights.incendios ?? 0) * 1.4 + (weights.hero ?? 0) * 0.4);
}

/** Anéis (sismos): sempre à vista, mais vivos na sua secção. */
export function quakeVisibility(weights: Weights, focused: boolean): number {
  if (focused) return 1;
  return 0.3 + 0.7 * Math.min(1, (weights.sismos ?? 0) * 1.4 + (weights.hero ?? 0) * 0.3);
}

/**
 * Os nomes das caixas das ilhas: só onde as ilhas são o assunto, para não
 * atravessarem os painéis.
 */
export function islandsVisibility(weights: Weights, focus?: string): number {
  if (focus) return Number(focus === "acores" || focus === "madeira");
  return Math.min(1, (weights.sismos ?? 0) * 1.6);
}

/** Opacidade de uma coluna de luz (o brilho no chão é mais ténue). */
export const beamOpacity = (glow: boolean, visibility: number, growK: number) =>
  (glow ? 0.35 : 0.9) * visibility * growK;

/**
 * A fração do caminho que se anda num passo de dt segundos, a uma certa
 * rapidez (independente dos fps). Com "reduzir movimento", tudo de uma vez.
 */
export const easeFactor = (dt: number, rate: number, reduced: boolean) =>
  reduced ? 1 : 1 - Math.exp(-dt * rate);

/** Um valor a caminho de outro, uma fração k do caminho. */
export const approach = (value: number, target: number, k: number) => value + (target - value) * k;

/**
 * O crescimento da entrada: os distritos sobem de 0,3 s a 1,9 s depois do
 * primeiro desenho (grow, linear) com uma curva que abranda no fim (growK).
 */
export function growth(elapsed: number, reduced: boolean): { grow: number; growK: number } {
  const grow = reduced ? 1 : Math.min(1, Math.max(0, (elapsed - 300) / 1600));
  return { grow, growK: 1 - Math.pow(1 - grow, 3) };
}
