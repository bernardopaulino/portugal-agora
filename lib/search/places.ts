import { concelhos } from "@/data/concelhos";
import { districts } from "@/data/districts";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/*
 * Procurar um concelho ou um distrito pelo nome, sem ter de saber a que
 * distrito pertence. Tudo no browser: o que se escreve não vai para lado
 * nenhum. Sem acentos nem maiúsculas ("evora" encontra Évora), pelo início de
 * qualquer palavra ("gaia" encontra Vila Nova de Gaia), e com o distrito para
 * desempatar nomes repetidos ("lagoa acores", "calheta madeira").
 */

export interface Place {
  /** "lisboa" ou "lisboa/sintra": o endereço, sem o idioma nem a "/" inicial. */
  path: string;
  name: string;
  /** O distrito do concelho, ou o que o sítio é ("Distrito", "Região autónoma"). */
  detail: string;
}

interface Indexed extends Place {
  key: string;
  words: string[];
  /** Palavras do distrito: servem para desempatar, não para encontrar. */
  context: string[];
  isDistrict: boolean;
}

export const MAX_RESULTS = 8;

/** Minúsculas, sem acentos nem pontuação: "Vila Nova de Foz Côa" → "vila nova de foz coa". */
export const simplify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const wordsOf = (...names: string[]) => [...new Set(names.flatMap((n) => simplify(n).split(" ")))];

function buildIndex(t: Dictionary): Indexed[] {
  const all = districts.map((d): Indexed => ({
    path: d.slug,
    name: t.districtName(d),
    detail: d.region === "continente" ? t.search.district : t.search.region,
    key: simplify(t.districtName(d)),
    // Em inglês, "Lisboa" também encontra Lisbon.
    words: wordsOf(t.districtName(d), d.name),
    context: [],
    isDistrict: true,
  }));
  const byslug = new Map(districts.map((d) => [d.slug, d]));
  for (const c of concelhos) {
    const d = byslug.get(c.district)!;
    const name = t.concelhoName(c.dico, c.name);
    all.push({
      path: `${c.district}/${c.slug}`,
      name,
      detail: t.search.concelho(t.districtName(d)),
      key: simplify(name),
      words: wordsOf(name, c.name),
      context: wordsOf(t.districtName(d), d.name),
      isDistrict: false,
    });
  }
  return all;
}

const indexes = new Map<string, Indexed[]>();

/** Os sítios que correspondem ao texto, do mais para o menos provável (no máximo MAX_RESULTS). */
export function searchPlaces(query: string, t: Dictionary): Place[] {
  const text = simplify(query);
  if (!text) return [];
  const index = indexes.get(t.locale) ?? buildIndex(t);
  indexes.set(t.locale, index);

  const tokens = text.split(" ");
  const starts = (words: string[], token: string) => words.some((w) => w.startsWith(token));
  /** 0: o nome exato; 1: começa por; 2: palavras do nome; 3: com a ajuda do distrito. */
  const scoreOf = (p: Indexed): number | null => {
    if (p.key === text) return 0;
    if (p.key.startsWith(text)) return 1;
    if (tokens.every((token) => starts(p.words, token))) return 2;
    const named = tokens.some((token) => starts(p.words, token));
    return named && tokens.every((x) => starts(p.words, x) || starts(p.context, x)) ? 3 : null;
  };
  return index
    .flatMap((p) => {
      const score = scoreOf(p);
      return score === null ? [] : [{ p, score }];
    })
    .sort(
      (a, b) =>
        a.score - b.score ||
        Number(b.p.isDistrict) - Number(a.p.isDistrict) ||
        a.p.name.localeCompare(b.p.name, "pt") ||
        a.p.detail.localeCompare(b.p.detail, "pt"),
    )
    .slice(0, MAX_RESULTS)
    .map(({ p }) => ({ path: p.path, name: p.name, detail: p.detail }));
}
