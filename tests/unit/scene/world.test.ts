import { describe, expect, it } from "vitest";

import { labelOpacity, labelTransform, toScreen } from "@/lib/scene/labels";
import { SCENE_THEMES } from "@/lib/scene/theme";
import {
  beamHeight,
  boxRing,
  closedRingPositions,
  gridPositions,
  regionLabelPoint,
  ringScale,
  toWorld,
} from "@/lib/scene/world";

describe("mundo da cena", () => {
  it("o viewBox do boletim centrado e com y para norte", () => {
    expect(toWorld(420, 500)).toEqual([0, 0]);
    expect(toWorld(0, 0)).toEqual([-420, 500]);
    expect(toWorld(840, 1000)).toEqual([420, -500]);
  });

  it("um anel fechado volta ao primeiro ponto", () => {
    expect(
      closedRingPositions([
        { x: 1, y: 2 },
        { x: 3, y: 4 },
      ]),
    ).toEqual([1, 2, 0, 3, 4, 0, 1, 2, 0]);
  });

  it("os cantos de uma caixa, pela ordem do contorno", () => {
    expect(boxRing([10, 20, 5, 6])).toEqual([
      { x: 10, y: 20 },
      { x: 15, y: 20 },
      { x: 15, y: 26 },
      { x: 10, y: 26 },
    ]);
  });

  it("a grelha do chão: dois segmentos por linha, abaixo do mapa", () => {
    const p = gridPositions(60, 60);
    // Três linhas (-60, 0, 60), cada uma com 2 segmentos de 2 pontos (x, y, z).
    expect(p).toHaveLength(3 * 12);
    expect(p.filter((_, i) => i % 3 === 2).every((z) => z === -1)).toBe(true);
    expect(gridPositions()).toHaveLength(101 * 12);
  });

  it("colunas e anéis crescem com os operacionais e a magnitude", () => {
    expect(beamHeight(0)).toBe(34);
    expect(beamHeight(16)).toBe(62);
    expect(ringScale(1)).toBe(10);
    expect(ringScale(4)).toBe(24);
  });

  it("o nome de uma região fica no canto de cima da caixa", () => {
    expect(regionLabelPoint([0, 300, 320, 320])).toEqual([4, 286]);
  });
});

describe("etiquetas", () => {
  it("de coordenadas normalizadas para px", () => {
    expect(toScreen(0, 0, 800, 600)).toEqual([400, 300]);
    expect(toScreen(-1, 1, 800, 600)).toEqual([0, 0]);
    expect(toScreen(1, -1, 800, 600)).toEqual([800, 600]);
  });

  it("escondidas atrás da câmara; a do distrito sempre à vista; as ilhas só no espaço", () => {
    const base = { inFront: true, pointed: false, inBand: true, islands: 0.4 };
    expect(labelOpacity({ ...base, inFront: false, pointed: true })).toBe("0");
    expect(labelOpacity({ ...base, pointed: true, inBand: false })).toBe("1");
    expect(labelOpacity(base)).toBe("0.4");
    expect(labelOpacity({ ...base, inBand: false })).toBe("0");
  });

  it("a posição arredondada à décima de px", () => {
    expect(labelTransform(10.04, 20.06)).toBe("translate(10.0px, 20.1px)");
  });
});

describe("temas da cena", () => {
  it("os dois temas têm as mesmas chaves", () => {
    expect(Object.keys(SCENE_THEMES.light).sort()).toEqual(Object.keys(SCENE_THEMES.dark).sort());
  });

  it("no escuro, o relevo brilha mais com a própria cor", () => {
    expect(SCENE_THEMES.dark.emissive).toBeGreaterThan(SCENE_THEMES.light.emissive);
  });
});
