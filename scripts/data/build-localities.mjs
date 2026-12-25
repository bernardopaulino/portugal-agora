/*
 * Gera public/geo/localidades.json: as freguesias e as localidades de cada
 * concelho, para a pesquisa do cabeçalho ("Ericeira" abre a página de Mafra).
 *
 * Fonte: GeoNames (CC BY 4.0). Os lugares habitados, as freguesias de hoje e
 * as de antes das uniões de 2013, que muita gente ainda usa ("Moscavide").
 * Ficam de fora:
 * - os lugares sem concelho no GeoNames (o ponto deles é pouco certo);
 * - os que o GeoNames põe num concelho e o ponto cai noutro: mais vale não
 *   aparecer do que levar ao concelho errado;
 * - as praias: a lista é incompleta e tem nomes repetidos (só há um "Praia do
 *   Guincho", e é o de Torres Vedras).
 *
 * Por concelho (DICO), três listas de nomes separados por "|", da mais para a
 * menos procurada: sítios com 5000 ou mais habitantes; freguesias e sítios com
 * 1000 ou mais; o resto. É com elas que a pesquisa ordena nomes repetidos.
 *
 * Uso (só é preciso quando mudarem as freguesias):
 *   1. descarregar e abrir https://download.geonames.org/export/dump/PT.zip
 *   2. node scripts/data/build-localities.mjs caminho/para/PT.txt
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const source = process.argv[2];
if (!source) throw new Error("Falta o caminho do PT.txt do GeoNames (ver o topo do ficheiro).");

const dico = JSON.parse(readFileSync(join(root, "data/dico.json"), "utf8"));
const concelhoName = new Map(dico.map(([code, name]) => [code, name]));
const shapes = JSON.parse(readFileSync(join(root, "public/geo/concelhos.json"), "utf8"));

/**
 * Sítios conhecidos que faltam no GeoNames, ou que lá têm outro nome ou outra
 * grafia ("São Pedro de Rates" está como "Rates"): [concelho (DICO), nome].
 * Escolhidos por comparação com as listas de cidades e vilas da Wikipédia e
 * com as freguesias da CAOP 2025 (dezembro de 2026).
 */
const EXTRA = [
  ["0109", "Mosteirô"],
  ["0110", "Praia da Barra"],
  ["0111", "Buçaco"],
  ["0113", "Vila Chã de São Roque"],
  ["0115", "São João de Ovar"],
  ["0209", "Mina de São Domingos"],
  ["0305", "Fermil de Basto"],
  ["0305", "Gandarela de Basto"],
  ["0308", "Caldas das Taipas"],
  ["0308", "Pevidém"],
  ["0310", "Caldas do Gerês"],
  ["0310", "Gerês"],
  ["0310", "Termas do Gerês"],
  ["0605", "Cova-Gala"],
  ["0803", "Arrifana"],
  ["0805", "Praia de Faro"],
  ["0806", "Praia do Carvoeiro"],
  ["0811", "Praia da Rocha"],
  ["0912", "Paranhos da Beira"],
  ["1105", "Guincho"],
  ["1106", "Telheiras"],
  ["1111", "Agualva-Cacém"],
  ["1111", "Praia Grande"],
  ["1303", "Barrosas"],
  ["1307", "Vila de Alpendorada"],
  ["1313", "A Ver-o-Mar"],
  ["1313", "São Pedro de Rates"],
  ["1314", "São Martinho do Campo"],
  ["1314", "Vila das Aves"],
  ["1318", "Vila do Coronado"],
  ["1414", "Vila da Marmeleira"],
  ["1421", "Vilar dos Prazeres"],
  ["1503", "Monte da Caparica"],
  ["1509", "Cercal do Alentejo"],
  ["1509", "Vila Nova de Santo André"],
  ["1512", "Vila Fresca de Azeitão"],
  ["1512", "Vila Nogueira de Azeitão"],
  ["1609", "Vila Nova de Anha"],
  ["1706", "Pitões das Júnias"],
  ["3108", "Garajau"],
  ["4401", "Vila da Praia"],
  ["4501", "Vila do Topo"],
];

