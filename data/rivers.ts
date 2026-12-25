/**
 * Gerado por scripts/data/build-rivers.mjs, com as medições de outubro de 1997 a
 * setembro de 2026 (não editar à mão). O script explica as escolhas.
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
export const riverSites: RiverSite[] = [
  {
    id: "lima-touvedo",
    river: "Lima",
    place: "Touvedo",
    inPlace: "na barragem do Touvedo",
    dam: true,
    station: 1627759476,
    limits: [121, 249, 539],
    concelhos: ["1606", "1601", "1607", "1609"],
  },
  {
    id: "cavado-canicada",
    river: "Cávado",
    place: "Caniçada",
    inPlace: "na barragem da Caniçada",
    dam: true,
    station: 1627743674,
    limits: [95.3, 359, 490],
    concelhos: ["0311", "0310", "0309", "0301", "0313", "0303", "0302", "0306"],
  },
  {
    id: "tamega-torrao",
    river: "Tâmega",
    place: "Torrão",
    inPlace: "na barragem do Torrão",
    dam: true,
    station: 1627759468,
    limits: [291, 698, 1280],
    concelhos: ["1307", "1311", "1301", "0305", "1705"],
  },
  {
    id: "douro-regua",
    river: "Douro",
    place: "Régua",
    inPlace: "na barragem da Régua",
    dam: true,
    station: 1627759340,
    limits: [1110, 1930, 4400],
    concelhos: [
      "1708",
      "1805",
      "1704",
      "1813",
      "1302",
      "1804",
      "1307",
      "0403",
      "1701",
      "1710",
      "1815",
      "1819",
      "1801",
    ],
  },
  {
    id: "douro-crestuma",
    river: "Douro",
    place: "Crestuma",
    inPlace: "na barragem de Crestuma",
    dam: true,
    station: 1627751912,
    limits: [1530, 2220, 6760],
    concelhos: ["1311", "0106", "0109", "1304", "1317", "1312"],
  },
  {
    id: "mondego-raiva",
    river: "Mondego",
    place: "Raiva",
    inPlace: "na barragem da Raiva",
    dam: true,
    station: 1627759328,
    limits: [159, 320, 801],
    concelhos: ["0613", "0617", "0603", "0610", "0615", "0605"],
  },
  {
    id: "zezere-castelo-do-bode",
    river: "Zêzere",
    place: "Castelo do Bode",
    inPlace: "na barragem de Castelo do Bode",
    dam: true,
    station: 1627743896,
    limits: [194, 302, 1270],
    concelhos: ["1418", "1401", "1408", "1420"],
  },
  {
    id: "nabao-matrena",
    river: "Nabão",
    place: "Matrena (Tomar)",
    inPlace: "na Matrena (Tomar)",
    dam: false,
    station: 1627758606,
    limits: [31.1, 77.1, 250],
    concelhos: ["1418"],
  },
  {
    id: "tejo-belver",
    river: "Tejo",
    riverEn: "Tagus",
    place: "Belver",
    inPlace: "na barragem de Belver",
    dam: true,
    station: 1627743544,
    limits: [677, 1650, 3930],
    concelhos: ["0511", "1212", "1209", "1413", "1401", "1408"],
  },
  {
    id: "tejo-almourol",
    river: "Tejo",
    riverEn: "Tagus",
    place: "Almourol",
    inPlace: "em Almourol",
    dam: false,
    station: 1627743414,
    limits: [1220, 1930, 5140],
    concelhos: [
      "1420",
      "1412",
      "1407",
      "1416",
      "1404",
      "1403",
      "1406",
      "1415",
      "1405",
      "1103",
      "1114",
      "1101",
    ],
  },
  {
    id: "guadiana-pedrogao",
    river: "Guadiana",
    place: "Pedrógão",
    inPlace: "na barragem do Pedrógão",
    dam: true,
    station: 1627758944,
    limits: [64.9, 107, 2270],
    concelhos: ["0214", "0210", "0213", "0205", "0209", "0802", "0804"],
  },
];
