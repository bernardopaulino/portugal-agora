"use client";

import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "@/components/layout/link";
import { useCallback, useState } from "react";

import type { Region } from "@/data/districts";
import { useRadar, useRadarPlayer } from "@/lib/hooks/radar";
import { useWebGL } from "@/lib/hooks/webgl";
import { useI18n } from "@/lib/i18n/client";
import { layerTopic, type LayerId, type RiskDay } from "@/lib/map/layers";
import { mode3dFor, zonesFor } from "@/lib/map/panel";
import type { OnSelect, Selection } from "@/lib/selection";
import type { CountryState } from "@/lib/state/aggregate";
import { cn } from "@/lib/utils";

import { MapBoundary } from "./map-boundary";
import { MapControls } from "./map-controls";
import { MapDetail } from "./map-detail";
import { MapLegend } from "./map-legend";
import { preloaded } from "./preload";
import { RadarPanel } from "./radar-panel";

const LiveMap = dynamic(() => import("./live-map"), {
  ssr: false,
  loading: () => <MapLoading />,
});

// O three só é pedido quando alguém escolhe a vista 3D dos sismos.
const QuakeDepth = dynamic(() => import("./quake-depth"), {
  ssr: false,
  loading: () => <MapLoading />,
});

function MapLoading() {
  const { t } = useI18n();
  return (
    <div className="flex h-full w-full items-center justify-center bg-surface-2 text-ink-2">
      {t.map.loading}
    </div>
  );
}

/**
 * O mapa de uma página de tema: mostra só a camada desse tema. Na página
 * do risco (risco de incêndio e qualidade do ar) há uma escolha entre as
 * duas, uma de cada vez. Com `focus` (páginas de distrito), o mapa fica no
 * distrito e há uma ligação para o mesmo tema em todo o país.
 */
export function MapPanel({
  state,
  views,
  layer,
  onLayer,
  selection,
  onSelect,
  onClearSelection,
  region,
  onRegion,
  focus,
  className,
}: {
  state: CountryState;
  /** As camadas que esta página pode mostrar (normalmente só uma). */
  views: LayerId[];
  layer: LayerId;
  onLayer: (layer: LayerId) => void;
  selection: Selection | null;
  onSelect: OnSelect;
  onClearSelection: () => void;
  region: Region;
  onRegion?: (region: Region) => void;
  focus?: string;
  className?: string;
}) {
  const { t, path } = useI18n();
  // O risco de incêndio tem previsão para hoje e amanhã (só no continente).
  const [riskDay, setRiskDay] = useState<RiskDay>("today");
  // Nas páginas nacionais, só as zonas que têm dados desta camada.
  const zones = zonesFor(layer);
  const shownRegion: Region = !onRegion || zones.includes(region) ? region : "continente";
  const showRiskDay =
    layer === "risk" && shownRegion === "continente" && state.fireRisk.data !== null;
  // Os mapas que têm vista 3D abrem nela (com a entrada da câmara); "Mapa" volta ao 2D.
  // O estado é deste componente, por isso reinicia ao mudar de página.
  const [view, setView] = useState<"map" | "3d">("3d");
  // Se o código já veio de antemão (components/map/preload.ts), desenha-se logo, sem
  // o "A carregar o mapa…". Escolhido uma vez: mudar depois remontaria o mapa.
  const [Map2d] = useState(() => preloaded("map") ?? LiveMap);
  const [Depth] = useState(() => preloaded("depth") ?? QuakeDepth);
  const webgl = useWebGL();
  const [lost, setLost] = useState(false);
  const mode3d = mode3dFor(layer, showRiskDay);
  const can3d = webgl && !lost;
  const active3d = view === "3d" && can3d ? mode3d : null;
  const quakes = (state.earthquakes.data ?? []).filter((q) => !focus || q.place.district === focus);
  const showRadar = layer === "radar";
  const radar = useRadar(showRadar);
  const player = useRadarPlayer(radar?.data?.frames);
  const onWebglLost = useCallback(() => {
    setLost(true);
    setView("map");
  }, []);
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <MapControls
        views={views}
        layer={layer}
        onLayer={onLayer}
        showRiskDay={showRiskDay}
        riskDay={riskDay}
        onRiskDay={setRiskDay}
        has3d={mode3d !== null}
        active3d={active3d !== null}
        can3d={can3d}
        onView={setView}
        zones={zones}
        region={shownRegion}
        onRegion={onRegion}
      />
      {mode3d && lost ? <p className="text-sm text-ink-2">{t.view3d.lost}</p> : null}
      <div className="relative h-[45vh] min-h-[300px] overflow-hidden rounded-2xl glass sm:h-[62vh] sm:min-h-[360px] lg:h-[min(66vh,720px)]">
        <MapBoundary>
          {active3d === "depth" ? (
            <Depth
              quakes={quakes}
              region={shownRegion}
              focus={focus}
              selection={selection}
              onSelect={onSelect}
              onClear={onClearSelection}
              generatedAt={state.generatedAt}
              onFailed={onWebglLost}
            />
          ) : (
            <Map2d
              state={state}
              layer={layer}
              riskDay={riskDay}
              selection={selection}
              onSelect={onSelect}
              onClear={onClearSelection}
              region={shownRegion}
              focus={focus}
              view3d={active3d !== null}
              radar={showRadar ? player.view : undefined}
              onWebglLost={onWebglLost}
            />
          )}
        </MapBoundary>
        {selection ? (
          <MapDetail state={state} selection={selection} layer={layer} onClose={onClearSelection} />
        ) : null}
      </div>
      {showRadar ? (
        <RadarPanel
          result={radar}
          player={webgl ? player : null}
          region={shownRegion}
          focus={focus}
        />
      ) : (
        <MapLegend
          layer={layer}
          region={shownRegion}
          mode3d={active3d}
          quakes={quakes}
          focus={focus}
        />
      )}
      {focus ? (
        <Link
          href={path(layerTopic[layer])}
          className="inline-flex min-h-11 items-center gap-1.5 self-start text-base font-bold"
        >
          {t.map.seeCountry[layer]} <ArrowRight aria-hidden className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}
