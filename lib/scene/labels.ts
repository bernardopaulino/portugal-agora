/*
 * As etiquetas em HTML por cima da cena: onde ficam no ecrã e quando se
 * veem.
 */

/** A etiqueta de um distrito flutua esta altura acima do topo dele. */
export const LABEL_LIFT = 20;

/** De coordenadas normalizadas (-1 a 1, y para cima) para px no ecrã. */
export function toScreen(nx: number, ny: number, width: number, height: number): [number, number] {
  return [((nx + 1) / 2) * width, ((1 - ny) / 2) * height];
}

/**
 * A opacidade de uma etiqueta: escondida atrás da câmara; a do distrito
 * apontado sempre à vista; os nomes das ilhas só dentro do espaço do mapa.
 */
export function labelOpacity({
  inFront,
  pointed,
  inBand,
  islands,
}: {
  inFront: boolean;
  pointed: boolean;
  inBand: boolean;
  islands: number;
}): string {
  if (!inFront) return "0";
  if (pointed) return "1";
  return String(inBand ? islands : 0);
}

export const labelTransform = (sx: number, sy: number) =>
  `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
