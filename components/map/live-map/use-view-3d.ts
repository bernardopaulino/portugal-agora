"use client";

import { NavigationControl, type Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useEffectEvent, type RefObject } from "react";

import { RELIEF_TILES } from "@/components/map/relief";
import { MAP_3D_PITCH, RELIEF_EXAGGERATION } from "@/lib/geo/scales";
import { cameraDuration } from "@/lib/hooks/webgl";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cubicInOut, cubicOut, ENTRY_BEARING, view3dTiming } from "@/lib/map/camera";
import type { LayerId } from "@/lib/map/layers";
import { hillshadeLayer } from "@/lib/map/overlay-layers";
import type { MapPalette } from "@/lib/map/paint";
import { reliefAttribution } from "@/lib/map/style";

import type { CameraState } from "./camera";

/**
 * Relevo da vista 3D dos incêndios: Mapterhorn (terrarium, sem chave), com
 * dados da DGT no continente, do IGP na Madeira e Copernicus GLO-30 no resto.
 * Só é pedido quando a pessoa escolhe 3D (ver relief.ts e a CSP em next.config.ts).
 */
const reliefSource = (t: Dictionary) => ({
  type: "raster-dem" as const,
  tiles: [RELIEF_TILES],
  tileSize: 512,
  encoding: "terrarium" as const,
  maxzoom: 12,
  attribution: reliefAttribution(t),
});

/**
 * Faz subir a extrusão do risco (de 0 à altura da classe). O MapLibre não
 * anima propriedades que dependem dos dados, por isso o fator muda a cada
 * fotograma, só durante a subida.
 */
function growExtrusion(map: MapLibreMap, duration: number, delay = 0) {
  const set = (f: number) => {
    if (map.getLayer("risk-extrusion"))
      map.setPaintProperty("risk-extrusion", "fill-extrusion-height", ["*", ["get", "height"], f]);
  };
  if (duration <= 0) return set(1);
  set(0);
  const start = performance.now() + delay;
  const step = (now: number) => {
    const k = Math.min(1, Math.max(0, (now - start) / duration));
    set(cubicOut(k));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Relevo (incêndios) ou só inclinação (risco em altura). */
function applyRelief(map: MapLibreMap, on: boolean, palette: MapPalette, t: Dictionary) {
  if (!on) {
    if (map.getLayer("relief-hillshade"))
      map.setLayoutProperty("relief-hillshade", "visibility", "none");
    if (map.getTerrain()) map.setTerrain(null);
    return;
  }
  // Duas fontes iguais: o MapLibre desenha melhor o sombreado e o terreno separados.
  if (!map.getSource("relief-dem")) map.addSource("relief-dem", reliefSource(t));
  if (!map.getSource("relief-shade")) map.addSource("relief-shade", reliefSource(t));
  if (!map.getLayer("relief-hillshade"))
    map.addLayer(hillshadeLayer(palette), map.getLayer("risk-fill") ? "risk-fill" : undefined);
  map.setLayoutProperty("relief-hillshade", "visibility", "visible");
  map.setTerrain({ source: "relief-dem", exaggeration: RELIEF_EXAGGERATION });
}

/** Rotação (arrastar, dois dedos, teclado) só na vista 3D. */
function allowRotation(map: MapLibreMap, on: boolean) {
  if (on) {
    map.dragRotate.enable();
    map.touchZoomRotate.enableRotation();
    map.keyboard.enableRotation();
  } else {
    map.dragRotate.disable();
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
  }
}

interface Options {
  mapRef: RefObject<MapLibreMap | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  navRef: RefObject<NavigationControl | null>;
  cameraRef: RefObject<CameraState>;
  styleReadyRef: RefObject<boolean>;
  styleVersion: number;
  view3d: boolean;
  layer: LayerId;
  palette: MapPalette;
  t: Dictionary;
}

/**
 * Vista 3D: relevo (incêndios) ou só inclinação (risco em altura); rotação
 * e compasso só aqui. A câmara move-se uma vez, quando a vista muda.
 */
export function useView3d({
  mapRef,
  containerRef,
  navRef,
  cameraRef,
  styleReadyRef,
  styleVersion,
  view3d,
  layer,
  palette,
  t,
}: Options) {
  // As cores e os textos são os do momento; só a vista, a camada e um estilo
  // novo (que apaga o relevo) voltam a correr o efeito.
  const apply = useEffectEvent((view3d: boolean, layer: LayerId) => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    applyRelief(map, view3d && layer === "fires", palette, t);
    allowRotation(map, view3d);

    const camera = cameraRef.current;
    if (camera.was3d === view3d) return;
    camera.was3d = view3d;
    if (navRef.current) map.removeControl(navRef.current);
    navRef.current = new NavigationControl({ showCompass: view3d, visualizePitch: view3d });
    map.addControl(navRef.current, "top-right");
    // A primeira entrada em 3D (ao abrir a página) é a viagem longa: a câmara
    // inclina-se e roda um pouco. As trocas seguintes são curtas.
    const first = view3d && !camera.entered;
    if (view3d) camera.entered = true;
    const timing = view3dTiming(first, cameraDuration());
    if (containerRef.current) containerRef.current.dataset.cameraDuration = String(timing.camera);
    map.easeTo(
      view3d
        ? {
            pitch: MAP_3D_PITCH,
            bearing: first ? ENTRY_BEARING : map.getBearing(),
            duration: timing.camera,
            // Só a primeira entrada leva curva própria. Não passar "easing: undefined":
            // apagava a curva por omissão do MapLibre, que rebentava a meio do desenho
            // ("easing is not a function") e o mapa deixava de se mexer.
            ...(first ? { easing: cubicInOut } : {}),
          }
        : { pitch: 0, bearing: 0, duration: timing.camera },
    );
    // No risco em altura, os concelhos sobem do chão até à altura da classe.
    if (view3d && layer === "risk") growExtrusion(map, timing.grow, timing.growDelay);
  });
  useEffect(() => apply(view3d, layer), [view3d, layer, styleVersion]);
}
