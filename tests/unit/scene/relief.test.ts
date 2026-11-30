import { describe, expect, it } from "vitest";

import {
  districtHeight,
  districtPaint,
  LAND,
  LEVEL_HEIGHT,
  RISK_UNIT,
  type DistrictLook,
} from "@/lib/scene/relief";

const look = (over: Partial<DistrictLook> = {}): DistrictLook => ({
  level: "orange",
  risk: 0,
  dim: false,
  wRisk: 0,
  wWarn: 0,
  ...over,
});
const palette = { dim: "#dim", risk: { 1: "#r1", 4: "#r4" } };

describe("altura dos distritos", () => {
  it("a do nível de aviso, ou baixa quando esbatido", () => {
    expect(districtHeight(look())).toBe(LEVEL_HEIGHT.orange);
    expect(districtHeight(look({ dim: true }))).toBe(2);
  });

  it("na secção do risco, a da classe de risco (sem risco, rasa)", () => {
    expect(districtHeight(look({ risk: 4, wRisk: 1 }))).toBe(4 * RISK_UNIT);
    expect(districtHeight(look({ risk: 0, wRisk: 1 }))).toBe(3);
  });

  it("a meio caminho, a média", () => {
    expect(districtHeight(look({ risk: 4, wRisk: 0.5 }))).toBe(
      (LEVEL_HEIGHT.orange + 4 * RISK_UNIT) / 2,
    );
  });

  it("os níveis mais graves são mais altos", () => {
    expect(LEVEL_HEIGHT.red).toBeGreaterThan(LEVEL_HEIGHT.orange);
    expect(LEVEL_HEIGHT.orange).toBeGreaterThan(LEVEL_HEIGHT.yellow);
    expect(LEVEL_HEIGHT.yellow).toBeGreaterThan(LEVEL_HEIGHT.none);
  });
});

describe("cor dos distritos", () => {
  it("a cor do nível, sem misturas fora das secções do risco e dos avisos", () => {
    expect(districtPaint(look(), palette)).toEqual({ base: LAND.orange, mixes: [] });
  });

  it("esbatido numa página de outro distrito", () => {
    expect(districtPaint(look({ dim: true }), palette).base).toBe("#dim");
  });

  it("na secção do risco, a caminho da cor da classe; sem risco, apagado", () => {
    expect(districtPaint(look({ risk: 4, wRisk: 0.6 }), palette).mixes).toEqual([["#r4", 0.6]]);
    expect(districtPaint(look({ wRisk: 0.6 }), palette).mixes).toEqual([["#dim", 0.6]]);
  });

  it("na secção dos avisos, os distritos sem aviso apagam-se um pouco", () => {
    expect(districtPaint(look({ level: "none", wWarn: 1 }), palette).mixes).toEqual([
      ["#dim", 0.7],
    ]);
    expect(districtPaint(look({ wWarn: 1 }), palette).mixes).toEqual([]);
  });

  it("as misturas somam-se pela ordem: risco e depois avisos", () => {
    expect(
      districtPaint(look({ level: "none", risk: 1, wRisk: 0.2, wWarn: 0.5 }), palette).mixes,
    ).toEqual([
      ["#r1", 0.2],
      ["#dim", 0.35],
    ]);
  });
});
