import { describe, expect, it } from "vitest";

import {
  approach,
  beamOpacity,
  easeFactor,
  fireVisibility,
  growth,
  islandsVisibility,
  layerWeights,
  quakeVisibility,
} from "@/lib/scene/layers";

describe("camadas por secção", () => {
  it("o risco vem da sua secção e, em parte, da do ar; os avisos da sua", () => {
    expect(layerWeights({ risco: 0.5, ar: 0.5 }, false)).toEqual({ risk: 0.8, warn: 0 });
    expect(layerWeights({ avisos: 0.7 }, false)).toEqual({ risk: 0, warn: 0.7 });
  });

  it("numa página de distrito, nem risco nem avisos", () => {
    expect(layerWeights({ risco: 1, avisos: 1 }, true)).toEqual({ risk: 0, warn: 0 });
  });

  it("incêndios e sismos sempre à vista, mais vivos na sua secção", () => {
    expect(fireVisibility({}, false)).toBeCloseTo(0.35);
    expect(fireVisibility({ incendios: 1 }, false)).toBe(1);
    expect(quakeVisibility({}, false)).toBeCloseTo(0.3);
    expect(quakeVisibility({ sismos: 1 }, false)).toBe(1);
    expect(fireVisibility({}, true)).toBe(1);
    expect(quakeVisibility({}, true)).toBe(1);
  });

  it("os nomes das ilhas só na secção dos sismos ou na página de uma ilha", () => {
    expect(islandsVisibility({ hero: 1 })).toBe(0);
    expect(islandsVisibility({ sismos: 0.5 })).toBeCloseTo(0.8);
    expect(islandsVisibility({ sismos: 1 })).toBe(1);
    expect(islandsVisibility({}, "acores")).toBe(1);
    expect(islandsVisibility({ sismos: 1 }, "lisboa")).toBe(0);
  });

  it("o brilho no chão é mais ténue do que a coluna", () => {
    expect(beamOpacity(false, 1, 1)).toBe(0.9);
    expect(beamOpacity(true, 1, 1)).toBe(0.35);
    expect(beamOpacity(false, 0.5, 0.5)).toBeCloseTo(0.225);
  });
});

describe("ritmo das animações", () => {
  it("a fração do caminho cresce com o tempo; com reduzir movimento, tudo de uma vez", () => {
    expect(easeFactor(0, 6, false)).toBe(0);
    expect(easeFactor(0.1, 6, false)).toBeCloseTo(1 - Math.exp(-0.6));
    expect(easeFactor(0.1, 6, true)).toBe(1);
    expect(approach(10, 20, 0.25)).toBe(12.5);
  });

  it("a entrada: nada até 0,3 s, completa aos 1,9 s, a abrandar no fim", () => {
    expect(growth(0, false)).toEqual({ grow: 0, growK: 0 });
    expect(growth(1100, false).grow).toBeCloseTo(0.5);
    expect(growth(1100, false).growK).toBeCloseTo(0.875);
    expect(growth(5000, false)).toEqual({ grow: 1, growK: 1 });
    expect(growth(0, true)).toEqual({ grow: 1, growK: 1 });
  });
});
