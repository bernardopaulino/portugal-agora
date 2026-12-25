import { dropWindEchoes, type TileAddress } from "./clutter";
import { decodePng } from "./png";
import { pixelLevel } from "./scale";
import { RADAR_TILE_SIZE } from "./tiles";

/** A intensidade da chuva em cada píxel de um mosaico do radar (0 a 4), linha a linha. */
export type RainTile = Uint8Array;

/** Lê um mosaico do radar: onde chove e com que intensidade, já sem os parques eólicos. */
export async function readRainTile(png: ArrayBuffer, address: TileAddress): Promise<RainTile> {
  const { width, height, data } = await decodePng(png);
  if (width !== RADAR_TILE_SIZE || height !== RADAR_TILE_SIZE)
    throw new Error(`Mosaico do radar com ${width}×${height} píxeis`);
  const levels = new Uint8Array(width * height);
  for (let i = 0; i < levels.length; i++) {
    const p = i * 4;
    // Quase tudo é transparente: só se olha para a cor do que não é.
    if (data[p + 3]) levels[i] = pixelLevel(data[p]!, data[p + 1]!, data[p + 2]!, data[p + 3]!);
  }
  dropWindEchoes(levels, RADAR_TILE_SIZE, address);
  return levels;
}
