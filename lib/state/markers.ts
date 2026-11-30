import { districtOfDico } from "@/data/dico-district";
import type { Region } from "@/data/districts";
import { projectPoint } from "@/data/map-shapes";

import type { CountryState } from "./aggregate";

const WEEK = 7 * 86_400_000;

/** Um pictograma no mapa do boletim. */
export interface MapMarker {
  id: string;
  kind: "fire" | "quake";
  coordinates: [number, number];
  region: Region;
  /** Magnitude, para o tamanho do círculo dos sismos. */
  magnitude?: number;
}

/** Um incêndio na cena 3D, no viewBox do boletim. */
export interface SceneFire {
  id: string;
  x: number;
  y: number;
  /** Operacionais (a altura da coluna). */
  people: number;
  slug?: string;
}

/** Um sismo na cena 3D, no viewBox do boletim. */
export interface SceneQuake {
  id: string;
  x: number;
  y: number;
  magnitude: number;
  slug?: string;
}

/**
 * Incêndios em curso e sismos sentidos (7 dias) como pictogramas no mapa,
 * de todo o país ou só de um distrito. Os sismos vêm primeiro, para os
 * incêndios ficarem por cima.
 */
export function mapMarkers(state: CountryState, district?: string): MapMarker[] {
  const since = new Date(state.generatedAt).getTime() - WEEK;
  const fires: MapMarker[] = (state.fires.data ?? [])
    .filter((f) => f.active && f.coordinates && (!district || f.place.district === district))
    .map((f) => ({
      id: f.id,
      kind: "fire",
      coordinates: f.coordinates!,
      region: f.place.region,
    }));
  const quakes: MapMarker[] = (state.earthquakes.data ?? [])
    .filter(
      (q) =>
        q.felt &&
        q.coordinates &&
        q.place.district &&
        new Date(q.occurredAt).getTime() >= since &&
        (!district || q.place.district === district),
    )
    .map((q) => ({
      id: q.id,
      kind: "quake",
      coordinates: q.coordinates!,
      region: q.place.region,
      magnitude: q.magnitude,
    }));
  return [...quakes, ...fires];
}

/** Os mesmos incêndios e sismos, projetados no viewBox do boletim, para a cena 3D. */
export function sceneMarkers(
  state: CountryState,
  district?: string,
): { fires: SceneFire[]; quakes: SceneQuake[] } {
  const fireById = new Map((state.fires.data ?? []).map((f) => [f.id, f]));
  const quakeById = new Map((state.earthquakes.data ?? []).map((q) => [q.id, q]));
  const fires: SceneFire[] = [];
  const quakes: SceneQuake[] = [];
  for (const m of mapMarkers(state, district)) {
    const [x, y] = projectPoint(m.coordinates, m.region);
    if (m.kind === "fire") {
      const fire = fireById.get(m.id);
      fires.push({ id: m.id, x, y, people: fire?.operatives ?? 0, slug: fire?.place.district });
    } else {
      const quake = quakeById.get(m.id);
      quakes.push({ id: m.id, x, y, magnitude: m.magnitude ?? 2, slug: quake?.place.district });
    }
  }
  return { fires, quakes };
}

/** Classe de risco de incêndio mais alta de hoje em cada distrito. */
export function districtRisk(state: CountryState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [dico, value] of Object.entries(state.fireRisk.data?.today.byDico ?? {})) {
    const slug = districtOfDico(dico);
    if (slug) out[slug] = Math.max(out[slug] ?? 0, value);
  }
  return out;
}
