/*
 * Gera data/concelho-towns.ts (a sede de cada concelho: ponto e altitude) e
 * data/station-altitudes.ts (a altitude de cada estação do IPMA). Servem para
 * escolher a estação que melhor descreve o tempo onde as pessoas vivem: o
 * centro geográfico de um concelho cai muitas vezes na serra (na Horta, a
 * estação mais próxima do centro está a 880 m; a cidade, ao nível do mar).
 *
 * A sede é o local de previsão do próprio concelho no IPMA. Nas ilhas alguns
 * concelhos não têm um (ou têm-no longe da vila): esses estão em `towns`, com
 * as coordenadas do OpenStreetMap. As altitudes vêm da Open-Meteo (modelo
 * Copernicus, 90 m).
 *
 * Uso: node scripts/data/build-weather-places.mjs   (só é preciso se o IPMA
 * abrir ou mudar estações, ou se a CAOP mudar)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Sedes sem local de previsão próprio no IPMA, ou com ele longe da vila (Calheta: Ponta do Pargo). */
const towns = {
  3101: [-17.1783, 32.7219], // Calheta
  3107: [-17.065, 32.6701], // Ribeira Brava
  4201: [-25.5784, 37.747], // Lagoa
  4204: [-25.2452, 37.7469], // Povoação
  4205: [-25.5195, 37.8225], // Ribeira Grande
  4206: [-25.4357, 37.7152], // Vila Franca do Campo
  4302: [-27.0603, 38.731], // Praia da Vitória
  4501: [-28.0188, 38.6055], // Calheta de São Jorge
  4601: [-28.2533, 38.3994], // Lajes do Pico
  4603: [-28.3196, 38.5259], // São Roque do Pico
  4801: [-31.1771, 39.378], // Lajes das Flores
};

/** Picos da Madeira e ilhas desabitadas: não são sede de nenhum concelho. */
const notForPeople = new Set(["Bica da Cana", "Areeiro", "Ilhas Selvagens"]);

async function json(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}

/** Altitude (m) de cada ponto [lon, lat], em pedidos de 100. */
async function altitudes(points) {
  const out = [];
  for (let i = 0; i < points.length; i += 100) {
    const part = points.slice(i, i + 100);
    const { elevation } = await json(
      `https://api.open-meteo.com/v1/elevation?latitude=${part.map((p) => p[1]).join(",")}&longitude=${part.map((p) => p[0]).join(",")}`,
    );
    out.push(...elevation.map((m) => Math.round(m)));
  }
  return out;
}

const dico = JSON.parse(readFileSync(join(root, "data/dico.json"), "utf8"));
const locations = await json("https://api.ipma.pt/public-data/forecast/locations.json");
const places = dico.map(([code, name]) => {
  const own = locations
    .filter(
      (l) =>
        l.idDistrito === Number(code.slice(0, 2)) &&
        l.idConcelho === Number(code.slice(2)) &&
        !notForPeople.has(l.local),
    )
    .sort((a, b) => a.globalIdLocal - b.globalIdLocal);
  const pick = own.find((l) => l.globalIdLocal % 100 === 0) ?? own[0];
  const point = towns[code] ?? (pick && [Number(pick.longitude), Number(pick.latitude)]);
  if (!point) throw new Error(`Sem sede para ${code} ${name}: acrescentar a \`towns\``);
  return { code, point };
});
const placeAltitudes = await altitudes(places.map((p) => p.point));

writeFileSync(
  join(root, "data/concelho-towns.ts"),
  `/*
 * Gerado por scripts/data/build-weather-places.mjs: [DICO, lon, lat, altitude
 * em metros] da sede de cada concelho.
 */
export const concelhoTowns: [string, number, number, number][] = [
${places.map((p, i) => `  ["${p.code}", ${p.point[0]}, ${p.point[1]}, ${placeAltitudes[i]}],`).join("\n")}
];
`,
);

const { features } = await json(
  "https://api.ipma.pt/open-data/observation/meteorology/stations/obs-surface.geojson",
);
const stations = [
  ...new Map(features.map((f) => [f.properties.idEstacao, f.geometry.coordinates])),
].sort((a, b) => a[0] - b[0]);
const stationAltitudes = await altitudes(stations.map(([, point]) => point));

writeFileSync(
  join(root, "data/station-altitudes.ts"),
  `/*
 * Gerado por scripts/data/build-weather-places.mjs: a altitude (m) de cada
 * estação do IPMA, pelo idEstacao.
 */
export const stationAltitudes: Record<number, number> = {
${stations.map(([id], i) => `  ${id}: ${stationAltitudes[i]},`).join("\n")}
};
`,
);
console.log(`${places.length} concelhos, ${stations.length} estações`);
