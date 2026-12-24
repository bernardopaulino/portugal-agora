import { getDistrict, type District } from "@/data/districts";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { WarningEvent } from "@/lib/sources/types";
import { formatRange } from "@/lib/time/format";

import type { CountryState, DistrictStatus } from "./aggregate";
import { districtShownLevel, type MapLevel } from "./levels";
import { groupWarnings, warningTypes } from "./warnings";

/**
 * O "boletim": as frases que resumem o estado do país num relance (os
 * títulos, a legenda do distrito apontado e a do rodapé). Funções puras,
 * partilhadas pela página inicial, pelas páginas de cada tema e pelas
 * dos distritos. O texto vem do dicionário do idioma. Os temas estão em
 * ./topics.ts e o agrupamento dos avisos em ./warnings.ts.
 */

/** "no Porto e em Viana do Castelo", "em 9 distritos e nos Açores". */
export function placesPhrase(slugs: string[], t: Dictionary): string {
  const items = slugs.map((s) => getDistrict(s)).filter((d) => d !== undefined);
  if (items.length <= 2) return t.join(items.map((d) => t.inPlace(d)));
  const mainland = items.filter((d) => d.region === "continente");
  const islands = items.filter((d) => d.region !== "continente");
  const parts: string[] = [];
  if (mainland.length === 1) parts.push(t.inPlace(mainland[0]!));
  else if (mainland.length > 1) parts.push(t.headline.inDistricts(mainland.length));
  parts.push(...islands.map((d) => t.inPlace(d)));
  return t.join(parts);
}

/** O título do país: "Aviso laranja em Beja. Aviso amarelo em 13 distritos." */
export function countryHeadline(
  levelKnown: boolean,
  statuses: Record<string, DistrictStatus>,
  t: Dictionary,
): string {
  if (!levelKnown) return t.headline.noData;
  const byLevel = (["red", "orange", "yellow"] as const)
    .map((level) => ({
      level,
      slugs: Object.values(statuses)
        .filter((s) => s.level === level)
        .map((s) => s.slug),
    }))
    .filter((g) => g.slugs.length > 0);
  if (byLevel.length === 0) return t.headline.calm;
  return byLevel.map((g) => t.headline.level(g.level, placesPhrase(g.slugs, t))).join(" ");
}

/** "Aviso laranja de vento em Lisboa. Aviso amarelo de precipitação." */
export function districtHeadline(
  district: District,
  warnings: WarningEvent[],
  known: boolean,
  t: Dictionary,
): string {
  if (!known) return t.headline.districtNoData(t.districtName(district));
  const own = warnings.filter((w) => w.place.district === district.slug);
  if (own.length === 0) return t.headline.districtCalm(t.inPlace(district));
  // Nas ilhas diz-se em que zona: "no Grupo Central dos Açores". O lugar só se repete se mudar.
  let last = "";
  return (["red", "orange", "yellow"] as const)
    .flatMap((level) => {
      const items = own.filter((w) => w.severity === level);
      if (items.length === 0) return [];
      const place = t.inZone(
        district,
        items.map((w) => w.area),
      );
      const shown = place === last ? "" : place;
      last = place;
      return [t.headline.districtLevel(level, warningTypes(items, t), shown)];
    })
    .join(" ");
}

export interface DistrictCaption {
  slug: string;
  name: string;
  level: MapLevel;
  /** "Aviso laranja de tempo quente e trovoada" ou "Sem avisos". */
  line: string;
  activeFires: number;
}

/** A legenda que aparece quando se aponta para um distrito no mapa. */
export function districtCaption(
  state: CountryState,
  slug: string,
  t: Dictionary,
): DistrictCaption | null {
  const district = getDistrict(slug);
  if (!district) return null;
  const level = districtShownLevel(state, slug);
  const own = (state.warnings.data ?? []).filter(
    (w) => w.place.district === slug && w.severity === level,
  );
  const line =
    level === "unknown"
      ? t.caption.noWarningData
      : level === "none"
        ? t.caption.calm
        : t.caption.level(level, warningTypes(own, t));
  return {
    slug,
    name: t.districtName(district),
    level,
    line,
    activeFires: state.districts[slug]?.activeFires ?? 0,
  };
}

/**
 * A frase do "apresentador" para a barra do rodapé: o aviso mais grave,
 * quando e onde. "Trovoada: hoje, das 13:00 às 22:00 em 6 distritos;
 * amanhã, das 13:00 às 22:00, no Porto e em Braga." Conta distritos (e
 * nomeia as regiões autónomas), não as zonas de aviso do IPMA.
 */
export function nationalCaption(state: CountryState, now: Date, t: Dictionary): string {
  const C = t.caption;
  if (!state.levelKnown) return C.nationalNoData;
  const groups = groupWarnings((state.warnings.data ?? []).filter((w) => w.severity !== "none"));
  const top = groups[0];
  if (!top) {
    const fires = (state.fires.data ?? []).filter((f) => f.active).length;
    return fires > 0 ? C.nationalCalmFires(fires) : C.nationalCalm;
  }
  const seen = new Map<string, Set<string>>();
  for (const w of top.windows) {
    // Como nas listas dos avisos: só Açores, na hora deles; misturado, diz-se qual é a hora.
    const allAzores = w.items.every((item) => item.place.region === "acores");
    const mixed = !allAzores && w.items.some((item) => item.place.region === "acores");
    const label =
      formatRange(w.startsAt, w.endsAt, now, allAzores ? "acores" : "continente", t.locale) +
      (allAzores ? t.lists.azoresTime : mixed ? t.lists.mainlandTime : "");
    const slugs = seen.get(label) ?? new Set<string>();
    for (const item of w.items) if (item.place.district) slugs.add(item.place.district);
    seen.set(label, slugs);
  }
  const parts = [...seen.entries()].map(([label, slugs], i) => {
    const places = placesPhrase([...slugs], t);
    if (!places) return label;
    return i === 0 ? C.firstWindow(label, places) : C.nextWindow(label, places);
  });
  const type = t.term(top.type);
  const others = groups.length - 1;
  return (
    `${type.charAt(0).toUpperCase()}${type.slice(1)}: ${parts.join("; ")}.` +
    (others > 0 ? C.others(others) : "")
  );
}
