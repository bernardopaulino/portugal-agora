import { fireDataRegions, fireRiskRegions, type Region } from "@/data/districts";
import { depthBoundsFor, inBounds } from "@/lib/geo/projection";
import type { EarthquakeEvent } from "@/lib/sources/types";

import type { LayerId } from "./layers";

/** O que a vista 3D mostra em cada camada (avisos e qualidade do ar ficam só em 2D). */
export type Mode3d = "depth" | "relief" | "height";

export function mode3dFor(layer: LayerId, riskAvailable: boolean): Mode3d | null {
  if (layer === "quakes") return "depth";
  if (layer === "fires") return "relief";
  if (layer === "risk" && riskAvailable) return "height";
  return null;
}

const allRegions: readonly Region[] = ["continente", "acores", "madeira"];

/**
 * As zonas que têm dados de uma camada: o risco de incêndio do IPMA é só do
 * continente; o Fogos.pt não tem os Açores.
 */
export function zonesFor(layer: LayerId): readonly Region[] {
  return layer === "risk" ? fireRiskRegions : layer === "fires" ? fireDataRegions : allRegions;
}

/**
 * Notas da vista em profundidade: quantos sismos da região ficam fora do
 * bloco desenhado e se algum dos mostrados não tem profundidade.
 */
export function depthCoverage(quakes: EarthquakeEvent[], region: Region, focus?: string) {
  const bounds = depthBoundsFor(region, focus);
  const inRegion = quakes.filter((q) => q.place.region === region);
  const shown = inRegion.filter((q) => q.coordinates && inBounds(q.coordinates, bounds));
  return {
    outside: inRegion.length - shown.length,
    missingDepth: shown.some((q) => q.depthKm === null),
  };
}
