import { districtOfDico } from "@/data/dico-district";
import { fireDataRegions, getDistrict } from "@/data/districts";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fireRiskLabels } from "@/lib/sources/labels";
import { severityRank, type Severity } from "@/lib/sources/types";
import { formatNumber } from "@/lib/time/format";

import type { CountryState } from "./aggregate";
import { groupWarnings, warningTypes } from "./warnings";

/*
 * Os temas do boletim (avisos, incêndios, sismos, risco, ar): uma linha
 * por tema, com o valor em destaque e o nível, para o país e para cada
 * distrito. Funções puras; o texto vem do dicionário do idioma.
 */

export type TopicId = "avisos" | "incendios" | "sismos" | "risco" | "ar";

export interface Topic {
  id: TopicId;
  label: string;
  /** O valor em destaque: "15 distritos", "1 em curso", "Nenhum". */
  value: string;
  /** Complemento curto: tipos de aviso, local do incêndio… */
  detail?: string;
  /** Nível para a marca de cor; "info" quando não é um aviso. */
  level: Severity | "unknown" | "info";
  /** Fonte indisponível: o valor não é um "tudo bem". */
  unavailable?: boolean;
}

function unavailable(id: TopicId, label: string, detail: string, t: Dictionary): Topic {
  return { id, label, value: t.topics.noData, detail, level: "unknown", unavailable: true };
}

function worstFire(active: { severity: Severity }[]): Severity | "info" | "none" {
  if (active.length === 0) return "none";
  const worst = active.reduce<Severity>(
    (m, f) => (severityRank[f.severity] > severityRank[m] ? f.severity : m),
    "none",
  );
  return worst === "none" ? "info" : worst;
}

/** As quatro linhas do boletim nacional. */
export function nationalTopics(state: CountryState, t: Dictionary): Topic[] {
  const topics: Topic[] = [];
  const T = t.topics;

  const warnings = state.warnings.data;
  if (!warnings) topics.push(unavailable("avisos", T.warnings, T.ipmaDown, t));
  else {
    const warned = Object.values(state.districts)
      .filter((s) => s.level !== "none")
      .map((s) => getDistrict(s.slug))
      .filter((d) => d !== undefined);
    const mainland = warned.filter((d) => d.region === "continente").length;
    const islands = warned.filter((d) => d.region !== "continente").map((d) => t.districtName(d));
    topics.push({
      id: "avisos",
      label: T.warnings,
      value: warned.length === 0 ? T.none : mainland > 0 ? T.districts(mainland) : t.join(islands),
      detail:
        warned.length === 0
          ? T.wholeCountry
          : warningTypes(warnings, t) +
            (mainland > 0 && islands.length ? T.alsoIn(t.join(islands)) : ""),
      level: state.level,
    });
  }

  const fires = state.fires.data;
  if (!fires) topics.push(unavailable("incendios", T.fires, T.fogosDown, t));
  else {
    const active = fires.filter((f) => f.active);
    const places = [...new Set(active.map((f) => f.concelho ?? f.place.label))];
    topics.push({
      id: "incendios",
      label: T.fires,
      value: active.length === 0 ? T.none : T.inProgress(active.length),
      detail:
        active.length === 0
          ? T.inProgressDetail
          : places.length <= 2
            ? t.join(places)
            : T.andMore(places.slice(0, 2).join(", "), places.length - 2),
      level: worstFire(active),
    });
  }

  const quakes = state.earthquakes.data;
  if (!quakes) topics.push(unavailable("sismos", T.quakesNational, T.ipmaDown, t));
  else {
    // Os mesmos sismos que a lista mostra por omissão e que o índice conta:
    // sentidos ou em território português (os dados do IPMA cobrem 7 dias).
    const notable = quakes.filter(isNotableQuake);
    const felt = notable.filter((q) => q.felt).length;
    const strongest = notable.reduce<(typeof notable)[number] | undefined>(
      (a, b) => (!a || b.magnitude > a.magnitude ? b : a),
      undefined,
    );
    topics.push({
      id: "sismos",
      label: T.quakesNational,
      value: notable.length === 0 ? T.none : T.quakes(notable.length),
      detail: strongest
        ? T.quakeDetail(felt, formatNumber(strongest.magnitude, 1, t.locale))
        : T.quakeNoneNational,
      level: felt === 0 ? "none" : "info",
    });
  }

  const risk = state.fireRisk.data?.today.byDico;
  if (risk) {
    const values = Object.values(risk);
    const top = values.length ? Math.max(...values) : 0;
    topics.push({
      id: "risco",
      label: T.riskToday,
      ...(top ? riskSummary(values, t, "country") : { value: T.noData }),
      level: riskLevel(top),
    });
  }

  return topics;
}

