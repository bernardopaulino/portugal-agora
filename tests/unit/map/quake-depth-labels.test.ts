import * as THREE from "three";
import { describe, expect, it } from "vitest";

import { nearestCorner, placeDepthLabels } from "@/lib/map/quake-depth-labels";

const screen = { width: 800, height: 600 };
const label = (y: number, over = {}) => ({ x: 0, y, z: 0.5, width: 60, height: 20, ...over });

describe("nearestCorner", () => {
  it("escolhe a aresta vertical mais perto da câmara", () => {
    expect(nearestCorner([500, 300, 500], 100, 50)).toEqual([100, 50]);
    expect(nearestCorner([-500, 300, -500], 100, 50)).toEqual([-100, -50]);
    expect(nearestCorner([500, 300, -500], 100, 50)).toEqual([100, -50]);
  });

  it("dá o mesmo que a distância do three", () => {
    const camera = new THREE.Vector3(-120, 80, 40);
    const corners: [number, number][] = [
      [-100, -50],
      [100, -50],
      [-100, 50],
      [100, 50],
    ];
    const best = corners.reduce((a, b) =>
      camera.distanceToSquared(new THREE.Vector3(b[0], 0, b[1])) <
      camera.distanceToSquared(new THREE.Vector3(a[0], 0, a[1]))
        ? b
        : a,
    );
    expect(nearestCorner(camera.toArray(), 100, 50)).toEqual(best);
  });
});

describe("placeDepthLabels", () => {
  it("encosta a etiqueta à esquerda da aresta e centra-a na linha", () => {
    const [place] = placeDepthLabels([label(0)], screen);
    // Centro do ecrã: (400, 300); 60 px de largura e 6 px de folga.
    expect(place).toEqual({ visible: true, translate: [334, 290] });
  });

  it("nunca sai pela esquerda nem pela direita", () => {
    const [left, right] = placeDepthLabels([label(0, { x: -1 }), label(-0.5, { x: 1 })], screen);
    expect(left!.translate![0]).toBe(4);
    expect(right!.translate![0]).toBe(800 - 60 - 6);
  });

  it("esconde as que ficariam por cima da anterior (a primeira fica sempre)", () => {
    const places = placeDepthLabels([label(0), label(-0.02), label(-0.5)], screen);
    expect(places.map((p) => p!.visible)).toEqual([true, false, true]);
    // A escondida continua no sítio, pronta para quando houver espaço.
    expect(places[1]!.translate).not.toBeNull();
  });

  it("fora do ecrã na vertical, escondida", () => {
    const [above] = placeDepthLabels([label(1.5)], screen);
    expect(above!.visible).toBe(false);
  });

  it("atrás da câmara (ou para lá do plano de fundo), escondida e sem mexer", () => {
    expect(placeDepthLabels([label(0, { z: 1.2 })], screen)).toEqual([
      { visible: false, translate: null },
    ]);
  });

  it("uma etiqueta que ainda não existe não conta para as seguintes", () => {
    const places = placeDepthLabels([null, label(0), label(-0.02)], screen);
    expect(places[0]).toBeNull();
    expect(places.slice(1).map((p) => p!.visible)).toEqual([true, false]);
  });
});
