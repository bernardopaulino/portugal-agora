import type { AddLayerObject } from "maplibre-gl";

import { levelColor, riskColor, type MapPalette } from "./paint";

/**
 * As camadas que o site desenha por cima do mapa base, como especificações
 * do MapLibre. As cores vêm de fora (lib/map/paint.ts diz o formato):
 * lib/ não decide cores.
 */

/** Uma camada e se fica por baixo dos nomes do mapa base. */
export interface OverlayLayer {
  layer: AddLayerObject;
  belowLabels?: boolean;
}

/** Etiqueta por cima de um ponto (temperatura, altura das ondas). */
function pointLabel(id: string, source: string, p: MapPalette, font: string[]): AddLayerObject {
  return {
    id,
    type: "symbol",
    source,
    layout: {
      "text-field": ["get", "label"],
      "text-font": font,
      "text-size": 14,
      "text-offset": [0, -1.3],
      "text-anchor": "bottom",
      "text-allow-overlap": true,
    },
    paint: { "text-color": p.ink, "text-halo-color": p.casing, "text-halo-width": 2 },
  };
}

function pointCircle(id: string, source: string, color: string, p: MapPalette): AddLayerObject {
  return {
    id,
    type: "circle",
    source,
    paint: {
      "circle-radius": 7,
      "circle-color": color,
      "circle-stroke-color": p.casing,
      "circle-stroke-width": 2,
    },
  };
}

/**
 * Todas as camadas, pela ordem em que se desenham (a primeira fica por baixo).
 * Numa página de distrito (`focus`), o resto do país fica esbatido e os
 * concelhos do distrito contornados. `font` é a letra do estilo base (o
 * OpenFreeMap só serve as suas).
 */