/** As linhas do boletim de um distrito ou região. */
export function districtTopics(state: CountryState, slug: string, t: Dictionary): Topic[] {
  const topics: Topic[] = [];
  const T = t.topics;

  const warnings = state.warnings.data;
  const own = (warnings ?? []).filter((w) => w.place.district === slug && w.severity !== "none");
  const groups = groupWarnings(own).length;
  topics.push(
    warnings
      ? {
          id: "avisos",
          label: T.warnings,
          value: groups === 0 ? T.none : T.warningsCount(groups),
          detail: groups === 0 ? T.nextDays : warningTypes(own, t),
          level: state.districts[slug]?.level ?? "none",
        }
      : unavailable("avisos", T.warnings, T.ipmaDown, t),
  );

  const fires = state.fires.data;
  const region = getDistrict(slug)?.region ?? "continente";
  if (!fireDataRegions.includes(region)) {
    const d = getDistrict(slug);
    topics.push({
      id: "incendios",
      label: T.fires,
      value: T.noData,
      detail: T.firesNotCovered(d ? t.inPlace(d) : ""),
      level: "unknown",
    });
  } else if (fires) {
    const active = fires.filter((f) => f.active && f.place.district === slug);
    const places = [...new Set(active.map((f) => f.concelho ?? f.place.label))];
    topics.push({
      id: "incendios",
      label: T.fires,
      value: active.length === 0 ? T.none : T.inProgress(active.length),
      detail: active.length === 0 ? T.inProgressDetail : t.join(places.slice(0, 3)),
      level: worstFire(active),
    });
  } else topics.push(unavailable("incendios", T.fires, T.fogosDown, t));

  const quakes = state.earthquakes.data;
  if (quakes) {
    // Os mesmos sismos que a lista e o índice da página do distrito.
    const ownQuakes = quakes.filter((q) => q.place.district === slug);
    const felt = ownQuakes.filter((q) => q.felt).length;
    topics.push({
      id: "sismos",
      label: T.quakesDistrict,
      value: ownQuakes.length === 0 ? T.none : T.quakes(ownQuakes.length),
      detail:
        ownQuakes.length === 0
          ? T.quakeNoneDistrict
          : T.quakeDetail(
              felt,
              formatNumber(Math.max(...ownQuakes.map((q) => q.magnitude)), 1, t.locale),
            ),
      level: felt === 0 ? "none" : "info",
    });
  }

  const byDico = state.fireRisk.data?.today.byDico;
  if (byDico) {
    const values = Object.entries(byDico)
      .filter(([dico]) => districtOfDico(dico) === slug)
      .map(([, v]) => v);
    if (values.length > 0) {
      topics.push({
        id: "risco",
        label: T.riskTodayDistrict,
        ...riskSummary(values, t, "district"),
        level: riskLevel(Math.max(...values)),
      });
    }
  }

  const air = state.airQuality.data?.find((a) => a.district === slug);
  const uv = state.uv.data?.find((u) => u.district === slug);
  if (air || uv) {
    const uvIndex = uv ? formatNumber(uv.index, 0, t.locale) : "";
    topics.push({
      id: "ar",
      label: T.air,
      value: air ? T.airValue(t.term(air.label)) : T.uv(uvIndex),
      detail: air && uv ? T.uv(uvIndex, t.term(uv.label)) : undefined,
      level: air ? air.severity : "info",
    });
  }

  return topics;
}

/**
 * A linha do risco de incêndio. Com níveis diferentes, o mais alto e em
 * quantos concelhos: "Até elevado, em 3 concelhos". Com todos iguais,
 * "Reduzido em todos os 16 concelhos" ("Até reduzido" lia-se mal).
 */
export function riskSummary(
  values: number[],
  t: Dictionary,
  scope: "country" | "district",
): { value: string; detail: string } {
  const T = t.topics;
  const top = Math.max(...values);
  const label = t.term(fireRiskLabels[top] ?? "");
  if (values.every((v) => v === top)) {
    const n = values.length;
    return {
      value: label,
      detail: scope === "country" ? T.riskEverywhere(n) : T.riskEverywhereDistrict(n),
    };
  }
  const count = values.filter((v) => v === top).length;
  return {
    value: T.riskUpTo(label),
    detail: scope === "country" ? T.riskWhere(count) : T.riskWhereDistrict(count),
  };
}

/**
 * Risco de incêndio (1 a 5) → nível da escala comum, com as mesmas cores
 * da tabela e da barra: reduzido verde, moderado amarelo, elevado e muito
 * elevado laranja, máximo vermelho.
 */
export function riskLevel(value: number): Severity {
  if (value >= 5) return "red";
  if (value >= 3) return "orange";
  if (value === 2) return "yellow";
  return "none";
}

/** Sismos que interessam por omissão: sentidos ou em território português. */
export function isNotableQuake(q: { felt: boolean; place: { district?: string } }): boolean {
  return q.felt || q.place.district !== undefined;
}
