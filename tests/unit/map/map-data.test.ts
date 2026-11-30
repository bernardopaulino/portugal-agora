import { describe, expect, it } from "vitest";

import { getDistrict } from "@/data/districts";
import { riskHeight } from "@/lib/geo/scales";
import { collection, type MapCollection } from "@/lib/map/features";
import { buildMapData, type MapDataInput } from "@/lib/map/map-data";
import type { CountryState } from "@/lib/state/aggregate";

const square = (properties: Record<string, unknown>) => ({
  type: "Feature" as const,
  geometry: {
    type: "Polygon" as const,
    coordinates: [
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
      ],
    ],
  },
  properties,
});

const districtGeo: MapCollection = collection([
  square({ slug: "lisboa" }),
  square({ slug: "porto" }),
]);
const concelhoGeo: MapCollection = collection([
  square({ dico: "1106", district: "lisboa" }),
  square({ dico: "1312", district: "porto" }),
]);

function state(levelKnown = true): CountryState {
  return {
    generatedAt: "2026-11-30T12:00:00Z",
    levelKnown,
    districts: { lisboa: { slug: "lisboa", level: "orange", warnings: 1, activeFires: 1 } },
    fireRisk: {
      data: {
        today: { date: "2026-11-30", byDico: { "1106": 4 } },
        tomorrow: { date: "2026-12-01", byDico: { "1106": 2, "1312": 5 } },
      },
    },
    fires: {
      data: [
        {
          id: "f1",
          severity: "red",
          active: true,
          operatives: 100,
          coordinates: [-9.2, 38.8],
          place: { district: "lisboa", region: "continente" },
        },
        { id: "f2", severity: "none", active: false, operatives: 4, place: { district: "porto" } },
      ],
    },
    earthquakes: {
      data: [
        {
          id: "q1",
          severity: "none",
          magnitude: 2,
          coordinates: [-8.6, 41.1],
          occurredAt: "2026-11-30T11:00:00Z",
          place: { district: "porto", region: "continente" },
        },
      ],
    },
    airQuality: { data: [{ district: "lisboa", severity: "yellow", eaqi: 3 }] },
  } as unknown as CountryState;
}

const weather = {
  observations: {
    data: { lisboa: { coordinates: [-9.15, 38.72], temperature: 18.6 } },
  },
  sea: {
    data: {
      lisboa: [{ coordinates: [-9.4, 38.7], days: [{ seaMin: 1, seaMax: 1.5 }] }],
      porto: [{ coordinates: [-8.7, 41.2], days: [] }],
    },
  },
} as unknown as MapDataInput["weather"];

const input = (over: Partial<MapDataInput> = {}): MapDataInput => ({
  state: state(),
  weather,
  districtGeo,
  concelhoGeo,
  riskDay: "today",
  locale: "pt",
  ...over,
});

describe("dados do mapa", () => {
  it("o nível de cada distrito; sem avisos do IPMA, desconhecido", () => {
    const levels = (s: CountryState) =>
      buildMapData(input({ state: s })).districts.features.map((f) => f.properties.level);
    expect(levels(state())).toEqual(["orange", "none"]);
    expect(levels(state(false))).toEqual(["unknown", "unknown"]);
  });

  it("o risco e a altura de cada concelho, no dia escolhido", () => {
    const risk = (riskDay: "today" | "tomorrow") =>
      buildMapData(input({ riskDay })).concelhos.features.map((f) => [
        f.properties.risk,
        f.properties.height,
      ]);
    expect(risk("today")).toEqual([
      [4, riskHeight(4)],
      [0, 0],
    ]);
    expect(risk("tomorrow")).toEqual([
      [2, riskHeight(2)],
      [5, riskHeight(5)],
    ]);
  });

  it("sem limites ainda, coleções vazias", () => {
    const data = buildMapData(input({ districtGeo: null, concelhoGeo: null, weather: null }));
    expect(data.districts.features).toEqual([]);
    expect(data.concelhos.features).toEqual([]);
    expect(data.observed.features).toEqual([]);
    expect(data.sea.features).toEqual([]);
  });

  it("incêndios e sismos com coordenadas, com o id do evento", () => {
    const data = buildMapData(input());
    expect(data.fires.features).toHaveLength(1);
    expect(data.fires.features[0]!.properties).toEqual({
      eventId: "f1",
      level: "red",
      active: true,
      region: "continente",
      size: 22,
    });
    expect(data.quakes.features[0]!.properties).toMatchObject({
      eventId: "q1",
      level: "none",
      age: 3_600_000,
    });
  });

  it("ar na capital do distrito; tempo e mar com a etiqueta", () => {
    const data = buildMapData(input());
    const lisboa = getDistrict("lisboa")!;
    expect(data.air.features[0]!.geometry).toEqual({
      type: "Point",
      coordinates: [lisboa.lon, lisboa.lat],
    });
    expect(data.observed.features[0]!.properties).toEqual({ district: "lisboa", label: "19°" });
    expect(data.sea.features.map((f) => f.properties.label)).toEqual(["1,0–1,5 m", ""]);
  });

  it("numa página de distrito, só o que é dele (os limites dos distritos ficam todos)", () => {
    const data = buildMapData(input({ focus: "lisboa" }));
    expect(data.districts.features).toHaveLength(2);
    expect(data.concelhos.features.map((f) => f.properties.dico)).toEqual(["1106"]);
    expect(data.quakes.features).toEqual([]);
    expect(data.sea.features.map((f) => f.properties.district)).toEqual(["lisboa"]);
  });
});
