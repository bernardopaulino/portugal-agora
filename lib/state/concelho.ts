import { concelhoTowns } from "@/data/concelho-towns";
import { concelhos, type Concelho } from "@/data/concelhos";
import { fireDataRegions, type District } from "@/data/districts";
import { warningAreasOf } from "@/data/warning-areas";
import { distanceKm } from "@/lib/geo/geometry";
import type { Weather } from "@/lib/hooks/weather";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { ForecastDay, LocalForecast } from "@/lib/sources/ipma-forecast";
import type { StationObservation } from "@/lib/sources/ipma-observations";
import type { SeaSpot } from "@/lib/sources/ipma-sea";
import { fireRiskLabels } from "@/lib/sources/labels";
import {
  maxSeverity,
  type AirQualityReading,
  type EarthquakeEvent,
  type FireEvent,
  type Severity,
  type UvReading,
  type WarningEvent,
} from "@/lib/sources/types";
import { formatNumber } from "@/lib/time/format";

import type { CountryState } from "./aggregate";
import type { ConcelhoRisk } from "./district";
import { areasShownLevel } from "./levels";
import { warningTiming } from "./timing";
import { riskLevel } from "./topics";
import { warningTypes } from "./warnings";

/*
 * O que interessa a um concelho, tirado do estado do país e do tempo: os
 * avisos da sua área (o distrito; nas ilhas, o grupo ou a zona), os incêndios e sismos perto (incluem os concelhos
 * vizinhos: um incêndio na fronteira também importa), o risco dos
 * concelhos mais próximos, a estação e o ponto do mar mais próximos, e o
 * resumo num relance (um mosaico por tema).
 */

/** Incêndios nos concelhos vizinhos até esta distância do centro do concelho. */
export const FIRE_RADIUS_KM = 15;
/** Raio dos "sismos perto": cobre o concelho e o que se sente nele. */
export const QUAKE_RADIUS_KM = 30;
/** Pontos de previsão do mar até esta distância contam como "a costa do concelho". */
export const SEA_RADIUS_KM = 40;
/** Concelhos vizinhos na tabela do risco. */
export const RISK_NEIGHBOURS = 4;
/**
 * Na escolha da estação, quantos metros de diferença de altitude pesam como
 * 1 km de distância (100 m ≈ 0,65 °C, tanto como uns 5 km). Sem isto, a
 * Horta mostrava a temperatura de uma estação a 880 m de altitude.
 */
export const ALTITUDE_M_PER_KM = 20;

const towns = new Map(
  concelhoTowns.map(([dico, lon, lat, altitude]) => [dico, { lon, lat, altitude }]),
);

export interface NearestStation {
  observation: StationObservation;
  /** Distância à sede do concelho. */
  km: number;
  /** Quantos metros a estação está acima (ou abaixo, negativo) da sede; null sem altitude. */
  climb: number | null;
}

/** A estação que melhor descreve o tempo na sede do concelho: perto e a uma altitude parecida. */
export function nearestStation(
  stations: StationObservation[],
  concelho: Concelho,
): NearestStation | null {
  const town = towns.get(concelho.dico);
  const point: [number, number] = town ? [town.lon, town.lat] : concelho.point;
  let best: (NearestStation & { score: number }) | null = null;
  for (const observation of stations) {
    const km = distanceKm(observation.coordinates, point);
    const climb =
      town && observation.altitude != null ? observation.altitude - town.altitude : null;
    const score = km + Math.abs(climb ?? 0) / ALTITUDE_M_PER_KM;
    if (!best || score < best.score) best = { observation, km, climb, score };
  }
  return best && { observation: best.observation, km: best.km, climb: best.climb };
}

