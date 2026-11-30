import { describe, expect, it } from "vitest";

import { concelhos } from "@/data/concelhos";
import { getDistrict } from "@/data/districts";
import type { Weather } from "@/lib/hooks/weather";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { CountryState } from "@/lib/state/aggregate";
import { concelhoNearby, concelhoTiles } from "@/lib/state/concelho";

const t = getDictionary("pt");
const sintra = concelhos.find((c) => c.name === "Sintra")!;
const lisboa = getDistrict("lisboa")!;
const [lon, lat] = sintra.point;
/** Um ponto a ~`km` para leste do centro do concelho (1° de longitude ≈ 87 km aqui). */
const east = (km: number): [number, number] => [lon + km / 87, lat];

function fire(id: string, coordinates: [number, number], severity = "yellow", dico?: string) {
  return { id, coordinates, severity, dico, active: true, place: { district: "lisboa" } };
}

const state = {
  generatedAt: "2026-10-10T12:00:00.000Z",
  levelKnown: true,
  districts: { lisboa: { slug: "lisboa", level: "yellow", warnings: 1, activeFires: 2 } },
  warnings: {
    data: [
      { severity: "yellow", type: "Vento", place: { district: "lisboa" } },
      { severity: "orange", type: "Agitação Marítima", place: { district: "faro" } },
      { severity: "none", type: "Nevoeiro", place: { district: "lisboa" } },
    ],
  },
  fires: {
    data: [
      fire("no-concelho", east(40), "orange", sintra.dico),
      fire("perto", east(10)),
      fire("longe", east(25)),
      fire("vigilancia", east(2), "none"),
    ],
  },
  earthquakes: {
    data: [
      { id: "q-perto", magnitude: 2.4, coordinates: east(20) },
      { id: "q-longe", magnitude: 3.0, coordinates: east(45) },
    ],
  },
  fireRisk: {
    data: {
      today: { byDico: { [sintra.dico]: 4, "1106": 2, "1105": 3, "1110": 1, "1101": 2 } },
      tomorrow: { byDico: { [sintra.dico]: 5 } },
    },
  },
  airQuality: { data: [] },
  uv: { data: [{ district: "lisboa", date: "2026-10-10", index: 5, label: "Moderado" }] },
} as unknown as CountryState;

const weather = {
  stations: {
    data: [
      { id: "longe", temperature: 30, coordinates: east(30) },
      { id: "perto", temperature: 18.4, coordinates: east(3) },
    ],
  },
  sea: { data: { lisboa: [{ id: "mar", coordinates: east(-12) }] } },
} as unknown as Weather;

describe("concelhoNearby", () => {
  const nearby = concelhoNearby(state, weather, sintra, lisboa, null);

  it("avisos do distrito, sem os 'sem aviso'", () => {
    expect(nearby.warnings.map((w) => w.type)).toEqual(["Vento"]);
  });

  it("incêndios no concelho (pelo código) ou até 15 km; ativos sem os de vigilância", () => {
    expect(nearby.fires.map((f) => f.id).sort()).toEqual(["no-concelho", "perto", "vigilancia"]);
    expect(nearby.activeFires.map((f) => f.id).sort()).toEqual(["no-concelho", "perto"]);
    expect(nearby.showFires).toBe(true);
  });

  it("sismos até 30 km", () => {
    expect(nearby.quakes.map((q) => q.id)).toEqual(["q-perto"]);
    expect(nearby.showQuakes).toBe(true);
  });

  it("o risco do concelho primeiro, depois os vizinhos mais próximos (no máximo 4)", () => {
    expect(nearby.riskRows[0]).toMatchObject({ dico: sintra.dico, today: 4, tomorrow: 5 });
    expect(nearby.riskRows.length).toBeLessThanOrEqual(5);
  });

  it("a estação e o ponto do mar mais próximos", () => {
    expect(nearby.station?.observation.temperature).toBe(18.4);
    expect(nearby.station!.km).toBeLessThan(5);
    expect(nearby.seaSpot).toMatchObject({ id: "mar" });
  });

  it("sem previsão do concelho, o UV é o da capital de distrito", () => {
    expect(nearby.uv).toEqual(state.uv.data);
  });
});

describe("concelhoTiles", () => {
  const nearby = concelhoNearby(state, weather, sintra, lisboa, null);
  const tiles = Object.fromEntries(
    concelhoTiles(state, nearby, sintra, lisboa, null, t).map((tile) => [tile.id, tile]),
  );

  it("um mosaico por tema", () => {
    expect(Object.keys(tiles)).toEqual(["avisos", "risco", "tempo", "ar", "incendios", "sismos"]);
  });

  it("avisos: o nível do distrito e os tipos", () => {
    expect(tiles.avisos).toMatchObject({ level: "yellow", detail: "vento", href: "#avisos" });
  });

  it("risco: o nível de hoje e o de amanhã", () => {
    expect(tiles.risco).toMatchObject({ level: "orange", levelLabel: "Muito elevado" });
    expect(tiles.risco!.detail).toMatch(/[Mm]áximo/);
  });

  it("tempo: a temperatura da estação mais próxima", () => {
    expect(tiles.tempo!.value).toBe("18 °C");
  });

  it("incêndios: o mais grave e quantos; só é ligação quando há secção", () => {
    expect(tiles.incendios).toMatchObject({ level: "orange", levelLabel: "2", href: "#incendios" });
  });

  it("sem dados dos sismos, um traço e a explicação", () => {
    const down = { ...state, earthquakes: { data: null } } as unknown as CountryState;
    const n = concelhoNearby(down, weather, sintra, lisboa, null);
    const quakes = concelhoTiles(down, n, sintra, lisboa, null, t).find((x) => x.id === "sismos");
    expect(quakes).toMatchObject({ value: "—", detail: t.concelho.summaryUnavailable });
    expect(quakes!.href).toBeUndefined();
  });
});
