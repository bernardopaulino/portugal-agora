import type { Region } from "@/data/districts";
import type { Selection } from "@/lib/selection";

/** As camadas do MapLibre em que se pode tocar (cursor de mão e seleção). */
export const clickableLayers = [
  "fires-circle",
  "quakes-circle",
  "air-circle",
  "observed-circle",
  "observed-label",
  "sea-circle",
  "sea-label",
  "warnings-fill",
  "radar-fill",
  "risk-fill",
  "risk-extrusion",
  "concelho-fill",
];

/**
 * O que se selecionou ao tocar numa forma do mapa: um evento (incêndio ou
 * sismo, com as coordenadas do ponto), um concelho (camada do risco e páginas
 * de distrito) ou um distrito. Nada, se a forma não for nenhum deles.
 */
export function selectionFromFeature(
  properties: Record<string, string>,
  geometry: GeoJSON.Geometry,
): Selection | null {
  const p = properties;
  if (p.eventId && geometry.type === "Point") {
    const [lon, lat] = geometry.coordinates as [number, number];
    return {
      type: "event",
      id: p.eventId,
      coordinates: [lon, lat],
      region: (p.region as Region) ?? "continente",
    };
  }
  if (p.dico && p.district) return { type: "concelho", dico: p.dico, district: p.district };
  if (p.slug || p.district) return { type: "district", slug: p.slug || p.district! };
  return null;
}
