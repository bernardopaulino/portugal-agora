import type { Map as MapLibreMap } from "maplibre-gl";

import { BROKEN_STYLE_LAYERS, firstNameLayer, usesEnglishName } from "@/lib/map/style";

/*
 * Acertos ao estilo base do OpenFreeMap, feitos a cada "style.load".
 */

/** Tira as camadas do estilo que só dão avisos na consola. */
export function removeBrokenLayers(map: MapLibreMap) {
  for (const id of BROKEN_STYLE_LAYERS) if (map.getLayer(id)) map.removeLayer(id);
}

/** Os nomes das localidades em português, onde o estilo os mostra em inglês. */
export function applyPortugueseLabels(map: MapLibreMap) {
  for (const layer of map.getStyle().layers) {
    if (layer.type !== "symbol") continue;
    if (usesEnglishName(map.getLayoutProperty(layer.id, "text-field")))
      map.setLayoutProperty(layer.id, "text-field", [
        "coalesce",
        ["get", "name:pt"],
        ["get", "name"],
      ]);
  }
}

/**
 * O estilo refere ícones que não estão no seu sprite (ex.: "circle-11");
 * em vez de um aviso na consola, fica um ícone vazio.
 */
export function fillMissingImages(map: MapLibreMap) {
  map.setMissingStyleImageResolver((id) => {
    if (!map.hasImage(id)) map.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) });
  });
}

/** A camada por baixo da qual ficam as nossas áreas: por cima das estradas, por baixo dos nomes. */
export function firstLabelLayer(map: MapLibreMap): string | undefined {
  return firstNameLayer(map.getStyle().layers);
}

/** Os nomes das localidades numa cor nossa (no estilo escuro, quase não se leem). */
export function colorPlaceNames(map: MapLibreMap, color: string) {
  for (const layer of map.getStyle().layers)
    if (layer.type === "symbol" && layer.id.startsWith("place_"))
      map.setPaintProperty(layer.id, "text-color", color);
}

/** A letra das etiquetas do próprio estilo (o OpenFreeMap só serve as suas). */
export function styleFont(map: MapLibreMap): string[] | undefined {
  return map
    .getStyle()
    .layers.filter((l) => l.type === "symbol")
    .map((l) => map.getLayoutProperty(l.id, "text-font") as string[] | undefined)
    .find((font) => Array.isArray(font));
}
