"use client";

import { riskColors } from "@/components/cards/fire-risk";
import { type Level, levels } from "@/components/status/severity";
import type { Region } from "@/data/districts";
import { DEPTH_EXAGGERATION, RELIEF_EXAGGERATION } from "@/lib/geo/scales";
import { useI18n } from "@/lib/i18n/client";
import type { LayerId } from "@/lib/map/layers";
import { depthCoverage, type Mode3d } from "@/lib/map/panel";
import { fireRiskLabels } from "@/lib/sources/labels";
import type { EarthquakeEvent } from "@/lib/sources/types";
import { cn } from "@/lib/utils";

type Severe = "red" | "orange" | "yellow" | "none";

/** Escala de níveis, do mais baixo ao mais alto; `none` é a cor do primeiro. */
function Scale({ labels, none }: { labels: Record<Severe, string>; none: Level }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {(["none", "yellow", "orange", "red"] as const).map((l) => (
        <span key={l} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className={cn("size-3.5 rounded-full", levels[l === "none" ? none : l].solid)}
          />
          {labels[l]}
        </span>
      ))}
    </span>
  );
}

/** As classes do risco de incêndio (só há no continente). */
function RiskScale({ region }: { region: Region }) {
  const { t } = useI18n();
  if (region !== "continente") return <span>{t.map.riskMainlandOnly}</span>;
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="font-bold">{t.map.risk}</span>
      {[1, 2, 3, 4, 5].map((l) => (
        <span key={l} className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-3.5 rounded-sm" style={{ background: riskColors[l] }} />
          {t.term(fireRiskLabels[l]!)}
        </span>
      ))}
    </span>
  );
}

/** O que a vista 3D acrescenta à legenda: a escala exagerada e as notas. */
function Notes3d({
  mode3d,
  region,
  quakes,
  focus,
}: {
  mode3d: Mode3d;
  region: Region;
  quakes: EarthquakeEvent[];
  focus?: string;
}) {
  const { t } = useI18n();
  if (mode3d === "relief")
    return <span className="font-bold text-ink">{t.view3d.reliefLegend(RELIEF_EXAGGERATION)}</span>;
  if (mode3d === "height")
    return <span className="font-bold text-ink">{t.view3d.heightLegend}</span>;
  const { outside, missingDepth } = depthCoverage(quakes, region, focus);
  return (
    <>
      <span className="font-bold text-ink">{t.view3d.depthLegend(DEPTH_EXAGGERATION)}</span>
      <span>{t.view3d.depthMarks}</span>
      {missingDepth ? <span>{t.view3d.depthMissing}</span> : null}
      {outside > 0 ? <span>{t.view3d.outside(outside)}</span> : null}
    </>
  );
}

/**
 * Legenda só da camada mostrada, com as cores que o mapa usa nessa camada. A
 * do radar está com os comandos dele (radar-panel.tsx).
 */
export function MapLegend({
  layer,
  region,
  mode3d,
  quakes,
  focus,
}: {
  layer: Exclude<LayerId, "radar">;
  region: Region;
  /** A vista 3D mostrada, se for o caso. */
  mode3d: Mode3d | null;
  /** Sismos da página (para as notas da vista em profundidade). */
  quakes: EarthquakeEvent[];
  /** Distrito da página, se for o caso: o bloco 3D é o dele. */
  focus?: string;
}) {
  const { t } = useI18n();
  let items: React.ReactNode;
  if (layer === "warnings") items = <Scale labels={t.levels} none="none" />;
  else if (layer === "fires") items = <Scale labels={t.map.fireLegend} none="unknown" />;
  else if (layer === "air") items = <Scale labels={t.map.airLegend} none="none" />;
  else if (layer === "observed") items = <span>{t.map.observedLegend}</span>;
  else if (layer === "sea") items = <span>{t.map.seaLegend}</span>;
  else if (layer === "quakes")
    items = (
      <>
        <Scale labels={t.map.quakeLevels} none="info" />
        <span>{t.map.quakeLegend}</span>
      </>
    );
  else items = <RiskScale region={region} />;

  return (
    <div data-testid="map-legend" className="flex flex-col gap-2 text-sm text-ink-2">
      {mode3d ? <Notes3d mode3d={mode3d} region={region} quakes={quakes} focus={focus} /> : null}
      {mode3d === "depth" ? <Scale labels={t.map.quakeLevels} none="info" /> : items}
    </div>
  );
}
