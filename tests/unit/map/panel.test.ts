import { describe, expect, it } from "vitest";

import { depthCoverage, mode3dFor, zonesFor } from "@/lib/map/panel";
import type { EarthquakeEvent } from "@/lib/sources/types";

describe("painel do mapa", () => {
  it("a vista 3D de cada camada; o risco só com previsão", () => {
    expect(mode3dFor("quakes", false)).toBe("depth");
    expect(mode3dFor("fires", false)).toBe("relief");
    expect(mode3dFor("risk", true)).toBe("height");
    expect(mode3dFor("risk", false)).toBeNull();
    expect(mode3dFor("warnings", true)).toBeNull();
    expect(mode3dFor("air", true)).toBeNull();
    expect(mode3dFor("radar", true)).toBeNull();
  });

  it("as zonas com dados de cada camada", () => {
    expect(zonesFor("risk")).toEqual(["continente"]);
    expect(zonesFor("fires")).toEqual(["continente", "madeira"]);
    expect(zonesFor("quakes")).toEqual(["continente", "acores", "madeira"]);
    expect(zonesFor("radar")).toEqual(["continente", "acores", "madeira"]);
  });

  it("sismos fora do bloco e sem profundidade", () => {
    const quake = (id: string, coordinates: [number, number] | undefined, depthKm: number | null) =>
      ({ id, coordinates, depthKm, place: { region: "continente" } }) as EarthquakeEvent;
    const quakes = [
      quake("a", [-8.5, 39.5], 10),
      quake("b", [-8.5, 39.6], null),
      quake("c", [-30, 39.5], 5),
      quake("d", undefined, 5),
      { ...quake("e", [-28, 38.5], 5), place: { region: "acores" } } as EarthquakeEvent,
    ];
    expect(depthCoverage(quakes, "continente")).toEqual({ outside: 2, missingDepth: true });
    expect(depthCoverage(quakes.slice(0, 1), "continente")).toEqual({
      outside: 0,
      missingDepth: false,
    });
  });
});
