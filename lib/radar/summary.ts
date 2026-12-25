import "server-only";

import { radarGrid, radarGridDistricts, RADAR_GRID_SIZE } from "@/data/radar-grid";

import type { RainTile } from "./rain";
import { rainLevels, type RainLevel } from "./scale";

/** A chuva num distrito, segundo uma imagem do radar. */
export interface DistrictRain {
  /** A intensidade mais forte que se nota no distrito. */
  level: RainLevel;
  /** A parte do distrito em que chove (0 a 1). */
  share: number;
}

/**
 * Menos do que isto do distrito não conta (~55 km² em Lisboa, 200 em Beja):
 * tanto pode ser um aguaceiro isolado como um eco que não é chuva.
 */
const MIN_SHARE = 0.02;

/** Os mosaicos de que o resumo precisa ("x/y" no zoom RADAR_GRID_ZOOM). */
export const summaryTiles = Object.keys(radarGrid);

/** Em que distritos chove, e com que intensidade; os distritos sem chuva não aparecem. */
export function rainByDistrict(tiles: Record<string, RainTile>): Record<string, DistrictRain> {
  // Por distrito: quantos píxeis tem cada intensidade (0 a 4).
  const counts = radarGridDistricts.map(() => [0, 0, 0, 0, 0]);
  for (const [key, spans] of Object.entries(radarGrid)) {
    const tile = tiles[key];
    if (!tile) throw new Error(`Falta o mosaico ${key} do radar`);
    for (let i = 0; i < spans.length; i += 4) {
      const [row, from, to, district] = spans.slice(i, i + 4) as [number, number, number, number];
      for (let x = from; x <= to; x++) counts[district]![tile[row * RADAR_GRID_SIZE + x]!]! += 1;
    }
  }

  const rain: Record<string, DistrictRain> = {};
  counts.forEach((byLevel, i) => {
    const total = byLevel.reduce((a, b) => a + b, 0);
    /** A parte do distrito com esta intensidade ou mais. */
    const atLeast = (level: number) => byLevel.slice(level).reduce((a, b) => a + b, 0) / total;
    const level = rainLevels.find((l) => atLeast(l) >= MIN_SHARE);
    if (level) rain[radarGridDistricts[i]!] = { level, share: Math.round(atLeast(1) * 100) / 100 };
  });
  return rain;
}
