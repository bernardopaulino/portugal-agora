import type { Vec3 } from "@/lib/map/quake-depth-camera";

/*
 * As etiquetas da grelha de profundidade são HTML por cima do canvas:
 * aqui decide-se a que aresta do bloco se encostam e onde ficam no ecrã.
 */

/**
 * A aresta vertical do bloco mais perto da câmara (a da frente): as
 * etiquetas ficam à esquerda dela, sem se juntarem ao fundo. Devolve [x, z].
 */
export function nearestCorner(camera: Vec3, halfW: number, halfD: number): [number, number] {
  let best: [number, number] = [-halfW, halfD];
  let bestDistance = Infinity;
  for (const [x, z] of [
    [-halfW, -halfD],
    [halfW, -halfD],
    [-halfW, halfD],
    [halfW, halfD],
  ] as const) {
    const dx = camera[0] - x;
    const dy = camera[1];
    const dz = camera[2] - z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d < bestDistance) {
      bestDistance = d;
      best = [x, z];
    }
  }
  return best;
}

/** Uma etiqueta: a sua âncora já projetada (coordenadas normalizadas, -1 a 1) e o seu tamanho em px. */
export interface LabelAnchor {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
}

/** Onde fica: `translate` em px, ou null quando a âncora está fora do volume da câmara. */
export interface LabelPlacement {
  visible: boolean;
  translate: [number, number] | null;
}

/**
 * Coloca as etiquetas de cima para baixo. As que ficariam por cima da
 * anterior escondem-se (a de 0 km fica sempre). Uma etiqueta que ainda não
 * existe (null) fica de fora e não conta para as seguintes.
 */
export function placeDepthLabels(
  anchors: (LabelAnchor | null)[],
  screen: { width: number; height: number },
): (LabelPlacement | null)[] {
  let lastBottom = -Infinity;
  return anchors.map((a) => {
    if (!a) return null;
    if (a.z > 1 || a.z < -1) return { visible: false, translate: null };
    const sx = ((a.x + 1) / 2) * screen.width;
    const sy = ((1 - a.y) / 2) * screen.height;
    const x = Math.max(4, Math.min(sx - a.width - 6, screen.width - a.width - 4));
    const top = sy - a.height / 2;
    const visible = sy >= 0 && sy <= screen.height && top >= lastBottom + 2;
    if (visible) lastBottom = top + a.height;
    return { visible, translate: [Math.round(x), Math.round(sy - a.height / 2)] };
  });
}
