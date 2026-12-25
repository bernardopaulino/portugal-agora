import "server-only";

import { z } from "zod";

import { RADAR_GRID_ZOOM } from "@/data/radar-grid";
import { fetchBytes } from "@/lib/http/fetch-json";
import type { RadarFrame } from "@/lib/radar/playlist";
import { readRainTile } from "@/lib/radar/rain";
import { rainByDistrict, summaryTiles, type DistrictRain } from "@/lib/radar/summary";
import { RADAR_ORIGIN, RADAR_PATH, radarTileUrl } from "@/lib/radar/tiles";

/*
 * Radar de chuva (RainViewer, que junta os radares meteorológicos de cada
 * país; em Portugal, os do IPMA). A API diz que imagens há (as últimas 2 horas,
 * de 10 em 10 min, ~5 min depois da hora); o browser pede as imagens
 * diretamente. Não há previsão. Gratuito para projetos pessoais e pequenos,
 * com uma ligação ao RainViewer junto do mapa.
 */

export const RAINVIEWER_URL = "https://api.rainviewer.com/public/weather-maps.json";

export const rainviewerSchema = z.object({
  // Outro servidor de imagens seria recusado pela CSP: é uma falha da fonte, e vê-se.
  host: z.literal(RADAR_ORIGIN),
  radar: z.object({
    past: z.array(z.object({ time: z.number().int(), path: z.string().regex(RADAR_PATH) })).min(1),
  }),
});

export interface Radar {
  /** Da mais antiga para a mais recente. */
  frames: RadarFrame[];
  /**
   * Onde chove na imagem mais recente, por distrito (os sem chuva não aparecem).
   * null se não foi possível ler essa imagem.
   */
  rain: Record<string, DistrictRain> | null;
}

export function normalizeFrames(raw: z.infer<typeof rainviewerSchema>): RadarFrame[] {
  return raw.radar.past
    .map(({ time, path }) => ({ time: new Date(time * 1000).toISOString(), path }))
    .sort((a, b) => a.time.localeCompare(b.time));
}

/** As imagens saem dos servidores pouco depois das 2 horas; ao fim de 3 já não servem. */
const MAX_AGE_MS = 3 * 3_600_000;

export function dropOldFrames(radar: Radar, now: Date): Radar {
  const frames = radar.frames.filter((f) => now.getTime() - Date.parse(f.time) < MAX_AGE_MS);
  return { frames, rain: frames.length > 0 ? radar.rain : null };
}

/** Lê uma imagem do radar e diz em que distritos chove. null se ela não se conseguir ler. */
export async function rainIn(
  frame: RadarFrame,
  fetchImpl?: typeof fetch,
): Promise<Record<string, DistrictRain> | null> {
  try {
    const tiles = await Promise.all(
      summaryTiles.map(async (key) => {
        const [x, y] = key.split("/").map(Number) as [number, number];
        const z = RADAR_GRID_ZOOM;
        const png = await fetchBytes(radarTileUrl(frame.path, z, x, y), {
          timeoutMs: 6000,
          fetchImpl,
        });
        return [key, await readRainTile(png, { z, x, y })];
      }),
    );
    return rainByDistrict(Object.fromEntries(tiles));
  } catch (error) {
    // Sem o resumo, o mapa continua a funcionar.
    console.error("[fonte rainviewer] resumo", error instanceof Error ? error.message : error);
    return null;
  }
}
