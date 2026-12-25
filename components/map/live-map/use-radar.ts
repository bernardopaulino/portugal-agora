"use client";

import type { ErrorEvent, Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useEffectEvent, type RefObject } from "react";

import { radarTiles } from "@/components/map/radar-tiles";
import type { RadarView } from "@/lib/hooks/radar";
import { useI18n } from "@/lib/i18n/client";
import { radarAttribution } from "@/lib/map/style";
import type { RadarFrame } from "@/lib/radar/playlist";
import { RADAR_MAX_ZOOM, RADAR_TILE_SIZE } from "@/lib/radar/tiles";

/** Deixa ver as estradas e o relevo do mapa base por baixo da chuva. */
const OPACITY = 0.85;

const PREFIX = "radar:";
const idOf = (frame: RadarFrame) => `${PREFIX}${frame.path}`;

interface Options {
  mapRef: RefObject<MapLibreMap | null>;
  styleReadyRef: RefObject<boolean>;
  styleVersion: number;
  theme: "light" | "dark";
  /** Sem ele (outra camada à vista), as imagens saem do mapa. */
  radar?: RadarView;
}

/**
 * As imagens do radar de chuva: uma fonte e uma camada por imagem, por baixo
 * dos contornos dos distritos. Estão todas carregadas ao mesmo tempo e só uma
 * é opaca; assim, passar de uma para a outra não deixa o mapa em branco.
 */
export function useRadarLayers({ mapRef, styleReadyRef, styleVersion, theme, radar }: Options) {
  const { t } = useI18n();
  const frames = radar?.frames;
  const shown = radar?.shown;
  const settled = useEffectEvent((done: RadarFrame[], complete: boolean) =>
    radar?.onSettled(done, complete),
  );
  const attribution = useEffectEvent(() => radarAttribution(t));

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    const wanted = new Map((frames ?? []).map((frame) => [idOf(frame), frame]));
    for (const id of map.getLayersOrder())
      if (id.startsWith(PREFIX) && !wanted.has(id)) {
        map.removeLayer(id);
        map.removeSource(id);
      }
    if (!frames?.length) return;
    for (const [id, frame] of wanted) {
      if (map.getSource(id)) continue;
      map.addSource(id, {
        type: "raster",
        tiles: [radarTiles(theme, frame.path)],
        tileSize: RADAR_TILE_SIZE,
        maxzoom: RADAR_MAX_ZOOM,
        attribution: attribution(),
      });
      map.addLayer(
        {
          id,
          type: "raster",
          source: id,
          paint: {
            "raster-opacity": 0,
            "raster-opacity-transition": { duration: 0 },
            "raster-fade-duration": 0,
          },
        },
        "radar-fill",
      );
    }

    // "idle": já não falta carregar nada do que está à vista.
    let complete = true;
    const onError = (event: ErrorEvent & { sourceId?: string }) => {
      if (event.sourceId?.startsWith(PREFIX)) complete = false;
      // Com alguém à escuta, o MapLibre deixa de escrever os outros erros na consola.
      else console.error(event.error);
    };
    const onIdle = () => settled(frames, complete);
    map.on("error", onError);
    map.on("idle", onIdle);
    return () => {
      map.off("error", onError);
      map.off("idle", onIdle);
    };
  }, [mapRef, styleReadyRef, styleVersion, theme, frames]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    for (const frame of frames ?? [])
      if (map.getLayer(idOf(frame)))
        map.setPaintProperty(idOf(frame), "raster-opacity", frame.path === shown ? OPACITY : 0);
  }, [mapRef, styleReadyRef, styleVersion, theme, frames, shown]);
}
