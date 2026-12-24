import type { Concelho } from "./concelhos";
import { getDistrict, type District } from "./districts";

/*
 * As áreas de aviso do IPMA dentro das regiões autónomas. No continente cada
 * distrito é uma área; nos Açores há uma por grupo de ilhas e na Madeira uma
 * por costa, uma para as regiões montanhosas e uma para o Porto Santo. Um
 * aviso para o Grupo Oriental não é um aviso para o Corvo, a 500 km.
 */

/** Áreas dos concelhos das ilhas, pelos primeiros dígitos do DICO (o mais comprido ganha). */
const islandAreas: Record<string, string[]> = {
  // Açores: Santa Maria e São Miguel; Terceira, Graciosa, São Jorge, Pico e Faial; Flores e Corvo.
  "41": ["AOR"],
  "42": ["AOR"],
  "43": ["ACE"],
  "44": ["ACE"],
  "45": ["ACE"],
  "46": ["ACE"],
  "47": ["ACE"],
  "48": ["AOC"],
  "49": ["AOC"],
  // Madeira: todos os concelhos sobem à serra. O sul por omissão, com as exceções da costa norte.
  "31": ["MCS", "MRM"],
  "3104": ["MCN", "MCS", "MRM"], // Machico tem as duas costas (Porto da Cruz fica a norte).
  "3106": ["MCN", "MRM"], // Porto Moniz
  "3109": ["MCN", "MRM"], // Santana
  "3110": ["MCN", "MRM"], // São Vicente
  "32": ["MPS"],
};

/** As áreas de aviso que cobrem um concelho (no continente, a do distrito). */
export function warningAreasOf(concelho: Pick<Concelho, "dico" | "district">): string[] {
  return (
    islandAreas[concelho.dico] ??
    islandAreas[concelho.dico.slice(0, 2)] ??
    getDistrict(concelho.district)?.ipmaAreas ??
    []
  );
}

interface ZonePhrases {
  /** "no Grupo Central", "na costa sul" (sem o nome da região). */
  areas: Record<string, string>;
  /** " dos Açores", " da Madeira". */
  suffix: Partial<Record<District["region"], string>>;
}

export const zonePhrases: Record<"pt" | "en", ZonePhrases> = {
  pt: {
    areas: {
      AOC: "no Grupo Ocidental",
      ACE: "no Grupo Central",
      AOR: "no Grupo Oriental",
      MCN: "na costa norte",
      MCS: "na costa sul",
      MRM: "nas regiões montanhosas",
      MPS: "no Porto Santo",
    },
    suffix: { acores: " dos Açores", madeira: " da Madeira" },
  },
  en: {
    areas: {
      AOC: "in the Western Group",
      ACE: "in the Central Group",
      AOR: "in the Eastern Group",
      MCN: "on the north coast",
      MCS: "on the south coast",
      MRM: "in the mountain areas",
      MPS: "in Porto Santo",
    },
    suffix: { acores: " of the Azores", madeira: " of Madeira" },
  },
};

/** O Porto Santo é uma ilha com nome próprio: "no Porto Santo", sem "da Madeira". */
const STANDALONE = "MPS";

/**
 * "na costa sul e nas regiões montanhosas da Madeira". null quando as áreas
 * são todas as do distrito (diz-se só "na Madeira") ou nenhuma é dele.
 */
export function zonePhrase(
  district: District,
  areas: readonly string[],
  phrases: ZonePhrases,
  join: (items: string[]) => string,
): string | null {
  const own = district.ipmaAreas.filter((a) => areas.includes(a));
  if (own.length === 0 || own.length === district.ipmaAreas.length) return null;
  const within = own.filter((a) => a !== STANDALONE).map((a) => phrases.areas[a] ?? a);
  return join([
    ...(within.length > 0 ? [join(within) + (phrases.suffix[district.region] ?? "")] : []),
    ...(own.includes(STANDALONE) ? [phrases.areas[STANDALONE]!] : []),
  ]);
}
