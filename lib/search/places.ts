import { concelhos } from "@/data/concelhos";
import { districts } from "@/data/districts";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/*
 * Procurar um sítio pelo nome, sem ter de saber a que concelho ou distrito
 * pertence. O que o site mostra é por concelho: uma freguesia ou localidade
 * leva à página do seu ("ericeira" encontra Mafra).
 *
 * Tudo no browser: o que se escreve não vai para lado nenhum. Sem acentos nem
 * maiúsculas ("evora" encontra Évora), pelo início de qualquer palavra ("gaia"
 * encontra Vila Nova de Gaia), sem ligar às palavras pequenas ("costa de
 * caparica" encontra Costa da Caparica), e com o concelho ou o distrito para
 * desempatar nomes repetidos ("lagoa acores", "torre tomar").
 */

export interface Place {
  /** "lisboa" ou "lisboa/sintra": o endereço, sem o idioma nem a "/" inicial. */
  path: string;
  name: string;
  /** Onde fica, ou o que é ("Distrito", "Concelho, Leiria", "Mafra, Lisboa"). */
  detail: string;
}

/**
 * As freguesias e localidades de cada concelho (DICO), em três listas de nomes
 * separados por "|", da mais para a menos procurada: public/geo/localidades.json,
 * gerado por scripts/data/build-localities.mjs. À parte por causa do tamanho:
 * só se vai buscar quando alguém abre a pesquisa.
 */
export type Localities = Record<string, string[]>;

/** O que se compara com o texto. Em `words` e `context`, cada palavra tem um espaço antes. */
interface Named {
  key: string;
  words: string;
  /** Palavras do distrito e do concelho: servem para desempatar, não para encontrar. */
  context: string;
}

interface Indexed extends Named, Place {
  isDistrict: boolean;
}

interface IndexedLocality extends Named {
  name: string;
  /** 0 a 2: a lista de onde veio (0: os sítios maiores). */
  tier: number;
  concelho: Place;
}

/** Quantos se mostram (os nomes repetidos iguais ao que se escreveu vêm todos). */
export const MAX_RESULTS = 8;

/** Minúsculas, sem acentos nem pontuação: "Vila Nova de Foz Côa" → "vila nova de foz coa". */
export const simplify = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const wordsOf = (...names: string[]) => names.map((name) => ` ${simplify(name)}`).join("");
const hasWord = (words: string, start: string) => words.includes(` ${start}`);
const byName = new Intl.Collator("pt").compare;

/** Trocam-se ou esquecem-se ao escrever: só contam se não houver mais nada. */
const SMALL_WORDS = new Set(["a", "as", "o", "os", "e", "de", "da", "do", "das", "dos"]);
const ABBREVIATIONS: Record<string, string> = { sta: "santa", sto: "santo", sra: "senhora" };

function buildIndex(t: Dictionary): Map<string, Indexed> {
  const index = new Map(
    districts.map((d): [string, Indexed] => [
      d.slug,
      {
        path: d.slug,
        name: t.districtName(d),
        detail: d.region === "continente" ? t.search.district : t.search.region,
        key: simplify(t.districtName(d)),
        // Em inglês, "Lisboa" também encontra Lisbon.
        words: wordsOf(t.districtName(d), d.name),
        context: "",
        isDistrict: true,
      },
    ]),
  );
  for (const c of concelhos) {
    const district = index.get(c.district)!;
    const name = t.concelhoName(c.dico, c.name);
    index.set(c.dico, {
      path: `${c.district}/${c.slug}`,
      name,
      detail: t.search.concelho(district.name),
      key: simplify(name),
      words: wordsOf(name, c.name),
      context: district.words,
      isDistrict: false,
    });
  }
  return index;
}

