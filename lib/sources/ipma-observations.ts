import "server-only";

import { z } from "zod";

import { districts } from "@/data/districts";
import { stationAltitudes } from "@/data/station-altitudes";
import { distanceKm } from "@/lib/geo/geometry";
import { locateDistrict, regionAt } from "@/lib/geo/locate";

/*
 * Observações das estações do IPMA (obs-surface.geojson; publicado de hora a
 * hora, cerca de 35 min depois da hora certa). O ficheiro traz as últimas 3
 * horas de cada estação, sem ordem garantida, e algumas estações chegam com
 * uma hora de atraso: fica só a leitura mais recente de cada uma. Para cada
 * distrito escolhe-se a estação do distrito mais próxima da capital que tenha
 * temperatura.
 */

export const IPMA_OBSERVATIONS_URL =
  "https://api.ipma.pt/open-data/observation/meteorology/stations/obs-surface.geojson";

/** O IPMA usa -99 para "sem dado". */
const reading = z.number().nullable().catch(null);

export const ipmaObservationsSchema = z.object({
  features: z.array(
    z.object({
      geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
      properties: z.object({
        idEstacao: z.number(),
        localEstacao: z.string(),
        time: z.string(),
        temperatura: reading,
        intensidadeVentoKM: reading,
        descDirVento: z.string().nullable().catch(null),
        humidade: reading,
        precAcumulada: reading,
      }),
    }),
  ),
});

export type IpmaObservationsRaw = z.infer<typeof ipmaObservationsSchema>;

export interface StationObservation {
  station: string;
  /** [lon, lat] da estação. */
  coordinates: [number, number];
  /** Altitude da estação, em m; null se for nova (ver data/station-altitudes.ts). */
  altitude: number | null;
  /** Hora da observação (ISO, UTC). */
  time: string;
  /** Distância da estação à capital do distrito, em km (arredondada). */
  distanceKm: number;
  temperature: number;
  windKmh: number | null;
  /** N, NE, … ou null (vento calmo ou sem dado). */
  windDir: string | null;
  humidity: number | null;
  /** Precipitação acumulada na hora, em mm. */
  rainMm: number | null;
}

const valid = (v: number | null) => (v === null || v <= -90 ? null : v);

/** Slug do distrito de uma estação; nas ilhas, a região inteira é um "distrito". */
function districtOf(point: [number, number]): string | undefined {
  const region = regionAt(point);
  if (region !== "continente") return region;
  return locateDistrict(point, 25);
}

type Feature = IpmaObservationsRaw["features"][number];

/** A leitura mais recente com temperatura de cada estação. */
function latestByStation(raw: IpmaObservationsRaw): Feature[] {
  const latest = new Map<number, Feature>();
  for (const f of raw.features) {
    const { idEstacao, time, temperatura } = f.properties;
    if (valid(temperatura) === null) continue;
    const current = latest.get(idEstacao);
    if (!current || time > current.properties.time) latest.set(idEstacao, f);
  }
  return [...latest.values()];
}

function toObservation(f: Feature, km: number): StationObservation {
  const p = f.properties;
  const wind = valid(p.intensidadeVentoKM);
  return {
    station: p.localEstacao,
    coordinates: f.geometry.coordinates,
    altitude: stationAltitudes[p.idEstacao] ?? null,
    time: `${p.time.slice(0, 19)}Z`,
    distanceKm: Math.round(km),
    temperature: Math.round(valid(p.temperatura)! * 10) / 10,
    windKmh: wind === null ? null : Math.round(wind),
    windDir: wind && p.descDirVento && p.descDirVento !== "C" ? p.descDirVento : null,
    humidity: valid(p.humidade),
    rainMm: valid(p.precAcumulada),
  };
}

export function normalizeObservations(
  raw: IpmaObservationsRaw,
): Record<string, StationObservation> {
  // O distrito de cada estação com temperatura, calculado uma vez.
  const stations = latestByStation(raw).map((f) => ({
    f,
    slug: districtOf(f.geometry.coordinates),
  }));
  const byDistrict: Record<string, StationObservation> = {};
  for (const district of districts) {
    let best: { f: Feature; km: number } | undefined;
    for (const { f, slug } of stations) {
      if (slug !== district.slug) continue;
      const km = distanceKm(f.geometry.coordinates, [district.lon, district.lat]);
      if (!best || km < best.km) best = { f, km };
    }
    if (best) byDistrict[district.slug] = toObservation(best.f, best.km);
  }
  return byDistrict;
}

/**
 * Todas as estações com temperatura, cada uma com a sua leitura mais recente
 * (o concelho escolhe a que melhor descreve a sua sede). distanceKm fica a 0:
 * depende de quem pergunta.
 */
export function normalizeStations(raw: IpmaObservationsRaw): StationObservation[] {
  return latestByStation(raw).map((f) => toObservation(f, 0));
}