const simplify = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** "União das freguesias de Quinta Do Conde" → "Quinta do Conde". */
const clean = (name) =>
  name
    .replace(/^Uni[ãa]o d[ae]s? freguesias d(?:e|a|o|as|os) /i, "")
    .replace(/^S\. /, "São ")
    .replace(/(?<=\s)(Do|Da|De|Dos|Das|E)(?=\s)|(?<=-)[AO](?=-)/g, (word) => word.toLowerCase())
    .replace(/\s+/g, " ")
    .trim();

function hits([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const polygons = shapes.features.map((f) => {
  const parts = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const points = parts.flatMap((p) => p[0]);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return {
    code: f.properties.dico,
    parts,
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
  };
});
/** O concelho cuja forma contém o ponto (nenhum, no mar ou no recorte da costa). */
const concelhoAt = ([x, y]) =>
  polygons.find(
    ({ parts, box }) =>
      x >= box[0] &&
      x <= box[2] &&
      y >= box[1] &&
      y <= box[3] &&
      parts.some((p) => hits([x, y], p[0]) && !p.slice(1).some((hole) => hits([x, y], hole))),
  )?.code;

/** DICO → nome simplificado → { name, tier } */
const found = new Map(dico.map(([code]) => [code, new Map()]));
function add(code, name, tier) {
  const key = simplify(name);
  if (!key || key === simplify(concelhoName.get(code))) return;
  // "União das freguesias da cidade de Santarém": é o próprio concelho.
  if (/^cidade de /i.test(name)) return;
  const names = found.get(code);
  const known = names.get(key);
  // Fica a grafia de quem chega primeiro: as escolhidas à mão e depois as freguesias.
  names.set(key, { name: known?.name ?? name, tier: Math.min(tier, known?.tier ?? 2) });
}

const rows = readFileSync(source, "utf8")
  .split("\n")
  .map((line) => line.split("\t"))
  .filter((r) => concelhoName.has(r[11]))
  .map((r) => ({
    name: r[1],
    point: [Number(r[5]), Number(r[4])],
    kind: r[6] === "P" ? "place" : r[7],
    code: r[7],
    dico: r[11],
    population: Number(r[14]) || 0,
  }));
const tierOf = (population, otherwise) =>
  population >= 5000 ? 0 : population >= 1000 ? 1 : otherwise;

for (const [code, name] of EXTRA) {
  if (!concelhoName.has(code)) throw new Error(`Concelho desconhecido: ${code} (${name})`);
  add(code, name, 1);
}
for (const kind of ["ADM3", "ADM3H"])
  for (const r of rows.filter((row) => row.kind === kind))
    // As uniões não sobem com a soma dos habitantes: quem procura escreve o nome de uma delas.
    add(r.dico, clean(r.name), /^Uni[ãa]o /.test(r.name) ? 1 : tierOf(r.population, 1));

let elsewhere = 0;
for (const r of rows) {
  // PPLC é Lisboa (em inglês); PPLH e PPLQ já não existem ou estão abandonados.
  if (r.kind !== "place" || ["PPLC", "PPLH", "PPLQ"].includes(r.code)) continue;
  const at = concelhoAt(r.point);
  if (at && at !== r.dico) elsewhere++;
  else add(r.dico, clean(r.name), tierOf(r.population, 2));
}
const out = {};
let total = 0;
for (const [code, names] of found) {
  const tiers = [[], [], []];
  for (const { name, tier } of names.values()) tiers[tier].push(name);
  total += names.size;
  out[code] = tiers.map((list) => list.sort((a, b) => a.localeCompare(b, "pt")).join("|"));
}
const file = join(root, "public/geo/localidades.json");
// Um concelho por linha: assim vê-se no git o que mudou.
writeFileSync(
  file,
  `{\n${Object.entries(out)
    .map(([code, tiers]) => `${JSON.stringify(code)}:${JSON.stringify(tiers)}`)
    .join(",\n")}\n}\n`,
);
console.log(
  `${total} nomes em ${found.size} concelhos; ${elsewhere} postos de lado (ponto noutro concelho).`,
);
