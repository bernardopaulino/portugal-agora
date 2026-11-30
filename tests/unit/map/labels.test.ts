import { describe, expect, it } from "vitest";

import { getDictionary } from "@/lib/i18n/dictionaries";
import { observationSummary, seaRange } from "@/lib/map/labels";
import type { StationObservation } from "@/lib/sources/ipma-observations";

const pt = getDictionary("pt");

function observation(over: Partial<StationObservation> = {}): StationObservation {
  return {
    station: "Lisboa",
    coordinates: [-9.15, 38.72],
    time: "2026-11-30T12:00:00",
    distanceKm: 0,
    temperature: 18.44,
    windKmh: 12,
    windDir: "N",
    humidity: 70.4,
    rainMm: 0.4,
    ...over,
  } as StationObservation;
}

describe("altura das ondas", () => {
  it("mínimo e máximo, ou um só valor quando se escrevem igual", () => {
    expect(seaRange(1.5, 2, "pt")).toBe("1,5–2,0 m");
    expect(seaRange(1.5, 1.5, "pt")).toBe("1,5 m");
    expect(seaRange(null, 2, "en")).toBe("2.0 m");
  });

  it("sem valores, null", () => {
    expect(seaRange(null, null, "pt")).toBeNull();
    expect(seaRange(undefined, undefined, "pt")).toBeNull();
  });
});

describe("tempo observado numa frase", () => {
  it("temperatura, vento com direção, humidade e chuva", () => {
    expect(observationSummary(observation(), pt, "pt")).toBe(
      "18,4 °C, 12 km/h de norte, humidade 70 %, 0,4 mm",
    );
  });

  it("vento calmo, sem direção ou sem dados; sem chuva não se diz", () => {
    expect(observationSummary(observation({ windKmh: 0, rainMm: 0 }), pt, "pt")).toBe(
      "18,4 °C, Calmo, humidade 70 %",
    );
    expect(
      observationSummary(observation({ windDir: null, humidity: null, rainMm: null }), pt, "pt"),
    ).toBe("18,4 °C, 12 km/h");
    expect(observationSummary(observation({ windKmh: null }), pt, "pt")).toBe(
      "18,4 °C, humidade 70 %, 0,4 mm",
    );
  });
});
