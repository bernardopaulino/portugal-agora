import { describe, expect, it } from "vitest";

import {
  approachShot,
  belowHeader,
  besideShot,
  blendShots,
  clamp,
  degToRad,
  focusShot,
  fogScale,
  frameShot,
  introShot,
  lensShift,
  mapBandBottom,
  mix,
  narrowShots,
  orbitPosition,
  smoothPointer,
} from "@/lib/scene/camera";
import { FOV, SHOTS, SUBJECTS, type Shot } from "@/lib/scene/shots";

const shot = (over: Partial<Shot> = {}): Shot => ({
  x: 0,
  y: 0,
  distance: 1000,
  tilt: 40,
  turn: 0,
  fy: 0.5,
  fx: 0.5,
  ...over,
});

describe("vistas por secção", () => {
  it("ecrãs largos: só uma secção dá a sua vista, com o alvo a meio do ecrã", () => {
    expect(blendShots({ incendios: 1 }, true)).toEqual({
      ...SHOTS.incendios,
      fy: 0.5,
      fx: 0.5,
    });
  });

  it("entre duas secções, a média pesada das vistas", () => {
    const s = blendShots({ hero: 0.5, avisos: 0.5 }, true);
    expect(s.x).toBeCloseTo((SHOTS.hero.x + SHOTS.avisos.x) / 2);
    expect(s.distance).toBeCloseTo((SHOTS.hero.distance + SHOTS.avisos.distance) / 2);
    expect(s.fy).toBeCloseTo(0.5);
  });

  it("largo mas ao alto: o mapa vai ao centro e afasta-se", () => {
    const s = blendShots({ hero: 1 }, false);
    expect(s.x).toBe(SHOTS.hero.x + 150);
    expect(s.distance).toBeCloseTo(SHOTS.hero.distance * 1.55);
  });

  it("mix sem partes dá a vista vazia", () => {
    expect(mix([])).toEqual({ x: 0, y: 0, distance: 0, tilt: 0, turn: 0, fy: 0, fx: 0 });
  });

  it("a primeira vista cabe ao lado do painel, com as ilhas, centrada no espaço livre", () => {
    const tan = Math.tan(degToRad(FOV / 2));
    for (const [side, aspect] of [
      [{ left: 0.42, right: 0.98 }, 1.6],
      [{ left: 0.52, right: 0.97 }, 1.33],
      [{ left: 0.52, right: 0.97 }, 0.75],
      [{ left: 0.45, right: 0.99 }, 2.4],
    ] as const) {
      const s = besideShot(side, aspect);
      expect(s.fx).toBeCloseTo((side.left + side.right) / 2);
      // A largura do mundo que se vê no espaço livre chega para o assunto inteiro.
      const seen = 2 * tan * s.distance * aspect * (side.right - side.left);
      expect(seen).toBeGreaterThan(SUBJECTS.hero.w);
      expect(s.distance).toBeGreaterThanOrEqual(SHOTS.hero.distance);
    }
  });

  it("só a primeira vista usa o espaço ao lado do painel", () => {
    const beside = besideShot({ left: 0.42, right: 0.98 }, 1.6);
    expect(blendShots({ hero: 1 }, true, beside)).toEqual(beside);
    expect(blendShots({ avisos: 1 }, true, beside)).toEqual(blendShots({ avisos: 1 }, true));
  });
});

describe("enquadrar num espaço (ecrãs estreitos)", () => {
  const tan = Math.tan(degToRad(FOV / 2));

  it("afasta-se o bastante para caber na largura do ecrã", () => {
    const s = { x: 10, y: 20, w: 800, h: 100, tilt: 0, turn: 5 };
    const out = frameShot(s, { c: 0.4, b: 0.5 }, 0.5);
    expect(out.distance).toBeCloseTo((800 / 2 / (tan * 0.5)) * 1.1);
    expect(out).toMatchObject({ x: 10, y: 20, tilt: 0, turn: 5, fy: 0.4 });
  });

  it("e para caber na altura do espaço (limitada entre 20% e 60% do ecrã)", () => {
    const s = { x: 0, y: 0, w: 10, h: 1000, tilt: 60, turn: 0 };
    const out = frameShot(s, { c: 0.5, b: 0.9 }, 1);
    const byHeight = (1000 * Math.cos(degToRad(60))) / 2 / (tan * 0.6);
    expect(out.distance).toBeCloseTo(byHeight * 1.1);
  });

  it("sem espaço medido, um pouco acima do meio; fora do ecrã, o alvo fica no alto", () => {
    expect(frameShot(SUBJECTS.hero, undefined, 1).fy).toBe(0.45);
    expect(frameShot(SUBJECTS.hero, { c: -0.3, b: 0.4 }, 1).fy).toBe(0.2);
    expect(frameShot(SUBJECTS.hero, { c: 1.4, b: 0.4 }, 1).fy).toBe(0.75);
  });

  it("cada secção enquadra o seu assunto no seu espaço", () => {
    const frames = { sismos: { c: 0.3, b: 0.4 } };
    expect(narrowShots({ sismos: 1 }, frames, 0.6)).toEqual(
      frameShot(SUBJECTS.sismos, frames.sismos, 0.6),
    );
  });
});

