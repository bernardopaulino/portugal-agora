/*
 * De onde vêm as imagens do radar de chuva (RainViewer). Sem imports: o
 * next.config.ts também lê a origem daqui, para a Content-Security-Policy.
 */

/** O único servidor de imagens aceite: é o que a CSP deixa o browser pedir. */
export const RADAR_ORIGIN = "https://tilecache.rainviewer.com";

export const RADAR_TILE_SIZE = 512;

/**
 * Zoom máximo pedido: mais perto, o mapa amplia estas imagens. A API vai até 7,
 * mas aceita 100 pedidos por minuto, e no 6 ver as últimas 2 horas num ecrã
 * grande já são 63. No 5 um píxel tem ~1,9 km e são as mesmas imagens do
 * resumo por distrito (data/radar-grid.ts): o mapa e o texto dizem o mesmo.
 */
export const RADAR_MAX_ZOOM = 5;

/** O caminho de uma imagem, como a API o dá: "/v2/radar/1a2b3c". */
export const RADAR_PATH = /^\/v2\/radar\/[\w-]+$/;

/**
 * Um mosaico de uma imagem do radar: cores "Universal Blue" (2), sem
 * suavização nem cores à parte para a neve (0_0), para cada píxel ter a cor
 * exata da sua intensidade (lib/radar/scale.ts).
 */
export const radarTileUrl = (path: string, z: number, x: number, y: number) =>
  `${RADAR_ORIGIN}${path}/${RADAR_TILE_SIZE}/${z}/${x}/${y}/2/0_0.png`;
