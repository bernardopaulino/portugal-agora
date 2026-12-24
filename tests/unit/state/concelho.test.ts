import { describe, expect, it } from "vitest";

import { concelhoTowns } from "@/data/concelho-towns";
import { concelhos } from "@/data/concelhos";
import { getDistrict } from "@/data/districts";
import type { Weather } from "@/lib/hooks/weather";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { StationObservation } from "@/lib/sources/ipma-observations";
import type { CountryState } from "@/lib/state/aggregate";
import { concelhoNearby, concelhoTiles, nearestStation } from "@/lib/state/concelho";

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
      {
        severity: "yellow",
        type: "Vento",
        area: "LSB",
        place: { district: "lisboa", region: "continente" },
        startsAt: "2026-10-11T06:00:00.000Z",
        endsAt: "2026-10-11T18:00:00.000Z",
      },
      { severity: "orange", type: "Agitação Marítima", area: "FAR", place: { district: "faro" } },
      { severity: "none", type: "Nevoeiro", area: "LSB", place: { district: "lisboa" } },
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
      { id: "longe", temperature: 30, coordinates: east(30), altitude: 200 },
      { id: "perto", temperature: 18.4, coordinates: east(3), altitude: 200 },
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
    expect(nearby.station!.km).toBeLessThan(10);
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

  it("avisos: o nível, os tipos e se já estão em vigor", () => {
    expect(tiles.avisos).toMatchObject({
      level: "yellow",
      detail: "vento. Previsto a partir de amanhã às 07:00.",
      href: "#avisos",
    });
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

describe("avisos nas ilhas: só os do grupo (ou da zona) do concelho", () => {
  const acores = getDistrict("acores")!;
  const warning = (area: string, severity: string) => ({
    severity,
    type: "Precipitação",
    area,
    place: { district: "acores", region: "acores" },
    startsAt: "2026-10-10T09:00:00.000Z",
    endsAt: "2026-10-10T21:00:00.000Z",
  });
  const islands = {
    ...state,
    districts: { acores: { slug: "acores", level: "orange", warnings: 2, activeFires: 0 } },
    warnings: { data: [warning("AOR", "orange"), warning("ACE", "yellow")] },
  } as unknown as CountryState;
  const tileFor = (dico: string, s = islands) => {
    const concelho = concelhos.find((c) => c.dico === dico)!;
    const nearby = concelhoNearby(s, null, concelho, acores, null);
    return concelhoTiles(s, nearby, concelho, acores, null, t).find((x) => x.id === "avisos")!;
  };

  it("um aviso para os outros grupos não aparece no Corvo", () => {
    expect(tileFor("4901")).toMatchObject({
      level: "none",
      detail: "no Grupo Ocidental dos Açores",
    });
  });

  it("cada concelho tem o nível do seu grupo, não o mais alto da região", () => {
    expect(tileFor("4701").level).toBe("yellow");
    expect(tileFor("4203").level).toBe("orange");
  });

  it("sem os avisos do IPMA, 'unknown' e nunca 'sem avisos'", () => {
    const down = { ...islands, levelKnown: false, warnings: { data: null } } as CountryState;
    expect(tileFor("4901", down)).toMatchObject({ level: "unknown", detail: undefined });
  });
});

describe("nearestStation", () => {
  const horta = concelhos.find((c) => c.dico === "4701")!;
  const [, lon, lat, altitude] = concelhoTowns.find(([dico]) => dico === "4701")!;
  /** Uma estação a ~`km` para leste da sede (1° de longitude ≈ 87 km a esta latitude). */
  const at = (station: string, km: number, alt: number | null) =>
    ({ station, coordinates: [lon + km / 87, lat], altitude: alt }) as StationObservation;

  it("prefere uma estação à altitude da sede a outra mais perto, na serra", () => {
    const best = nearestStation([at("serra", 4, 880), at("aeroporto", 9, altitude)], horta)!;
    expect(best.observation.station).toBe("aeroporto");
    expect(best.climb).toBe(0);
    expect(best.km).toBeCloseTo(9, 0);
  });

  it("à mesma altitude, a mais próxima; sem altitude conhecida, conta só a distância", () => {
    expect(nearestStation([at("longe", 9, altitude), at("perto", 2, null)], horta)).toMatchObject({
      observation: { station: "perto" },
      climb: null,
    });
  });

  it("sem estações, null", () => {
    expect(nearestStation([], horta)).toBeNull();
  });
});

describe("sedes dos concelhos", () => {
  it("são 308, e perto do concelho a que pertencem", () => {
    expect(new Set(concelhoTowns.map(([dico]) => dico)).size).toBe(308);
    for (const [dico, x, y] of concelhoTowns) {
      const concelho = concelhos.find((c) => c.dico === dico)!;
      expect(Math.hypot(x - concelho.point[0], y - concelho.point[1]), concelho.name).toBeLessThan(
        0.5,
      );
    }
  });
});
