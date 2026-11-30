/*
 * O mundo da cena: o viewBox do boletim (840 × 1000, y para baixo) centrado
 * na origem e com y para norte, e as medidas do que se desenha nele.
 */

export const MAP_W = 840;
export const MAP_H = 1000;

/** Do viewBox (y para baixo) para o mundo da cena (y para norte, centrado). */
export const toWorld = (x: number, y: number): [number, number] => [x - MAP_W / 2, MAP_H / 2 - y];

/** Um ponto 2D (o THREE.Vector2 serve). */
export interface Point {
  x: number;
  y: number;
}

/** As posições (x, y, z) de uma linha fechada à volta de um anel, no plano z = 0. */
export const closedRingPositions = (ring: Point[]): number[] =>
  [...ring, ring[0]!].flatMap((p) => [p.x, p.y, 0]);

/** Os cantos de uma caixa (x, y, largura, altura), pela ordem do contorno. */
export function boxRing([x, y, w, h]: [number, number, number, number]): Point[] {
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];
}

/** Chão: segmentos (pares de pontos x, y, z) de uma grelha quadrada, um pouco abaixo do mapa. */
export function gridPositions(radius = 3000, step = 60, z = -1): number[] {
  const p: number[] = [];
  for (let i = -radius; i <= radius; i += step)
    p.push(i, -radius, z, i, radius, z, -radius, i, z, radius, i, z);
  return p;
}

/** Altura da coluna de luz de um incêndio: cresce com os operacionais. */
export const beamHeight = (people: number) => 34 + Math.sqrt(people) * 7;

/** Raio do anel de um sismo: cresce com a magnitude acima de 2. */
export const ringScale = (magnitude: number) => 10 + Math.max(0, magnitude - 2) * 7;

/** Onde fica o nome de uma região: no canto de cima da sua caixa, um pouco acima. */
export const regionLabelPoint = ([x, y]: [number, number, number, number]): [number, number] => [
  x + 4,
  y - 14,
];
