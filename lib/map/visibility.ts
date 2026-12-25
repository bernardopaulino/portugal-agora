import type { LayerId } from "./layers";

/** As camadas do MapLibre de cada camada do site. */
export const mapLayersOf: Record<LayerId, string[]> = {
  warnings: ["warnings-fill", "warnings-line"],
  risk: ["risk-fill", "risk-line", "risk-extrusion"],
  air: ["air-circle"],
  quakes: ["quakes-circle"],
  fires: ["fires-halo", "fires-circle"],
  // As imagens do radar entram e saem à parte (components/map/live-map/use-radar.ts).
  radar: ["radar-fill", "radar-line"],
  observed: ["observed-circle", "observed-label"],
  sea: ["sea-circle", "sea-label"],
};

export type Visibility = "visible" | "none";

/**
 * A visibilidade de cada camada do MapLibre: só as da camada mostrada.
 * No risco em 3D, a extrusão substitui o preenchimento e as linhas. O véu das
 * páginas de distrito sai no radar: interessa ver a chuva que vem a caminho.
 */
export function layerVisibility(layer: LayerId, view3d: boolean): [string, Visibility][] {
  const extruded = view3d && layer === "risk";
  const hiddenIn = (mapLayer: string) =>
    extruded ? mapLayer !== "risk-extrusion" : mapLayer === "risk-extrusion";
  return [
    ...(Object.entries(mapLayersOf) as [LayerId, string[]][]).flatMap(([id, ids]) =>
      ids.map((mapLayer): [string, Visibility] => [
        mapLayer,
        id === layer && !hiddenIn(mapLayer) ? "visible" : "none",
      ]),
    ),
    ["focus-mask", layer === "radar" ? "none" : "visible"],
  ];
}
