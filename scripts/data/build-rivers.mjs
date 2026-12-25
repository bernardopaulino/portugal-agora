/**
 * Gera data/rivers.ts: os pontos onde a Agência Portuguesa do Ambiente mede o
 * caudal dos rios (SNIRH) e os caudais a partir dos quais está acima do normal.
 *
 * Os limites vêm do histórico do próprio ponto, desde outubro de 1997. Só entra
 * um ponto com 15 anos completos e quase sem falhas no último ano; senão, o
 * script falha. É por isso que faltam o Minho, o Vouga ou o Sorraia.
 *
 * Não usamos o modelo GloFAS (Open-Meteo Flood), que tem mais rios e previsão:
 * mudou de versão em dezembro de 2026 sem mudar de nome, e os caudais passaram
 * a ser outros de um dia para o outro (438 → 190 m³/s no Douro).
 *
 * Correr uma vez por ano, em outubro (o ano dos rios vai de outubro a setembro):
 *   node scripts/data/build-rivers.mjs [pasta]
 * Com uma pasta, guarda lá o que descarrega e não volta a pedir o que já lá está.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const [folder] = process.argv.slice(2);

const FROM = "01/10/1997";
const now = new Date();
const TO = now.toISOString().slice(0, 10).split("-").reverse().join("/");
/** O último ano hidrológico já acabado. */
const LAST_YEAR = now.getUTCFullYear() - (now.getUTCMonth() < 9 ? 1 : 0);

/** Parâmetros do SNIRH: caudal médio diário no rio e à saída de uma barragem. */
const FLOW = 1850;
const DAM_OUTFLOW = 212296818;

/*
 * `station`: o código da estação no SNIRH ("site" no endereço dos dados).
 * `concelhos`: os que têm margem no rio perto do ponto (conferidos com o traçado
 * dos rios no OpenStreetMap). Sobretudo para jusante, e também para montante nas
 * barragens da Régua, de Crestuma e de Belver, que não guardam cheias: o que lá
 * entra é o que sai. Ficam de fora os do estuário do Tejo, onde manda a maré.
 */
const SITES = [
  {
    id: "lima-touvedo",
    river: "Lima",
    place: "Touvedo",
    in: "do",
    dam: true,
    station: 1627759476,
    concelhos: ["1606", "1601", "1607", "1609"],
  },
  {
    id: "cavado-canicada",
    river: "Cávado",
    place: "Caniçada",
    in: "da",
    dam: true,
    station: 1627743674,
    concelhos: ["0311", "0310", "0309", "0301", "0313", "0303", "0302", "0306"],
  },
  {
    id: "tamega-torrao",
    river: "Tâmega",
    place: "Torrão",
    in: "do",
    dam: true,
    station: 1627759468,
    concelhos: ["1307", "1311", "1301", "0305", "1705"],
  },
  {
    id: "douro-regua",
    river: "Douro",
    place: "Régua",
    in: "da",
    dam: true,
    station: 1627759340,
    concelhos: [
      ...["1708", "1805", "1704", "1813", "1302", "1804", "1307"],
      // Entre a Valeira e a Régua (Pinhão).
      ...["0403", "1701", "1710", "1815", "1819", "1801"],
    ],
  },
  {
    id: "douro-crestuma",
    river: "Douro",
    place: "Crestuma",
    in: "de",
    dam: true,
    station: 1627751912,
    // Os três primeiros entre o Carrapatelo e Crestuma (Entre-os-Rios).
    concelhos: ["1311", "0106", "0109", "1304", "1317", "1312"],
  },
  {
    id: "mondego-raiva",
    river: "Mondego",
    place: "Raiva",
    in: "da",
    dam: true,
    station: 1627759328,
    concelhos: ["0613", "0617", "0603", "0610", "0615", "0605"],
  },
  {
    id: "zezere-castelo-do-bode",
    river: "Zêzere",
    place: "Castelo do Bode",
    in: "de",
    dam: true,
    station: 1627743896,
    concelhos: ["1418", "1401", "1408", "1420"],
  },
  {
    id: "nabao-matrena",
    river: "Nabão",
    place: "Matrena (Tomar)",
    in: "na",
    station: 1627758606,
    concelhos: ["1418"],
  },
  {
    id: "tejo-belver",
    river: "Tejo",
    riverEn: "Tagus",
    place: "Belver",
    in: "de",
    dam: true,
    station: 1627743544,
    // Os dois primeiros acima de Belver, até à fronteira.
    concelhos: ["0511", "1212", "1209", "1413", "1401", "1408"],
  },
  {
    id: "tejo-almourol",
    river: "Tejo",
    riverEn: "Tagus",
    place: "Almourol",
    in: "em",
    station: 1627743414,
    concelhos: [
      ...["1420", "1412", "1407", "1416", "1404", "1403"],
      ...["1406", "1415", "1405", "1103", "1114", "1101"],
    ],
  },
  {
    id: "guadiana-pedrogao",
    river: "Guadiana",
    place: "Pedrógão",
    in: "do",
    dam: true,
    station: 1627758944,
    concelhos: ["0214", "0210", "0213", "0205", "0209", "0802", "0804"],
  },
];

