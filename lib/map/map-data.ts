import { getDistrict } from "@/data/districts";
import { quakeRadiusPx, riskHeight } from "@/lib/geo/scales";
import type { Weather } from "@/lib/hooks/weather";
import type { Locale } from "@/lib/i18n/locales";
import type { CountryState } from "@/lib/state/aggregate";
import { districtShownLevel } from "@/lib/state/levels";

import { collection, pointFeature, type MapCollection } from "./features";
import { seaRange } from "./labels";
import type { RiskDay } from "./layers";

/** As fontes GeoJSON do mapa, pela ordem em que são criadas. */
export interface MapData {
  districts: MapCollection;
  concelhos: MapCollection;
  fires: MapCollection;
  quakes: MapCollection;
  air: MapCollection;
  observed: MapCollection;
  sea: MapCollection;
}

export interface MapDataInput {
  state: CountryState;
  /** Tempo e mar (/api/weather): null enquanto não chegam ou fora dessas camadas. */
  weather: Pick<Weather, "observations" | "sea"> | null;
  /** Limites (public/geo/): null enquanto não chegam. */
  districtGeo: MapCollection | null;
  concelhoGeo: MapCollection | null;
  /** Distrito da página: só o que é dele. */
  focus?: string;
  riskDay: RiskDay;
  locale: Locale;
}

/**
 * Os dados do mapa a partir do estado. Numa página de distrito, só o que é
 * do distrito, para o mapa mostrar o mesmo que a lista.
 */
export function buildMapData({
  state,
  weather,
  districtGeo,
  concelhoGeo,
  focus,
  riskDay,
  locale,
}: MapDataInput): MapData {
  const inFocus = (district: unknown) => !focus || district === focus;

  const districts = collection(
    (districtGeo?.features ?? []).map((f) => ({
      ...f,
      properties: {
        ...f.properties,
        level: districtShownLevel(state, f.properties.slug as string),
      },
    })),
  );

  const risk = state.fireRisk.data?.[riskDay].byDico ?? {};
  const concelhos = collection(
    (concelhoGeo?.features ?? [])
      .filter((f) => inFocus(f.properties.district))
      .map((f) => ({
        ...f,
        properties: {
          ...f.properties,
          risk: risk[f.properties.dico as string] ?? 0,
          height: riskHeight(risk[f.properties.dico as string] ?? 0),
        },
      })),
  );

  const fires = collection(
    (state.fires.data ?? [])
      .filter((f) => f.coordinates && inFocus(f.place.district))
      .map((f) =>
        pointFeature(f.coordinates!, {
          eventId: f.id,
          level: f.severity,
          active: f.active,
          region: f.place.region,
          size: Math.min(6 + Math.sqrt(f.operatives) * 1.6, 22),
        }),
      ),
  );

  const quakes = collection(
    (state.earthquakes.data ?? [])
      .filter((q) => q.coordinates && inFocus(q.place.district))
      .map((q) =>
        pointFeature(q.coordinates!, {
          eventId: q.id,
          level: q.severity,
          region: q.place.region,
          size: quakeRadiusPx(q.magnitude),
          age: Date.parse(state.generatedAt) - Date.parse(q.occurredAt),
        }),
      ),
  );

  const air = collection(
    (state.airQuality.data ?? []).flatMap((a) => {
      const d = getDistrict(a.district);
      return d && inFocus(a.district)
        ? [pointFeature([d.lon, d.lat], { district: a.district, level: a.severity, eaqi: a.eaqi })]
        : [];
    }),
  );

  // Tempo agora: a estação de cada distrito, com a temperatura por cima.
  const observed = collection(
    Object.entries(weather?.observations.data ?? {})
      .filter(([district]) => inFocus(district))
      .map(([district, o]) =>
        pointFeature(o.coordinates, { district, label: `${Math.round(o.temperature)}°` }),
      ),
  );

  // Mar: cada ponto de previsão, com a altura das ondas de hoje.
  const sea = collection(
    Object.entries(weather?.sea.data ?? {})
      .filter(([district]) => inFocus(district))
      .flatMap(([district, spots]) =>
        spots.map((spot) => {
          const today = spot.days[0];
          const label = seaRange(today?.seaMin, today?.seaMax, locale) ?? "";
          return pointFeature(spot.coordinates, { district, label });
        }),
      ),
  );

  return { districts, concelhos, fires, quakes, air, observed, sea };
}