export function overlayLayers(
  p: MapPalette,
  { focus, font }: { focus?: string; font?: string[] },
): OverlayLayer[] {
  const levels = levelColor(p.levels);
  const risk = riskColor(p.risk);
  const below = (layer: AddLayerObject): OverlayLayer => ({ layer, belowLabels: true });
  const on = (layer: AddLayerObject): OverlayLayer => ({ layer });

  const focusLayers: OverlayLayer[] = focus
    ? [
        below({
          id: "focus-mask",
          type: "fill",
          source: "districts",
          filter: ["!=", ["get", "slug"], focus],
          paint: { "fill-color": p.mask, "fill-opacity": 0.65 },
        }),
        // Os concelhos do distrito, em todas as camadas: linhas finas por dentro
        // do contorno e uma área invisível para se tocar num concelho.
        on({
          id: "concelho-fill",
          type: "fill",
          source: "concelhos",
          filter: ["==", ["get", "district"], focus],
          paint: { "fill-color": "#000000", "fill-opacity": 0 },
        }),
        on({
          id: "concelho-lines",
          type: "line",
          source: "concelhos",
          filter: ["==", ["get", "district"], focus],
          paint: { "line-color": p.ink, "line-width": 0.8, "line-opacity": 0.45 },
        }),
        on({
          id: "focus-line",
          type: "line",
          source: "districts",
          filter: ["==", ["get", "slug"], focus],
          paint: { "line-color": p.ink, "line-width": 2.5 },
        }),
      ]
    : [];

  return [
    below({
      id: "risk-fill",
      type: "fill",
      source: "concelhos",
      paint: { "fill-color": risk, "fill-opacity": 0.55 },
    }),
    below({
      id: "risk-line",
      type: "line",
      source: "concelhos",
      paint: { "line-color": p.casing, "line-width": 0.5, "line-opacity": 0.8 },
    }),
    below({
      id: "risk-extrusion",
      type: "fill-extrusion",
      source: "concelhos",
      filter: [">", ["get", "height"], 0],
      layout: { visibility: "none" },
      paint: {
        "fill-extrusion-color": risk,
        "fill-extrusion-height": ["get", "height"],
        "fill-extrusion-base": 0,
        "fill-extrusion-opacity": 0.88,
      },
    }),
    below({
      id: "warnings-fill",
      type: "fill",
      source: "districts",
      ...(focus ? { filter: ["==", ["get", "slug"], focus] } : {}),
      paint: {
        "fill-color": levels,
        "fill-opacity": ["match", ["get", "level"], "none", 0.08, "unknown", 0.15, 0.42],
      },
    }),
    below({
      id: "warnings-line",
      type: "line",
      source: "districts",
      paint: { "line-color": p.districtLine, "line-width": 0.8, "line-opacity": 0.6 },
    }),
    // Radar: as imagens ficam por baixo destas duas (use-radar.ts); a área é só para se tocar.
    below({
      id: "radar-fill",
      type: "fill",
      source: "districts",
      ...(focus ? { filter: ["==", ["get", "slug"], focus] } : {}),
      paint: { "fill-color": "#000000", "fill-opacity": 0 },
    }),
    below({
      id: "radar-line",
      type: "line",
      source: "districts",
      paint: { "line-color": p.districtLine, "line-width": 1, "line-opacity": 0.8 },
    }),
    ...focusLayers,
    on({
      id: "selected-concelho",
      type: "line",
      source: "concelhos",
      filter: ["==", ["get", "dico"], ""],
      paint: { "line-color": p.selection, "line-width": 3 },
    }),
    on({
      id: "selected-district",
      type: "line",
      source: "districts",
      filter: ["==", ["get", "slug"], ""],
      paint: { "line-color": p.selection, "line-width": 3.5 },
    }),
    on({
      id: "air-circle",
      type: "circle",
      source: "air",
      paint: {
        "circle-radius": 9,
        "circle-color": levels,
        "circle-stroke-color": p.casing,
        "circle-stroke-width": 2,
      },
    }),
    on(pointCircle("observed-circle", "observed", p.observed, p)),
    on(pointLabel("observed-label", "observed", p, font ?? ["Noto Sans Regular"])),
    on(pointCircle("sea-circle", "sea", p.sea, p)),
    on(pointLabel("sea-label", "sea", p, font ?? ["Noto Sans Regular"])),
    on({
      id: "quakes-circle",
      type: "circle",
      source: "quakes",
      paint: {
        "circle-radius": ["get", "size"],
        "circle-color": ["match", ["get", "level"], "none", p.levels.info, levels],
        "circle-opacity": ["interpolate", ["linear"], ["get", "age"], 0, 0.85, 604800000, 0.3],
        "circle-stroke-color": p.ink,
        "circle-stroke-width": 1,
      },
    }),
    on({
      id: "fires-halo",
      type: "circle",
      source: "fires",
      filter: ["==", ["get", "active"], true],
      paint: {
        "circle-radius": ["+", ["get", "size"], 6],
        "circle-color": p.levels.orange,
        "circle-opacity": 0.25,
      },
    }),
    on({
      id: "fires-circle",
      type: "circle",
      source: "fires",
      paint: {
        "circle-radius": ["get", "size"],
        "circle-color": ["match", ["get", "level"], "none", p.fireNone, levels],
        "circle-stroke-color": p.casing,
        "circle-stroke-width": 2,
      },
    }),
    on({
      id: "selected-point",
      type: "circle",
      source: "selected",
      paint: {
        "circle-radius": 18,
        "circle-color": "rgba(0,0,0,0)",
        "circle-stroke-color": p.selection,
        "circle-stroke-width": 4,
      },
    }),
  ];
}

/** O sombreado do relevo (vista 3D dos incêndios), sobre a fonte "relief-shade". */
export function hillshadeLayer(p: MapPalette): AddLayerObject {
  return {
    id: "relief-hillshade",
    type: "hillshade",
    source: "relief-shade",
    paint: {
      "hillshade-exaggeration": p.hillshade.exaggeration,
      "hillshade-shadow-color": p.hillshade.shadow,
      "hillshade-highlight-color": p.hillshade.highlight,
      "hillshade-accent-color": p.hillshade.accent,
    },
  };
}
