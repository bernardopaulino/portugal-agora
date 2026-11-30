"use client";

import { Chip } from "@/components/status/chip";
import type { Region } from "@/data/districts";
import { useI18n } from "@/lib/i18n/client";
import type { LayerId, RiskDay } from "@/lib/map/layers";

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
        <div role="radiogroup" aria-label={t.map.show} className="flex flex-wrap gap-2">
          {views.map((v) => (
            <Chip key={v} role="radio" pressed={layer === v} onClick={() => onLayer(v)}>
              {t.map.layers[v]}
            </Chip>
          ))}
        </div>
      ) : null}
      {showRiskDay ? (
        <div role="radiogroup" aria-label={t.map.riskDay} className="flex flex-wrap gap-2">
          {(["today", "tomorrow"] as const).map((day) => (
            <Chip key={day} role="radio" pressed={riskDay === day} onClick={() => onRiskDay(day)}>
              {t.lists[day]}
            </Chip>
          ))}
        </div>
      ) : null}
      {has3d ? (
        <div role="radiogroup" aria-label={t.view3d.group} className="flex flex-wrap gap-2">
          <Chip role="radio" pressed={!active3d} onClick={() => onView("map")}>
            {t.view3d.map}
          </Chip>
          <Chip role="radio" pressed={active3d} onClick={() => onView("3d")} disabled={!can3d}>
            {t.view3d.threeD}
          </Chip>
        </div>
      ) : null}
      {showZones ? (
        <div role="radiogroup" aria-label={t.map.zone} className="flex flex-wrap gap-2">
          {zones.map((r) => (
            <Chip key={r} role="radio" pressed={region === r} onClick={() => onRegion(r)}>
              {t.map.regions[r]}
            </Chip>
          ))}
        </div>
      ) : null}
    </div>
  );
}
