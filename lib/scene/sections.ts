import type { Frame, Frames, SceneKey, Weights } from "./shots";

/** Uma secção da página (com data-scene), medida em px no ecrã. */
export interface SectionBox {
  key: SceneKey;
  top: number;
  bottom: number;
  height: number;
  /** O espaço para o mapa por cima do painel (ecrãs estreitos), se o tiver. */
  frame?: Frame;
}

/** Um retângulo no ecrã como espaço para o mapa, em fração da altura (sem altura, nenhum). */
export function frameFromRect(top: number, height: number, viewport: number): Frame | undefined {
  if (height === 0) return undefined;
  return { c: (top + height / 2) / viewport, b: height / viewport };
}

/**
 * Pesos de cada secção visível (quanto mais perto do centro do ecrã, mais
 * pesa) e o espaço para o mapa de cada secção, quando o tem. Sem nenhuma
 * secção visível, a vista geral.
 */
export function sectionWeights(
  sections: SectionBox[],
  viewport: number,
): { weights: Weights; frames: Frames } {
  const weights: Weights = {};
  const frames: Frames = {};
  const mid = viewport / 2;
  let total = 0;
  for (const s of sections) {
    if (s.height === 0) continue;
    if (s.frame) frames[s.key] = s.frame;
    // O ponto da secção mais perto do centro, a 35% do ecrã das suas pontas.
    const center = Math.min(Math.max(mid, s.top + 0.35 * viewport), s.bottom - 0.35 * viewport);
    const w = Math.max(0, 1 - Math.abs(center - mid) / (viewport * 0.75));
    if (w <= 0) continue;
    weights[s.key] = (weights[s.key] ?? 0) + w;
    total += w;
  }
  if (total === 0) return { weights: { hero: 1 }, frames };
  for (const k of Object.keys(weights) as SceneKey[]) weights[k]! /= total;
  return { weights, frames };
}
