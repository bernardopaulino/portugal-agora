"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { getVersion, setWorkerUrl } from "maplibre-gl";
import { useMemo } from "react";

import { registerRadarProtocol } from "@/components/map/radar-tiles";
import { registerReliefProtocol } from "@/components/map/relief";
import type { Region } from "@/data/districts";
import type { RadarView } from "@/lib/hooks/radar";
import { useWeather } from "@/lib/hooks/weather";
import { useI18n } from "@/lib/i18n/client";
import type { LayerId, RiskDay } from "@/lib/map/layers";
import { buildMapData } from "@/lib/map/map-data";
import type { OnSelect, Selection } from "@/lib/selection";
import type { CountryState } from "@/lib/state/aggregate";

import { mapPalette } from "./palette";
import { useBoundaries } from "./use-boundaries";
import { useFraming } from "./use-framing";
import { useMapInstance } from "./use-map-instance";
import { useOverlays } from "./use-overlays";
import { useRadarLayers } from "./use-radar";
import { useView3d } from "./use-view-3d";

// O worker do MapLibre v6 é servido a partir de public/maplibre/ (ver scripts/install/copy-maplibre-worker.mjs).
// Com a versão no endereço: o browser guarda-o (next.config.ts) e nunca usa o de outra versão.
setWorkerUrl(`/maplibre/maplibre-gl-worker.mjs?v=${getVersion()}`);

// O relevo da vista 3D dos incêndios vem por um protocolo próprio (ver relief.ts).
registerReliefProtocol();
// E as imagens do radar de chuva também (ver radar-tiles.ts).
registerRadarProtocol();

/**
 * O mapa MapLibre das páginas de tema. Cada parte vive no seu hook, pela
 * ordem em que os efeitos têm de correr: criar o mapa, as camadas (a cada
 * estilo carregado), os dados, a vista 3D e, por fim, a seleção e o
 * enquadramento (que precisam das camadas já criadas).
 */
export default function LiveMap({
  state,
  layer,
  riskDay = "today",
  selection,
  onSelect,
  onClear,
  focus,
  region,
  view3d = false,
  radar,
  onWebglLost,
}: {
  state: CountryState;
  layer: LayerId;
  /** Na camada de risco: hoje ou amanhã. */
  riskDay?: RiskDay;
  selection: Selection | null;
  onSelect: OnSelect;
  /** Tira a seleção (segundo toque no mesmo distrito ou evento). */
  onClear: () => void;
  /**
   * Slug do distrito da página (páginas de distrito): o mapa abre
   * enquadrado nele, só mostra o que é dele e esbate o resto do país.
   */
  focus?: string;
  region: Region;
  /**
   * Vista 3D: relevo nos incêndios, risco de incêndio em altura. A câmara
   * inclina e a rotação (com o compasso) só fica ligada nesta vista.
   */
  view3d?: boolean;
  /** Com a camada do radar: que imagens carregar e qual mostrar. */
  radar?: RadarView;
  /** O contexto WebGL perdeu-se: a vista 3D deixa de estar disponível. */
  onWebglLost?: () => void;
}) {
  const { t, locale } = useI18n();
  // Tempo e mar só são pedidos quando a camada aparece.
  const weather = useWeather(layer === "observed" || layer === "sea");
  const { districtGeo, concelhoGeo } = useBoundaries(layer, focus);
  const { containerRef, mapRef, navRef, cameraRef, styleReadyRef, styleVersion, theme } =
    useMapInstance({ focus, region, selection, onSelect, onClear, onWebglLost });
  const palette = mapPalette[theme];

  const data = useMemo(
    () => buildMapData({ state, weather, districtGeo, concelhoGeo, focus, riskDay, locale }),
    [state, weather, districtGeo, concelhoGeo, focus, riskDay, locale],
  );

  const shared = { mapRef, styleReadyRef, styleVersion };
  useOverlays({ ...shared, data, palette, focus, layer, view3d });
  useRadarLayers({ ...shared, theme, radar });
  useView3d({ ...shared, containerRef, navRef, cameraRef, view3d, layer, palette, t });
  useFraming({ ...shared, cameraRef, selection, region, focus, districtGeo, concelhoGeo });

  return (
    <div ref={containerRef} role="region" aria-label={t.map.ariaLabel} className="h-full w-full" />
  );
}