function buildLocalityIndex(
  localities: Localities,
  index: Map<string, Indexed>,
  t: Dictionary,
): IndexedLocality[] {
  return concelhos.flatMap((c) => {
    const { path, name, words, context } = index.get(c.dico)!;
    const concelho = { path, name, detail: t.search.locality(name, index.get(c.district)!.name) };
    return (localities[c.dico] ?? []).flatMap((names, tier) =>
      names === ""
        ? []
        : names.split("|").map((locality) => {
            const key = simplify(locality);
            return {
              name: locality,
              tier,
              concelho,
              key,
              words: ` ${key}`,
              context: words + context,
            };
          }),
    );
  });
}

const indexes = new Map<string, Map<string, Indexed>>();
function indexFor(t: Dictionary) {
  const index = indexes.get(t.locale) ?? buildIndex(t);
  indexes.set(t.locale, index);
  return index;
}

/** Só um: o idioma e o ficheiro não mudam enquanto se escreve. */
let lastLocalities: { from: Localities; locale: string; index: IndexedLocality[] } | null = null;
function localitiesFor(localities: Localities, t: Dictionary) {
  if (lastLocalities?.from !== localities || lastLocalities.locale !== t.locale)
    lastLocalities = {
      from: localities,
      locale: t.locale,
      index: buildLocalityIndex(localities, indexFor(t), t),
    };
  return lastLocalities.index;
}

/** 0: o nome exato; 1: começa por; 2: palavras do nome; 3: com a ajuda do concelho ou do distrito. */
function scoreOf(p: Named, text: string, tokens: string[]): number | null {
  if (p.key === text) return 0;
  if (p.key.startsWith(text)) return 1;
  let named = 0;
  for (const token of tokens) {
    if (hasWord(p.words, token)) named++;
    else if (!hasWord(p.context, token)) return null;
  }
  return named === tokens.length ? 2 : named > 0 ? 3 : null;
}

/**
 * Os sítios que correspondem ao texto, do mais para o menos provável: os
 * distritos e concelhos e depois, se já houver o ficheiro das localidades, uma
 * por cada um dos outros concelhos (a que melhor corresponde).
 */
export function searchPlaces(query: string, t: Dictionary, localities?: Localities): Place[] {
  const all = simplify(query)
    .split(" ")
    .map((word) => ABBREVIATIONS[word] ?? word);
  const text = all.join(" ");
  if (!text) return [];
  const main = all.filter((word) => !SMALL_WORDS.has(word));
  const tokens = main.length > 0 ? main : all;

  const own = [...indexFor(t).values()]
    .flatMap((p) => {
      const score = scoreOf(p, text, tokens);
      return score === null ? [] : [{ p, score }];
    })
    .sort(
      (a, b) =>
        a.score - b.score ||
        Number(b.p.isDistrict) - Number(a.p.isDistrict) ||
        byName(a.p.name, b.p.name) ||
        byName(a.p.detail, b.p.detail),
    )
    .map(({ p }): Place => ({ path: p.path, name: p.name, detail: p.detail }));
  const shown = own.slice(0, MAX_RESULTS);
  if (!localities) return shown;

  const taken = new Set(shown.map((p) => p.path));
  const best = new Map<string, { l: IndexedLocality; score: number }>();
  for (const l of localitiesFor(localities, t)) {
    if (taken.has(l.concelho.path)) continue;
    const score = scoreOf(l, text, tokens);
    if (score === null) continue;
    const other = best.get(l.concelho.path);
    if (!other || score < other.score || (score === other.score && l.tier < other.l.tier))
      best.set(l.concelho.path, { l, score });
  }
  const found = [...best.values()].sort(
    (a, b) =>
      a.score - b.score ||
      a.l.tier - b.l.tier ||
      byName(a.l.name, b.l.name) ||
      byName(a.l.concelho.name, b.l.concelho.name),
  );
  const exact = found.filter((f) => f.score === 0).length;
  return [
    ...shown,
    ...found
      .slice(0, Math.max(MAX_RESULTS - shown.length, exact))
      .map(({ l }): Place => ({ path: l.concelho.path, name: l.name, detail: l.concelho.detail })),
  ];
}
