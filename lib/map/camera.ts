/** Margem dos enquadramentos (em baixo, espaço para os créditos). */
export const FIT_PADDING = { top: 24, right: 24, bottom: 44, left: 24 };

/** A primeira entrada na vista 3D: duração e rotação final (graus). */
export const ENTRY_MS = 1800;
export const ENTRY_BEARING = -12;

export const cubicInOut = (k: number) =>
  k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

export const cubicOut = (k: number) => 1 - Math.pow(1 - k, 3);

/**
 * Tempos de uma mudança de vista (2D ↔ 3D). A primeira entrada em 3D (ao
 * abrir a página) é a viagem longa, e a extrusão do risco sobe a meio dela;
 * as trocas seguintes são curtas. `base` é a duração normal da câmara
 * (0 com movimento reduzido: tudo instantâneo).
 */
export function view3dTiming(first: boolean, base: number) {
  const reduced = base === 0;
  return {
    camera: reduced ? 0 : first ? ENTRY_MS : base,
    grow: reduced ? 0 : first ? 1300 : 600,
    growDelay: first ? 400 : 0,
  };
}