describe("página de um distrito", () => {
  it("ecrãs largos: o distrito à direita do centro, de perto", () => {
    expect(focusShot([100, 200], { narrow: false, wide: true, aspect: 1.6 })).toEqual({
      x: -20,
      y: 140,
      distance: 900,
      tilt: 48,
      turn: -12,
      fy: 0.5,
      fx: 0.5,
    });
    expect(focusShot([100, 200], { narrow: false, wide: false, aspect: 0.9 })).toMatchObject({
      x: 100,
      distance: 1300,
    });
  });

  it("ecrãs estreitos: o distrito enquadrado no espaço da página", () => {
    const frame = { c: 0.3, b: 0.4 };
    expect(focusShot([5, 6], { narrow: true, wide: false, frame, aspect: 0.5 })).toEqual(
      frameShot({ x: 5, y: 6, w: 380, h: 420, tilt: 48, turn: -12 }, frame, 0.5),
    );
  });
});

describe("cabeçalho fixo e espaço do mapa", () => {
  it("o país desce e afasta-se pela parte tapada pelo cabeçalho (até 40%)", () => {
    expect(belowHeader(shot(), 100, 1000)).toMatchObject({ fy: 0.55, distance: 1050 });
    expect(belowHeader(shot(), 900, 1000)).toMatchObject({ fy: 0.7, distance: 1200 });
    expect(belowHeader(shot(), 0, 1000)).toMatchObject({ fy: 0.5, distance: 1000 });
  });

  it("nos ecrãs largos não há limite para as etiquetas", () => {
    expect(mapBandBottom({ narrow: false, focused: false, shown: { hero: 1 }, frames: {} })).toBe(
      Infinity,
    );
  });

  it("nos estreitos, o fundo do espaço, pesado pelas secções (sem espaço, o fundo do ecrã)", () => {
    const frames = { hero: { c: 0.3, b: 0.4 } };
    expect(
      mapBandBottom({ narrow: true, focused: false, shown: { hero: 0.5, avisos: 0.5 }, frames }),
    ).toBeCloseTo(0.5 * 0.5 + 0.5 * 1);
    expect(
      mapBandBottom({
        narrow: true,
        focused: true,
        focusFrame: { c: 0.2, b: 0.2 },
        shown: { hero: 1 },
        frames,
      }),
    ).toBeCloseTo(0.3);
  });
});

describe("movimento da câmara", () => {
  it("a entrada parte de cima e de longe; com reduzir movimento, já na vista", () => {
    const goal = shot({ turn: 10 });
    expect(introShot(goal, false)).toEqual({ ...goal, distance: 1900, tilt: 6, turn: -30 });
    const still = introShot(goal, true);
    expect(still).toEqual(goal);
    expect(still).not.toBe(goal);
  });

  it("aproxima-se uma fração do caminho (distância e inclinação mais devagar)", () => {
    const c = shot({ x: 0, distance: 1000 });
    const moving = approachShot(c, shot({ x: 100, distance: 2000 }), 0.5);
    expect(moving).toBe(true);
    expect(c.x).toBe(50);
    expect(c.distance).toBeCloseTo(1000 + 1000 * 0.5 * 0.85);
  });

  it("parada quando já está (quase) na vista", () => {
    const c = shot();
    expect(approachShot(c, shot({ x: 0.01, distance: 1000.4, fy: 0.5004 }), 0.5)).toBe(false);
    expect(approachShot(shot(), shot({ fy: 0.501 }), 0.5)).toBe(true);
  });

  it("o rato suavizado segue o real e para quando chega", () => {
    const p = { x: 1, y: -1, sx: 0, sy: 0 };
    expect(smoothPointer(p, 0.5)).toBe(true);
    expect(p).toMatchObject({ sx: 0.5, sy: -0.5 });
    const done = { x: 0.3, y: 0.3, sx: 0.3, sy: 0.3 };
    expect(smoothPointer(done, 0.5)).toBe(false);
  });

  it("de cima (inclinação 0), a câmara fica por cima do alvo", () => {
    const [x, y, z] = orbitPosition(shot({ x: 10, y: 20, tilt: 0, distance: 500 }), 0, 0);
    expect(x).toBeCloseTo(10);
    expect(y).toBeCloseTo(20);
    expect(z).toBeCloseTo(500);
  });

  it("inclinada sem rotação, a câmara fica a sul do alvo", () => {
    const [x, y, z] = orbitPosition(shot({ tilt: 90, distance: 100 }), 0, 0);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(-100);
    expect(z).toBeCloseTo(0);
  });

  it("deslocamento da imagem, nevoeiro e utilitários", () => {
    expect(lensShift(0.5, 800)).toBe(0);
    expect(lensShift(0.25, 800)).toBe(200);
    expect(fogScale(0, 5000)).toBe(1);
    expect(fogScale(1, 1000)).toBe(1);
    expect(fogScale(1, 3800)).toBe(2);
    expect(fogScale(0.5, 3800)).toBe(1.5);
    expect(clamp(5, 0, 1)).toBe(1);
    expect(degToRad(180)).toBeCloseTo(Math.PI);
  });
});
