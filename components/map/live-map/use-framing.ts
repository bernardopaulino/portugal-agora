"use client";

import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { useEffect, type RefObject } from "react";

import { getDistrict, regionBounds, type Region } from "@/data/districts";
import { FIT_PADDING } from "@/lib/map/camera";
import { bboxOf, collection, pointFeature, type MapCollection } from "@/lib/map/features";
import type { Selection } from "@/lib/selection";

import { refit, tilt, type CameraState } from "./camera";

interface Options {
  mapRef: RefObject<MapLibreMap | null>;
  cameraRef: RefObject<CameraState>;
  styleReadyRef: RefObject<boolean>;
  styleVersion: number;
  selection: Selection | null;
  region: Region;
  focus?: string;
  districtGeo: MapCollection | null;
  concelhoGeo: MapCollection | null;
}

type Filter = Parameters<MapLibreMap["setFilter"]>[1];
const matchSlug = (slug: string): Filter => ["==", ["get", "slug"], slug];
const matchDico = (dico: string): Filter => ["==", ["get", "dico"], dico];

/** Realçar e enquadrar a seleção; enquadrar a região ou o distrito da página. */
export function useFraming({
  mapRef,
  cameraRef,
  styleReadyRef,
  styleVersion,
  selection,
  region,
  focus,
  districtGeo,
  concelhoGeo,
}: Options) {
  // Seleção: realçar e enquadrar.
  useEffect(() => {
    const map = mapRef.current;
    // A camada só existe depois de o efeito de camadas correr para este estilo.
    if (!map || !styleReadyRef.current || !map.getLayer("selected-district")) return;
    const camera = cameraRef.current;
    const selected = map.getSource("selected") as GeoJSONSource | undefined;
    if (!selection) {
      map.setFilter("selected-district", matchSlug(""));
      if (map.getLayer("selected-concelho")) map.setFilter("selected-concelho", matchDico(""));
      selected?.setData(collection([]));
      // A seleção saiu (segundo toque ou o botão de fechar): volta à vista
      // inicial, o país (ou a região), ou o distrito numa página de distrito.
      if (camera.hadSelection) {
        camera.hadSelection = false;
        camera.userMoved = false;
        camera.fit?.(700);
      }
      return;
    }
    camera.hadSelection = true;
    // A pessoa pediu para ver este evento: mudar de tamanho já não reenquadra.
    camera.userMoved = true;
    map.setFilter(
      "selected-concelho",
      matchDico(selection.type === "concelho" ? selection.dico : ""),
    );
    if (selection.type === "concelho") {
      map.setFilter("selected-district", matchSlug(""));
      selected?.setData(collection([]));
      const features = (concelhoGeo?.features ?? []).filter(
        (f) => f.properties.dico === selection.dico,
      );
      const bounds = bboxOf(features);
      if (bounds) map.fitBounds(bounds, { padding: 60, maxZoom: 10, duration: 700, ...tilt(map) });
    } else if (selection.type === "district") {
      map.setFilter("selected-district", matchSlug(selection.slug));
      selected?.setData(collection([]));
      const features = (districtGeo?.features ?? []).filter(
        (f) => f.properties.slug === selection.slug,
      );
      const bounds = bboxOf(features);
      if (bounds) map.fitBounds(bounds, { padding: 40, maxZoom: 9, duration: 700, ...tilt(map) });
    } else {
      map.setFilter("selected-district", matchSlug(""));
      selected?.setData(collection([pointFeature(selection.coordinates, {})]));
      map.flyTo({ center: selection.coordinates, zoom: Math.max(map.getZoom(), 9), duration: 700 });
    }
  }, [mapRef, cameraRef, styleReadyRef, selection, styleVersion, districtGeo, concelhoGeo]);

  // Mudar de região (Continente / Açores / Madeira).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || focus) return;
    const camera = cameraRef.current;
    camera.userMoved = false;
    camera.fit = (duration) =>
      map.fitBounds(regionBounds[region], { padding: FIT_PADDING, duration, ...tilt(map) });
    camera.fit(600);
  }, [mapRef, cameraRef, region, focus]);

  // Enquadrar o distrito em foco quando os limites chegam.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus || !districtGeo) return;
    // Nas ilhas, o enquadramento da região (a Madeira inclui as Selvagens, a 280 km:
    // com elas, a ilha ficava minúscula e os concelhos não se viam).
    const district = getDistrict(focus);
    const bounds =
      district && district.region !== "continente"
        ? regionBounds[district.region]
        : bboxOf(districtGeo.features.filter((f) => f.properties.slug === focus));
    if (!bounds) return;
    cameraRef.current.fit = (duration) =>
      map.fitBounds(bounds, { padding: 32, duration, ...tilt(map) });
    refit(map, cameraRef);
  }, [mapRef, cameraRef, focus, districtGeo]);
}