export interface ConcelhoNearby {
  /** As áreas de aviso do IPMA que cobrem o concelho (ver data/warning-areas.ts). */
  warningAreas: string[];
  /** Avisos em vigor ou previstos nessas áreas (o IPMA não os emite por concelho). */
  warnings: WarningEvent[];
  /** O Fogos.pt cobre a região do concelho. */
  firesCovered: boolean;
  /** Incêndios no concelho ou a menos de FIRE_RADIUS_KM. */
  fires: FireEvent[];
  activeFires: FireEvent[];
  /** Sismos a menos de QUAKE_RADIUS_KM. */
  quakes: EarthquakeEvent[];
  showFires: boolean;
  showQuakes: boolean;
  /** O concelho e os mais próximos, com o risco de hoje e de amanhã. */
  riskRows: ConcelhoRisk[];
  station: NearestStation | null;
  /** O ponto de previsão do mar mais próximo, se o concelho tiver costa perto. */
  seaSpot: SeaSpot | undefined;
  air: AirQualityReading | undefined;
  /** O UV do próprio concelho (na sua previsão); senão, o da capital de distrito. */
  uv: UvReading[] | undefined;
}

export function concelhoNearby(
  state: CountryState,
  weather: Weather | null,
  concelho: Concelho,
  district: District,
  own: LocalForecast | null,
): ConcelhoNearby {
  const near = (point: [number, number] | undefined, km: number) =>
    point !== undefined && distanceKm(point, concelho.point) <= km;

  const warningAreas = warningAreasOf(concelho);
  const warnings = (state.warnings.data ?? []).filter(
    (w) => w.severity !== "none" && warningAreas.includes(w.area),
  );
  const firesCovered = fireDataRegions.includes(district.region);
  // No concelho (pelo código do Fogos.pt) ou perto, num concelho vizinho.
  const fires = (state.fires.data ?? []).filter(
    (f) =>
      (f.dico ? f.dico === concelho.dico : f.concelho === concelho.name) ||
      near(f.coordinates, FIRE_RADIUS_KM),
  );
  const activeFires = fires.filter((f) => f.severity !== "none");
  const quakes = (state.earthquakes.data ?? []).filter((q) => near(q.coordinates, QUAKE_RADIUS_KM));

  // O risco do concelho e dos concelhos mais próximos (do continente, com dados).
  const risk = state.fireRisk.data;
  const neighbours = risk
    ? concelhos
        .filter((c) => c.dico !== concelho.dico && risk.today.byDico[c.dico] !== undefined)
        .sort((a, b) => distanceKm(a.point, concelho.point) - distanceKm(b.point, concelho.point))
        .slice(0, RISK_NEIGHBOURS)
    : [];
  const riskRows = risk
    ? [concelho, ...neighbours]
        .filter((c) => risk.today.byDico[c.dico] !== undefined)
        .map((c) => ({
          dico: c.dico,
          name: c.name,
          today: risk.today.byDico[c.dico] ?? 0,
          tomorrow: risk.tomorrow.byDico[c.dico] ?? 0,
        }))
    : [];

  const station = nearestStation(weather?.stations.data ?? [], concelho);
  const seaSpot = (weather?.sea.data?.[district.slug] ?? [])
    .map((spot) => ({ spot, km: distanceKm(spot.coordinates, concelho.point) }))
    .filter((s) => s.km <= SEA_RADIUS_KM)
    .sort((a, b) => a.km - b.km)[0]?.spot;

  const air = state.airQuality.data?.find((a) => a.district === district.slug);
  const ownUv = own?.days.flatMap((d) =>
    d.uv ? [{ district: district.slug, date: d.date, index: d.uv.index, label: d.uv.label }] : [],
  );
  const uv = ownUv?.length ? ownUv : state.uv.data?.filter((u) => u.district === district.slug);

  return {
    warningAreas,
    warnings,
    firesCovered,
    fires,
    activeFires,
    quakes,
    showFires: firesCovered && state.fires.data !== null && activeFires.length > 0,
    showQuakes: state.earthquakes.data !== null && quakes.length > 0,
    riskRows,
    station,
    seaSpot,
    air,
    uv,
  };
}

