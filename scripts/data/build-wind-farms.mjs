/**
 * Gera data/wind-farms.ts: onde há turbinas eólicas em Portugal e no que se vê
 * de Espanha nos mapas. As pás a rodar aparecem nos radares meteorológicos como
 * chuva parada no mesmo sítio, e o mapa do radar tira-as (lib/radar/clutter.ts).
 *
 * Turbinas do OpenStreetMap (ODbL), pedidas ao Overpass (https://overpass-api.de)
 * e guardadas num ficheiro:
 *
 *   [out:json][timeout:90];
 *   node["power"="generator"]["generator:source"="wind"](32,-32,43.6,-4.5);
 *   out skel;
 *
 * Depois: node scripts/data/build-wind-farms.mjs caminho/para/turbinas.json
 */
import { readFileSync, writeFileSync } from "node:fs";

const [file] = process.argv.slice(2);
if (!file) throw new Error("Falta o caminho do ficheiro das turbinas (ver o início do script)");

/** Zoom 5 com 512 píxeis por mosaico, como data/radar-grid.ts: um píxel tem ~1,9 km. */
const ZOOM = 5;
const SIZE = 512;
/**
 * O eco de uma turbina espalha-se: a 25/12/2026, numa noite sem chuva no
 * continente, 99% dos ecos parados estavam a 2 píxeis (~4 km) ou menos de uma.
 */
const RADIUS = 2;

const world = 2 ** ZOOM * SIZE;
const near = new Set();
const turbines = JSON.parse(readFileSync(file, "utf8")).elements;
for (const { lat, lon } of turbines) {
  const r = (lat * Math.PI) / 180;
  const x = Math.floor(((lon + 180) / 360) * world);
  const y = Math.floor(((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * world);
  for (let dy = -RADIUS; dy <= RADIUS; dy++)
    for (let dx = -RADIUS; dx <= RADIUS; dx++)
      if (dx * dx + dy * dy <= RADIUS * RADIUS) near.add((y + dy) * world + x + dx);
}

/** Troços seguidos de cada linha: linha, de e até, tudo seguido. */
const spans = [];
let last;
for (const at of [...near].sort((a, b) => a - b)) {
  if (last && at === last.at + 1) {
    last.at = at;
    spans[spans.length - 1] += 1;
    continue;
  }
  spans.push(Math.floor(at / world), at % world, at % world);
  last = { at };
}

writeFileSync(
  "data/wind-farms.ts",
  `// Gerado por scripts/data/build-wind-farms.mjs a partir das turbinas do OpenStreetMap (ODbL). Não editar à mão.

/** Zoom e tamanho dos mosaicos a que os píxeis correspondem. */
export const WIND_FARMS_ZOOM = ${ZOOM};
export const WIND_FARMS_SIZE = ${SIZE};

/** Os píxeis do mundo a ~4 km ou menos de uma turbina: linha, coluna inicial e coluna final, tudo seguido. */
// prettier-ignore
export const windFarms: number[] = [${spans.join()}];
`,
);
console.log(`${turbines.length} turbinas, ${near.size} píxeis, ${spans.length / 3} troços`);
