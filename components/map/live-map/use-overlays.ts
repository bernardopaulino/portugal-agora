"use client";

import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useEffectEvent, type RefObject } from "react";

import { collection, type MapCollection } from "@/lib/map/features";
import type { LayerId } from "@/lib/map/layers";
import type { MapData } from "@/lib/map/map-data";
import { overlayLayers } from "@/lib/map/overlay-layers";
import type { MapPalette } from "@/lib/map/paint";
import { layerVisibility } from "@/lib/map/visibility";

import { colorPlaceNames, firstLabelLayer, styleFont } from "./style-setup";

interface Options {
  mapRef: RefObject<MapLibreMap | null>;
  styleReadyRef: RefObject<boolean>;
  styleVersion: number;
  data: MapData;
  palette: MapPalette;
  focus?: string;
  layer: LayerId;
  view3d: boolean;
}

/**
 * As fontes e camadas do site por cima do mapa base: criadas a cada estilo
 * carregado, com os dados atualizados e só a camada escolhida visível.
 */
export function useOverlays({
  mapRef,
  styleReadyRef,
  styleVersion,
  data,
  palette,
  focus,
  layer,
  view3d,
}: Options) {
  // (Re)criar fontes e camadas sempre que o estilo carrega. Com os dados, as
  // cores e o foco desse momento; os dados novos chegam pelo efeito seguinte.
  const addOverlays = useEffectEvent(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    if (palette.placeNames) colorPlaceNames(map, palette.placeNames);
    const firstLabel = firstLabelLayer(map);
    const sources: [string, MapCollection][] = [
      ...Object.entries(data),
      ["selected", collection([])],
    ];
    for (const [id, fc] of sources)
      if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: fc });
    for (const { layer, belowLabels } of overlayLayers(palette, { focus, font: styleFont(map) }))
      if (!map.getLayer(layer.id)) map.addLayer(layer, belowLabels ? firstLabel : undefined);
  });
  useEffect(() => addOverlays(), [styleVersion]);

  // Atualizar dados.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    for (const [id, fc] of Object.entries(data))
      (map.getSource(id) as GeoJSONSource | undefined)?.setData(fc);
  }, [mapRef, styleReadyRef, data, styleVersion]);

  // Visibilidade das camadas. No risco em 3D, a extrusão substitui o preenchimento.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    for (const [mapLayer, visibility] of layerVisibility(layer, view3d))
      if (map.getLayer(mapLayer)) map.setLayoutProperty(mapLayer, "visibility", visibility);
  }, [mapRef, styleReadyRef, layer, view3d, styleVersion]);
}
