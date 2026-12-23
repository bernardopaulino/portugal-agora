"use client";

import { ChipGroup } from "@/components/status/chip";
import type { Region } from "@/data/districts";
import { useI18n } from "@/lib/i18n/client";
import type { LayerId, RiskDay } from "@/lib/map/layers";

const RISK_DAYS = ["today", "tomorrow"] as const satisfies readonly RiskDay[];

/**
 * As escolhas por cima do mapa, cada uma só quando faz sentido: a camada,
 * o dia do risco, mapa ou 3D, e a zona (Continente / Açores / Madeira).
 */
export function MapControls({
  views,
  layer,
  onLayer,
  showRiskDay,
  riskDay,
  onRiskDay,
  has3d,
  active3d,
  can3d,
  onView,
  zones,
  region,
  onRegion,
}: {
  /** As camadas que a página pode mostrar; a escolha só aparece com mais de uma. */
  views: LayerId[];
  layer: LayerId;
  onLayer: (layer: LayerId) => void;
  /** Hoje ou amanhã: só quando há previsão do risco para mostrar. */
  showRiskDay: boolean;
  riskDay: RiskDay;
  onRiskDay: (day: RiskDay) => void;
  /** Esta camada tem vista 3D? */
  has3d: boolean;
  /** A vista 3D está a ser mostrada? */
  active3d: boolean;
  /** Há WebGL (e não se perdeu): sem ele, o botão 3D fica desligado. */
  can3d: boolean;
  onView: (view: "map" | "3d") => void;
  /** As zonas com dados desta camada (a escolha só aparece com mais de uma). */
  zones: readonly Region[];
  region: Region;
  onRegion?: (region: Region) => void;
}) {
  const { t } = useI18n();
  const showZones = onRegion && zones.length > 1;
  if (!showZones && views.length <= 1 && !showRiskDay && !has3d) return null;
  return (
    // Entre grupos, 1rem no telemóvel: "Hoje | Amanhã" e "Mapa | 3D" cabem numa linha a 360px.
    <div className="flex flex-wrap gap-x-4 gap-y-3 sm:gap-x-6">
      {views.length > 1 ? (
        <ChipGroup
          label={t.map.show}
          value={layer}
          onChange={onLayer}
          options={views.map((v) => ({ value: v, label: t.map.layers[v] }))}
        />
      ) : null}
      {showRiskDay ? (
        <ChipGroup
          label={t.map.riskDay}
          value={riskDay}
          onChange={onRiskDay}
          options={RISK_DAYS.map((day) => ({ value: day, label: t.lists[day] }))}
        />
      ) : null}
      {has3d ? (
        <ChipGroup
          label={t.view3d.group}
          value={active3d ? "3d" : "map"}
          onChange={onView}
          options={[
            { value: "map", label: t.view3d.map },
            { value: "3d", label: t.view3d.threeD, disabled: !can3d },
          ]}
        />
      ) : null}
      {showZones ? (
        <ChipGroup
          label={t.map.zone}
          value={region}
          onChange={onRegion}
          options={zones.map((r) => ({ value: r, label: t.map.regions[r] }))}
        />
      ) : null}
    </div>
  );
}
