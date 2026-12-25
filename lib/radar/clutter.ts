import { WIND_FARMS_SIZE, WIND_FARMS_ZOOM, windFarms } from "@/data/wind-farms";

/*
 * As pás das turbinas eólicas aparecem no radar como chuva parada no mesmo
 * sítio, às vezes "forte". Medido a 25/12/2026, numa noite sem chuva no
 * continente: 92% dos ecos em terra estavam a menos de 4 km de uma turbina.
 * Aqui saem as manchas pequenas que assentam em parques eólicos; numa zona de
 * chuva a sério, que passa por cima deles, só se corrige a intensidade.
 */

export interface TileAddress {
  z: number;
  x: number;
  y: number;
}

/** Uma mancha maior do que isto (~525 km²) é chuva, esteja onde estiver. */
const MAX_PATCH = 150;
/** A parte da mancha que tem de estar em cima de turbinas para sair. */
const MIN_ON_WIND = 0.5;

const WORLD = 2 ** WIND_FARMS_ZOOM * WIND_FARMS_SIZE;
let wind: Set<number> | undefined;
/** Os píxeis do mundo (no zoom da máscara) perto de turbinas. */
function windPixels(): Set<number> {
  if (wind) return wind;
  wind = new Set();
  for (let i = 0; i < windFarms.length; i += 3)
    for (let x = windFarms[i + 1]!; x <= windFarms[i + 2]!; x++)
      wind.add(windFarms[i]! * WORLD + x);
  return wind;
}

/** Tira de um mosaico (0 a 4 em cada píxel) os ecos dos parques eólicos. Altera-o. */
export function dropWindEchoes(levels: Uint8Array, size: number, { z, x, y }: TileAddress): void {
  const pixels = windPixels();
  const scale = 2 ** (WIND_FARMS_ZOOM - z);
  const onWind = (at: number) => {
    const column = Math.floor((x * size + (at % size) + 0.5) * scale);
    const row = Math.floor((y * size + Math.floor(at / size) + 0.5) * scale);
    return pixels.has(row * WORLD + column);
  };
  // O tamanho máximo é em píxeis da máscara; noutro zoom, a mesma área tem mais ou menos píxeis.
  const maxPatch = MAX_PATCH / scale ** 2;

  // 0: por ver; 1: de uma mancha pequena já resolvida; 2: de uma mancha grande.
  const seen = new Uint8Array(levels.length);
  for (let start = 0; start < levels.length; start++) {
    if (levels[start] === 0 || seen[start] !== 0 || !onWind(start)) continue;
    // A mancha: os píxeis com chuva que se tocam, até se ver que é grande.
    const patch = [start];
    seen[start] = 1;
    let big = false;
    for (let i = 0; i < patch.length && !big; i++) {
      const at = patch[i]!;
      const column = at % size;
      for (let dy = -size; dy <= size; dy += size)
        for (let dx = -1; dx <= 1; dx++) {
          const next = at + dy + dx;
          if (column + dx < 0 || column + dx >= size || !levels[next]) continue;
          if (seen[next] === 2) big = true;
          else if (seen[next] === 0) {
            seen[next] = 1;
            patch.push(next);
          }
        }
      big ||= patch.length > maxPatch;
    }

    const wet = patch.filter((at) => !onWind(at));
    if (!big && wet.length / patch.length <= 1 - MIN_ON_WIND) {
      for (const at of patch) levels[at] = 0;
      continue;
    }
    // Chuva a sério: em cima das turbinas, no máximo a intensidade que há à volta.
    const strongest = wet.reduce((max, at) => Math.max(max, levels[at]!), 0);
    for (const at of patch) {
      if (big) seen[at] = 2;
      if (strongest > 0 && levels[at]! > strongest) levels[at] = strongest;
    }
  }
}