/** O histórico de um ponto, do ficheiro CSV que o próprio SNIRH oferece: Map de "AAAA-MM-DD" para m³/s. */
async function measured({ id, station, dam }) {
  const file = folder && `${folder}/${id}.csv`;
  if (!file || !existsSync(file)) {
    const url =
      "https://snirh.apambiente.pt/snirh/_dadosbase/site/paraCSV/dados_csv.php" +
      `?sites=${station}&pars=${dam ? DAM_OUTFLOW : FLOW}&tmin=${FROM}&tmax=${TO}&formato=csv`;
    const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
    const text = await response.text();
    // Um pedido de cada vez, com pausa: com 13 ao mesmo tempo, o servidor falhou.
    await new Promise((done) => setTimeout(done, 1000));
    if (!file) return parse(text);
    writeFileSync(file, text);
  }
  return parse(readFileSync(file, "utf8"));
}

function parse(csv) {
  const days = new Map(
    [...csv.matchAll(/^(\d\d)\/(\d\d)\/(\d{4}) [\d:]+,([\d.]+),/gm)]
      .map(([, d, m, y, value]) => [`${y}-${m}-${d}`, Number(value)])
      // Há valores impossíveis (75 058 m³/s): o maior caudal conhecido, no Douro, foi de 19 500.
      .filter(([, value]) => value < 20_000),
  );
  // E picos de um só dia, cinco vezes acima dos vizinhos: 621 m³/s no Nabão, em julho, e 1,65 no dia seguinte.
  const isolated = [...days].filter(([day, value]) => {
    const near = [-1, 1].map((n) => days.get(addDays(day, n))).filter((v) => v !== undefined);
    return near.length > 0 && value > 100 && value > 5 * Math.max(...near);
  });
  for (const [day] of isolated) days.delete(day);
  return days;
}

const addDays = (day, n) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);

function quantile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (sorted.length - 1) * p;
  const low = sorted[Math.floor(at)];
  return low + ((sorted[Math.ceil(at)] ?? low) - low) * (at % 1);
}

const waterYear = (day) => Number(day.slice(0, 4)) + (Number(day.slice(5, 7)) >= 10 ? 1 : 0);

const failed = [];
const rivers = [];
for (const site of SITES) {
  const flow = await measured(site);
  const days = [...flow.keys()].sort();
  const years = [...Map.groupBy(days, waterYear)].filter(
    ([year, d]) => year <= LAST_YEAR && d.length >= 330,
  );
  const maxima = years.map(([, d]) => Math.max(...d.map((day) => flow.get(day))));
  /*
   * O caudal que só se passa em 5% dos dias (18 por ano), o máximo de um ano
   * normal (passa-se uma vez em cada 2 anos) e o que só se passa num ano em cada 10.
   */
  const limits = [
    quantile(
      years.flatMap(([, d]) => d.map((day) => flow.get(day))),
      0.95,
    ),
    quantile(maxima, 0.5),
    quantile(maxima, 0.9),
  ].map((value) => Number(value.toPrecision(3)));
  const last = days.at(-1);
  const lastYear = days.filter((day) => day > addDays(last, -365)).length;
  if (years.length < 15 || lastYear < 350) failed.push(site.id);
  console.log(
    `${site.id.padEnd(24)} ${years.length} anos completos, ${lastYear} dias no último ano, até ${last}:`,
    limits.join(" / "),
  );
  rivers.push({
    id: site.id,
    river: site.river,
    ...(site.riverEn ? { riverEn: site.riverEn } : {}),
    place: site.place,
    inPlace: site.dam ? `na barragem ${site.in} ${site.place}` : `${site.in} ${site.place}`,
    dam: Boolean(site.dam),
    station: site.station,
    limits,
    concelhos: site.concelhos,
  });
}
if (failed.length > 0) {
  console.error(`Sem medições que cheguem: ${failed.join(", ")}. Nada foi escrito.`);
  process.exit(1);
}

writeFileSync(
  "data/rivers.ts",
  `/**
 * Gerado por scripts/data/build-rivers.mjs, com as medições de outubro de 1997 a
 * setembro de ${LAST_YEAR} (não editar à mão). O script explica as escolhas.
 */
export interface RiverSite {
  id: string;
  river: string;
  /** O nome do rio em inglês, quando é outro. */
  riverEn?: string;
  place: string;
  /** Com a preposição: "em Almourol", "na barragem de Crestuma". */
  inPlace: string;
  /** Numa barragem mede-se a água que sai dela. */
  dam: boolean;
  /** Código da estação no SNIRH. */
  station: number;
  /** Caudais (m³/s) a partir dos quais está acima, muito acima e excecionalmente acima do normal. */
  limits: [number, number, number];
  /** Concelhos (DICO) com margem no rio perto deste ponto. */
  concelhos: string[];
}

/** De norte para sul. */
export const riverSites: RiverSite[] = ${JSON.stringify(rivers)};
`,
);
console.log(`data/rivers.ts: ${rivers.length} pontos`);
