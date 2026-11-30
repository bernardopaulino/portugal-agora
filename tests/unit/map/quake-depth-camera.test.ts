import * as THREE from "three";
import { describe, expect, it } from "vitest";

import {
  cameraActions,
  cameraClip,
  cameraPosition,
  degToRad,
  dragOrbit,
  easeInOut,
  easeOut,
  entryView,
  fitDistance,
  focusView,
  homeView,
  keyAction,
  lerpView,
  orbitView,
  pinchTilt,
  POLAR_MAX,
  POLAR_MIN,
  wheelZoom,
  ZOOM_STEP,
  zoomView,
  type View,
} from "@/lib/map/quake-depth-camera";

const view = (over: Partial<View> = {}): View => ({
  target: [0, -30, 0],
  distance: 500,
  azimuth: degToRad(-20),
  polar: degToRad(55),
  ...over,
});

const noMods = { altKey: false, ctrlKey: false, metaKey: false };

describe("ângulos e curvas", () => {
  it("degToRad dá exatamente os mesmos ângulos que o three", () => {
    for (const d of [-20, 8, 15, 35, 50, 55, 80])
      expect(degToRad(d)).toBe(THREE.MathUtils.degToRad(d));
  });

  it("as curvas começam em 0 e acabam em 1", () => {
    for (const ease of [easeOut, easeInOut]) {
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
    }
    expect(easeInOut(0.5)).toBeCloseTo(0.5, 10);
    expect(easeOut(0.5)).toBeGreaterThan(0.5);
  });
});

describe("fitDistance", () => {
  it("num ecrã largo o limite é o campo vertical", () => {
    const vfov = degToRad(35);
    expect(fitDistance(100, 1600, 800)).toBeCloseTo((100 / Math.sin(vfov / 2)) * 1.02, 10);
  });

  it("num ecrã alto (telemóvel) afasta-se mais, pelo campo horizontal", () => {
    expect(fitDistance(100, 400, 800)).toBeGreaterThan(fitDistance(100, 1600, 800));
  });

  it("não divide por zero com o mapa ainda sem altura", () => {
    expect(Number.isFinite(fitDistance(100, 800, 0))).toBe(true);
  });
});

describe("vistas", () => {
  it("a vista inicial copia o alvo (nunca o partilha)", () => {
    const home: [number, number, number] = [0, -10, 0];
    const v = homeView(home, 100, 800, 600);
    expect(v.target).toEqual(home);
    expect(v.target).not.toBe(home);
    expect(v.distance).toBe(fitDistance(100, 800, 600));
  });

  it("a entrada parte de cima, mais longe e rodada 50°", () => {
    const h = view();
    const e = entryView(h);
    expect(e.polar).toBe(POLAR_MIN);
    expect(e.distance).toBe(h.distance * 1.7);
    expect(e.azimuth).toBe(h.azimuth + degToRad(50));
    expect(e.target).toBe(h.target);
  });

  it("um sismo escolhido fica a 0,9 raios", () => {
    expect(focusView([1, 2, 3], 200)).toEqual({ target: [1, 2, 3], distance: 180 });
  });

  it("lerpView vai de uma vista à outra, com as contas do three", () => {
    const a = view();
    const b = view({ target: [10, -5, 20], distance: 300, azimuth: 1, polar: 0.5 });
    expect(lerpView(a, b, 0)).toEqual(a);
    expect(lerpView(a, b, 1)).toEqual(b);
    const k = 0.37;
    const mid = lerpView(a, b, k);
    const t = new THREE.Vector3(...a.target).lerp(new THREE.Vector3(...b.target), k);
    expect(mid.target).toEqual(t.toArray());
    expect(mid.distance).toBe(THREE.MathUtils.lerp(a.distance, b.distance, k));
    expect(mid.polar).toBe(THREE.MathUtils.lerp(a.polar, b.polar, k));
  });

  it("orbitar não passa por baixo nem por cima dos limites", () => {
    expect(orbitView(view(), 0, 10).polar).toBe(POLAR_MAX);
    expect(orbitView(view(), 0, -10).polar).toBe(POLAR_MIN);
    expect(orbitView(view(), 0.2, 0).azimuth).toBe(view().azimuth + 0.2);
  });

  it("o zoom fica entre 0,15 e 4 raios", () => {
    expect(zoomView(view(), 100, 200).distance).toBe(800);
    expect(zoomView(view(), 0.001, 200).distance).toBe(30);
    expect(zoomView(view(), 0.5, 200).distance).toBe(250);
  });
});

describe("cameraPosition", () => {
  it("de lado e um pouco de cima, como a órbita do three", () => {
    const v = view();
    const [x, y, z] = cameraPosition(v, 100);
    const s = Math.sin(v.polar);
    expect(x).toBe(v.target[0] + v.distance * s * Math.sin(v.azimuth));
    expect(y).toBe(v.target[1] + v.distance * Math.cos(v.polar));
    expect(z).toBe(v.target[2] + v.distance * s * Math.cos(v.azimuth));
  });

  it("nunca abaixo do nível do mar", () => {
    const [, y] = cameraPosition(view({ target: [0, -1000, 0], distance: 10 }), 100);
    expect(y).toBe(2);
  });

  it("os planos de corte acompanham o tamanho do bloco", () => {
    expect(cameraClip(400)).toEqual({ near: 2, far: 8000 });
  });
});

describe("teclas e gestos", () => {
  it("setas rodam e inclinam, + e - aproximam e afastam", () => {
    expect(keyAction({ key: "ArrowLeft", ...noMods })).toBe(cameraActions.rotateLeft);
    expect(keyAction({ key: "ArrowRight", ...noMods })).toBe(cameraActions.rotateRight);
    expect(keyAction({ key: "ArrowUp", ...noMods })).toBe(cameraActions.tiltMore);
    expect(keyAction({ key: "ArrowDown", ...noMods })).toBe(cameraActions.tiltLess);
    for (const key of ["+", "="]) expect(keyAction({ key, ...noMods })).toBe(cameraActions.zoomIn);
    for (const key of ["-", "_"]) expect(keyAction({ key, ...noMods })).toBe(cameraActions.zoomOut);
    expect(cameraActions.zoomIn).toEqual({ type: "zoom", factor: 1 / ZOOM_STEP });
  });

  it("com Alt, Ctrl ou ⌘ a tecla é do browser", () => {
    for (const mod of ["altKey", "ctrlKey", "metaKey"] as const)
      expect(keyAction({ key: "+", ...noMods, [mod]: true })).toBeNull();
  });

  it("outras teclas (e nomes de propriedades de objetos) não fazem nada", () => {
    for (const key of ["a", "Enter", "Tab", "toString", "constructor"])
      expect(keyAction({ key, ...noMods })).toBeNull();
  });

  it("com o dedo arrastar só roda; com o rato também inclina", () => {
    expect(dragOrbit(10, 20, "mouse")).toEqual([-0.06, -0.1]);
    expect(dragOrbit(10, 20, "touch")).toEqual([-0.06, 0]);
    expect(pinchTilt(10)).toBe(-0.02);
  });

  it("a roda para baixo afasta, para cima aproxima", () => {
    expect(wheelZoom(100)).toBeGreaterThan(1);
    expect(wheelZoom(-100)).toBeLessThan(1);
    expect(wheelZoom(0)).toBe(1);
  });
});
