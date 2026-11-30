import { describe, expect, it } from "vitest";

import { frameFromRect, sectionWeights, type SectionBox } from "@/lib/scene/sections";

const VH = 1000;
const box = (key: SectionBox["key"], top: number, height: number, extra = {}): SectionBox => ({
  key,
  top,
  bottom: top + height,
  height,
  ...extra,
});

describe("espaço para o mapa", () => {
  it("centro e altura em fração do ecrã; sem altura, nenhum", () => {
    expect(frameFromRect(100, 400, VH)).toEqual({ c: 0.3, b: 0.4 });
    expect(frameFromRect(100, 0, VH)).toBeUndefined();
  });
});

describe("pesos das secções", () => {
  it("uma secção que enche o ecrã pesa tudo", () => {
    expect(sectionWeights([box("avisos", -500, 3000)], VH).weights).toEqual({ avisos: 1 });
  });

  it("duas secções a meio caminho pesam o mesmo, e os pesos somam 1", () => {
    const { weights } = sectionWeights([box("hero", -1000, 1500), box("avisos", 500, 1500)], VH);
    expect(weights.hero).toBeCloseTo(0.5);
    expect(weights.avisos).toBeCloseTo(0.5);
  });

  it("a mais perto do centro pesa mais", () => {
    const { weights } = sectionWeights([box("hero", -1100, 1500), box("avisos", 400, 1500)], VH);
    expect(weights.avisos!).toBeGreaterThan(weights.hero!);
    expect(weights.avisos! + weights.hero!).toBeCloseTo(1);
  });

  it("secções longe do ecrã ou escondidas não contam; sem nenhuma, a vista geral", () => {
    expect(sectionWeights([box("sismos", 5000, 800)], VH).weights).toEqual({ hero: 1 });
    expect(sectionWeights([box("sismos", 0, 0)], VH).weights).toEqual({ hero: 1 });
    expect(sectionWeights([], VH).weights).toEqual({ hero: 1 });
  });

  it("guarda o espaço de cada secção, mesmo das que não pesam", () => {
    const frame = { c: 0.2, b: 0.3 };
    const { frames } = sectionWeights([box("sismos", 5000, 800, { frame })], VH);
    expect(frames).toEqual({ sismos: frame });
  });
});
