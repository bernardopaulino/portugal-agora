import { addProtocol, type RequestParameters } from "maplibre-gl";

import type { RainLevel } from "@/lib/radar/scale";
import { RADAR_TILE_SIZE, radarTileUrl } from "@/lib/radar/tiles";

import { mapPalette } from "./live-map/palette";

/*
 * As imagens do radar de chuva, por um protocolo próprio
 * ("radar://tema/v2/radar/…/z/x/y"): pedem-se ao RainViewer, lê-se a
 * intensidade da chuva em cada píxel e pinta-se com as cores do site
 * (lib/radar/scale.ts diz porquê). O leitor só é descarregado aqui, com o
 * radar aberto.
 */

type Theme = keyof typeof mapPalette;

/** O endereço dos mosaicos de uma imagem, nas cores de um tema. */
export const radarTiles = (theme: Theme, path: string) => `radar://${theme}${path}/{z}/{x}/{y}`;

const ADDRESS = /^radar:\/\/(light|dark)(\/.+)\/(\d+)\/(\d+)\/(\d+)$/;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

async function loadTile(params: RequestParameters, abort: AbortController) {
  const [, theme, path, ...address] = params.url.match(ADDRESS)!;
  const [z, x, y] = address.map(Number) as [number, number, number];
  const [{ readRainTile }, response] = await Promise.all([
    import("@/lib/radar/rain"),
    fetch(radarTileUrl(path!, z, x, y), { signal: abort.signal }),
  ]);
  // Uma imagem que falta não é uma imagem sem chuva: o mapa recebe o erro e diz-se.
  if (!response.ok) throw new Error(`Radar: HTTP ${response.status}`);
  const levels = await readRainTile(await response.arrayBuffer(), { z, x, y });
  if (levels.every((level) => level === 0))
    return { data: await createImageBitmap(new ImageData(1, 1)) };

  const { rain } = mapPalette[theme as Theme];
  const colors = [1, 2, 3, 4].map((level) => rgb(rain[level as RainLevel]));
  const image = new ImageData(RADAR_TILE_SIZE, RADAR_TILE_SIZE);
  levels.forEach((level, i) => {
    if (level > 0) image.data.set([...colors[level - 1]!, 255], i * 4);
  });
  return { data: await createImageBitmap(image) };
}

let registered = false;
export function registerRadarProtocol() {
  if (registered) return;
  registered = true;
  addProtocol("radar", loadTile);
}
