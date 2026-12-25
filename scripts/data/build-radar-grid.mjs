/**
 * Gera data/radar-grid.ts a partir de public/geo/distritos.json (CAOP 2025, DGT):
 * que píxeis das imagens do radar de chuva ficam em cada distrito, para o
 * servidor poder dizer em palavras onde chove (lib/radar/summary.ts).
 *
 * Correr depois de atualizar os limites: node scripts/data/build-radar-grid.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";

/** Zoom 5 com 512 píxeis por mosaico: um píxel tem ~1,9 km, perto da resolução do radar. */
const ZOOM = 5;
const SIZE = 512;

const geo = JSON.parse(readFileSync("public/geo/distritos.json", "utf8"));
const slugs = [...new Set(geo.features.map((f) => f.properties.slug))];

/** Longitude e latitude em píxeis do mundo inteiro (projeção web Mercator). */
const world = 2 ** ZOOM * SIZE;
const toPixel = ([lon, lat]) => {
  const r = (lat * Math.PI) / 180;
  return [((lon + 180) / 360) * world, ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * world];
};

/** Troços de cada linha de píxeis dentro de uma forma: [linha, de, até], pelo centro do píxel. */
function* spans(rings) {
  const ys = rings.flat().map(([, y]) => y);
  for (let row = Math.floor(Math.min(...ys)); row <= Math.ceil(Math.max(...ys)); row++) {
    const y = row + 0.5;
    const cuts = [];
    for (const ring of rings)
      for (let i = 1; i < ring.length; i++) {
        const [[x1, y1], [x2, y2]] = [ring[i - 1], ring[i]];
        if (y1 > y !== y2 > y) cuts.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
      }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const from = Math.ceil(cuts[i] - 0.5);
      const to = Math.floor(cuts[i + 1] - 0.5);
      if (to >= from) yield [row, from, to];
    }
  }
}

/** Por mosaico "x/y": linha, de, até e índice do distrito, tudo seguido. */
const tiles = {};
const pixels = Object.fromEntries(slugs.map((s) => [s, 0]));
for (const { properties, geometry } of geo.features) {
  const shapes = geometry.type === "MultiPolygon" ? geometry.coordinates : [geometry.coordinates];
  for (const shape of shapes)
    for (const [row, from, to] of spans(shape.map((ring) => ring.map(toPixel))))
      // Um troço pode passar de um mosaico para o seguinte.
      for (let x = Math.floor(from / SIZE); x <= Math.floor(to / SIZE); x++) {
        const start = Math.max(from, x * SIZE) - x * SIZE;
        const end = Math.min(to, (x + 1) * SIZE - 1) - x * SIZE;
        const key = `${x}/${Math.floor(row / SIZE)}`;
        (tiles[key] ??= []).push([row % SIZE, start, end, slugs.indexOf(properties.slug)]);
        pixels[properties.slug] += end - start + 1;
      }
}

const body = Object.entries(tiles)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([key, rows]) => `  "${key}": [${rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]).join()}],`)
  .join("\n");
writeFileSync(
  "data/radar-grid.ts",
  `// Gerado por scripts/data/build-radar-grid.mjs a partir de public/geo/distritos.json (CAOP 2025, DGT). Não editar à mão.

/** Zoom e tamanho dos mosaicos a que a grelha corresponde. */
export const RADAR_GRID_ZOOM = ${ZOOM};
export const RADAR_GRID_SIZE = ${SIZE};

/** Os distritos, pela ordem dos índices da grelha. */
export const radarGridDistricts = ${JSON.stringify(slugs)};

/** Por mosaico "x/y": linha, coluna inicial, coluna final e índice do distrito, tudo seguido. */
// prettier-ignore
export const radarGrid: Record<string, number[]> = {
${body}
};
`,
);
console.log("píxeis por distrito:", pixels);
