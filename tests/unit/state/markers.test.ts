import { describe, expect, it } from "vitest";

import type { CountryState } from "@/lib/state/aggregate";
import { districtRisk, mapMarkers, sceneMarkers } from "@/lib/state/markers";

const NOW = "2026-10-10T12:00:00.000Z";
const DAY = 86_400_000;

function fire(id: string, district: string, active = true, operatives = 10) {
  return {
    id,
    active,
    operatives,
    coordinates: [-9.1, 38.7] as [number, number],
    place: { district, region: "continente" },
  };
}

function quake(id: string, district: string, daysAgo: number, felt = true) {
  return {
    id,
    felt,
    magnitude: 3.1,
    coordinates: [-9.2, 38.6] as [number, number],
    occurredAt: new Date(Date.parse(NOW) - daysAgo * DAY).toISOString(),
    place: { district, region: "continente" },
  };
}

const state = {
  generatedAt: NOW,
  fires: {
    id: "fogos",
    status: "ok",
    data: [fire("f1", "lisboa"), fire("f2", "porto"), fire("f3", "lisboa", false)],
  },
  earthquakes: {
    id: "ipma-seismic",
    status: "ok",
    data: [quake("q1", "lisboa", 1), quake("q2", "lisboa", 8), quake("q3", "porto", 2, false)],
  },
  fireRisk: {
    id: "ipma-rcm",
    status: "ok",
    data: { today: { date: "a", byDico: { "1106": 3, "1105": 4, "1301": 2 } } },
  },
} as unknown as CountryState;

describe("mapMarkers", () => {
  it("incêndios em curso e sismos sentidos nos últimos 7 dias, sismos primeiro", () => {
    expect(mapMarkers(state).map((m) => m.id)).toEqual(["q1", "f1", "f2"]);
  });

  it("só os de um distrito", () => {
    expect(mapMarkers(state, "porto").map((m) => m.id)).toEqual(["f2"]);
  });

  it("sem dados, sem marcadores", () => {
    const empty = { ...state, fires: { data: null }, earthquakes: { data: null } };
    expect(mapMarkers(empty as unknown as CountryState)).toEqual([]);
  });
});

describe("sceneMarkers", () => {
  it("projeta os marcadores e junta os operacionais e o distrito", () => {
    const { fires, quakes } = sceneMarkers(state, "lisboa");
    expect(fires).toHaveLength(1);
    expect(fires[0]).toMatchObject({ id: "f1", people: 10, slug: "lisboa" });
    expect(quakes).toHaveLength(1);
    expect(quakes[0]).toMatchObject({ id: "q1", magnitude: 3.1, slug: "lisboa" });
    expect(Number.isFinite(fires[0]!.x) && Number.isFinite(fires[0]!.y)).toBe(true);
  });
});

describe("districtRisk", () => {
  it("a classe mais alta de cada distrito", () => {
    expect(districtRisk(state)).toEqual({ lisboa: 4, porto: 2 });
  });
});