/** Um mosaico do resumo: o tema, o nível ou um valor, e a secção com o pormenor. */
export interface ConcelhoTile {
  id: "avisos" | "risco" | "tempo" | "ar" | "incendios" | "sismos";
  label: string;
  level?: Severity | "unknown";
  levelLabel?: string;
  value?: string;
  detail?: string;
  /** Âncora da secção; sem ela, o mosaico não é uma ligação. */
  href?: string;
}

/** O resumo num relance: um mosaico por tema, cada um a apontar para a sua secção. */
export function concelhoTiles(
  state: CountryState,
  nearby: ConcelhoNearby,
  concelho: Concelho,
  district: District,
  days: ForecastDay[] | null,
  t: Dictionary,
): ConcelhoTile[] {
  const { warnings, warningAreas, firesCovered, activeFires, quakes, station, air } = nearby;
  const risk = state.fireRisk.data;
  const riskToday = risk?.today.byDico[concelho.dico];
  const riskTomorrow = risk?.tomorrow.byDico[concelho.dico];
  const today = days?.[0];
  return [
    {
      id: "avisos",
      label: t.concelho.summaryWarnings,
      level: areasShownLevel(state, warningAreas),
      detail:
        warnings.length > 0
          ? `${warningTypes(warnings, t)}. ${warningTiming(warnings, new Date(state.generatedAt), t)}`
          : state.levelKnown
            ? t.inZone(district, warningAreas)
            : undefined,
      href: "#avisos",
    },
    {
      id: "risco",
      label: t.concelho.summaryRisk,
      ...(riskToday
        ? {
            level: riskLevel(riskToday),
            levelLabel: t.term(fireRiskLabels[riskToday] ?? ""),
            detail: riskTomorrow
              ? t.concelho.summaryTomorrow(t.term(fireRiskLabels[riskTomorrow] ?? ""))
              : undefined,
          }
        : {
            value: "—",
            detail:
              district.region !== "continente" ? t.concelho.summaryMainlandOnly : t.empty.riskDown,
          }),
      href: "#risco",
    },
    {
      id: "tempo",
      label: t.observed.heading,
      value: station ? `${formatNumber(station.observation.temperature, 0, t.locale)} °C` : "—",
      detail: today ? `${t.term(today.weather)} · ${today.max}° / ${today.min}°` : undefined,
      href: "#tempo",
    },
    {
      id: "ar",
      label: t.concelho.summaryAir,
      ...(air
        ? { level: air.severity, levelLabel: t.term(air.label) }
        : { value: "—", detail: t.lists.noReading }),
      href: "#ar",
    },
    {
      id: "incendios",
      label: t.concelho.summaryFires(FIRE_RADIUS_KM),
      ...(!firesCovered
        ? { value: "—", detail: t.concelho.firesNotCovered }
        : state.fires.data === null
          ? { value: "—", detail: t.concelho.summaryUnavailable }
          : activeFires.length > 0
            ? {
                level: maxSeverity(activeFires.map((f) => f.severity)),
                levelLabel: String(activeFires.length),
                detail: t.concelho.summaryFiresActive(activeFires.length),
              }
            : { value: t.concelho.summaryNone }),
      href: nearby.showFires ? "#incendios" : undefined,
    },
    {
      id: "sismos",
      label: t.concelho.summaryQuakes(QUAKE_RADIUS_KM),
      ...(state.earthquakes.data === null
        ? { value: "—", detail: t.concelho.summaryUnavailable }
        : quakes.length > 0
          ? {
              value: String(quakes.length),
              detail: t.concelho.summaryQuakesMax(
                quakes.length,
                formatNumber(Math.max(...quakes.map((q) => q.magnitude)), 1, t.locale),
              ),
            }
          : { value: t.concelho.summaryNone, detail: t.concelho.summaryLast7 }),
      href: nearby.showQuakes ? "#sismos" : undefined,
    },
  ];
}
