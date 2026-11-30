import { describe, expect, it } from "vitest";

import { boundsCenter, depthSceneBounds, localProjection } from "@/lib/geo/projection";
import { DEPTH_EXAGGERATION } from "@/lib/geo/scales";
import {
  blockBottom,
  blockExtent,
  blockLines,
  blockRadius,
  clipSegment,
  concelhoOutlines,
  deepestKm,
  districtOutlines,
  dropLines,
  homeTarget,
  quakeMarks,
  quakesInBlock,
  sinkProgress,
  SINK_DELAY_MS,
  SINK_MS,
  toScene,
  type ConcelhoCollection,
  type DistrictCollection,
} from "@/lib/map/quake-depth-scene";
import type { EarthquakeEvent } from "@/lib/sources/types";

const bounds = depthSceneBounds.continente;
const projection = localProjection(boundsCenter(bounds), DEPTH_EXAGGERATION);
const colors = { none: "#0f0", yellow: "#ff0", orange: "#f80", red: "#f00", info: "#888" };

function quake(over: Partial<EarthquakeEvent> = {}): EarthquakeEvent {
  return {
    kind: "earthquake",
    id: "q1",
    title: "Sismo",
    severity: "yellow",
    magnitude: 3,
    depthKm: 20,
    felt: false,
    occurredAt: "2026-11-30T12:00:00Z",
    coordinates: [-9, 38.5],
    place: { district: "lisboa", region: "continente", label: "Lisboa" },
    ...over,
  } as EarthquakeEvent;
}

const square = (lon: number, lat: number, d: number): GeoJSON.Polygon => ({
  type: "Polygon",
  coordinates: [
    [
      [lon, lat],
      [lon + d, lat],
      [lon + d, lat + d],
      [lon, lat + d],
      [lon, lat],
    ],
  ],
});

describe("toScene", () => {
  it("leste é +x, norte é -z e a profundidade desce em y, exagerada", () => {
    const center = boundsCenter(bounds);
    expect(toScene(projection, center)).toEqual([0, 0, -0]);
    const [x, y, z] = toScene(projection, [center[0] + 1, center[1] + 1], 10);
    expect(x).toBeGreaterThan(0);
    expect(z).toBeLessThan(0);
    expect(y).toBe(-10 * DEPTH_EXAGGERATION);
  });
});

describe("o bloco", () => {
  const { halfW, halfD, kmPerPx } = blockExtent(projection, bounds);

  it("tem o tamanho dos limites e 800 px do mapa 2D no lado maior", () => {
    expect(halfW).toBeGreaterThan(200);
    expect(halfD).toBeGreaterThan(300);
    expect(kmPerPx).toBe((Math.max(halfW, halfD) * 2) / 800);
  });

  it("o fundo é a última linha da grelha e o raio contém tudo", () => {
    expect(blockBottom([0, 10, 20])).toBe(20 * DEPTH_EXAGGERATION);
    expect(blockRadius(3, 4, 0)).toBe(5);
    expect(homeTarget(100)).toEqual([0, -35, 0]);
  });

  it("uma linha por lado e por profundidade, e as quatro arestas verticais", () => {
    const grid = [0, 10];
    const lines = blockLines(halfW, halfD, grid, blockBottom(grid));
    // (2 profundidades × 4 lados + 4 arestas) × 6 números.
    expect(lines).toHaveLength((2 * 4 + 4) * 6);
    expect(lines.slice(-6)).toEqual([-halfW, 0, halfD, -halfW, -30, halfD]);
  });
});

describe("clipSegment", () => {
  it("deixa intacto o que está dentro", () => {
    expect(clipSegment(-1, -1, 1, 1, 5, 5)).toEqual([-1, -1, 1, 1]);
  });

  it("corta o que atravessa a borda", () => {
    expect(clipSegment(0, 0, 10, 0, 5, 5)).toEqual([0, 0, 5, 0]);
    expect(clipSegment(-10, 0, 10, 0, 5, 5)).toEqual([-5, 0, 5, 0]);
  });

  it("deita fora o que está todo fora", () => {
    expect(clipSegment(6, 0, 10, 0, 5, 5)).toBeNull();
    expect(clipSegment(0, 6, 0, 10, 5, 5)).toBeNull();
  });
});

describe("contornos", () => {
  const { halfW, halfD } = blockExtent(projection, bounds);
  const districts: DistrictCollection = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: { slug: "lisboa", region: "continente" },
        geometry: square(-9.3, 38.6, 0.2),
      },
      {
        type: "Feature",
        properties: { slug: "setubal", region: "continente" },
        geometry: square(-9, 38.2, 0.2),
      },
      {
        type: "Feature",
        properties: { slug: "acores", region: "acores" },
        geometry: square(-28, 38, 0.2),
      },
    ],
  };

  it("separa o distrito da página dos outros e ignora as outras regiões", () => {
    const [all, focused] = districtOutlines(
      districts,
      "continente",
      "lisboa",
      projection,
      halfW,
      halfD,
    );
    // Quatro lados por quadrado, seis números por lado, todos à superfície.
    expect(focused).toHaveLength(24);
    expect(all).toHaveLength(24);
    for (let i = 1; i < focused.length; i += 3) expect(focused[i]).toBe(0);
  });

  it("sem contornos ainda, nada", () => {
    expect(districtOutlines(null, "continente", undefined, projection, halfW, halfD)).toEqual([
      [],
      [],
    ]);
    expect(concelhoOutlines(null, "lisboa", projection, halfW, halfD)).toEqual([]);
  });

  it("os concelhos só do distrito da página", () => {
    const concelhos: ConcelhoCollection = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: { dico: "1106", name: "Lisboa", district: "lisboa" },
          geometry: square(-9.2, 38.7, 0.05),
        },
        {
          type: "Feature",
          properties: { dico: "1503", name: "Barreiro", district: "setubal" },
          geometry: square(-9, 38.6, 0.05),
        },
      ],
    };
    expect(concelhoOutlines(concelhos, "lisboa", projection, halfW, halfD)).toHaveLength(24);
  });

  it("os vizinhos que saem do bloco são cortados à borda", () => {
    const big: DistrictCollection = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: { slug: "x", region: "continente" },
          geometry: square(-20, 30, 30),
        },
      ],
    };
    const [all] = districtOutlines(big, "continente", undefined, projection, halfW, halfD);
    for (let i = 0; i < all.length; i += 3) {
      expect(Math.abs(all[i]!)).toBeLessThanOrEqual(halfW + 1e-9);
      expect(Math.abs(all[i + 2]!)).toBeLessThanOrEqual(halfD + 1e-9);
    }
  });
});

describe("sismos", () => {
  it("só os da região, com coordenadas e dentro do bloco", () => {
    const quakes = [
      quake({ id: "dentro" }),
      quake({ id: "sem-coordenadas", coordinates: undefined }),
      quake({ id: "fora", coordinates: [-20, 38] }),
      quake({ id: "outra-regiao", place: { district: "acores", region: "acores", label: "" } }),
    ];
    expect(quakesInBlock(quakes, "continente", bounds).map((q) => q.id)).toEqual(["dentro"]);
  });

  it("o mais fundo ignora os sem profundidade", () => {
    expect(
      deepestKm([quake({ depthKm: 5 }), quake({ depthKm: null }), quake({ depthKm: 30 })]),
    ).toBe(30);
    expect(deepestKm([quake({ depthKm: null })])).toBeNull();
  });

  it("cor do nível, tamanho da escala 2D e opacidade a baixar com a idade", () => {
    const now = Date.parse("2026-11-30T12:00:00Z");
    const kmPerPx = 2;
    const [fresh, week, small] = quakeMarks(
      [
        quake({ id: "a", magnitude: 3, felt: true }),
        quake({ id: "b", occurredAt: "2026-11-20T12:00:00Z" }),
        quake({ id: "c", severity: "none", depthKm: null }),
      ],
      { projection, kmPerPx, now, colors },
    );
    expect(fresh).toMatchObject({
      id: "a",
      color: "#ff0",
      opacity: 0.95,
      felt: true,
      noDepth: false,
    });
    expect(fresh!.radius).toBe((4 + 3 * 3) * kmPerPx);
    expect(fresh!.position[1]).toBe(-20 * DEPTH_EXAGGERATION);
    expect(fresh!.surface[1]).toBe(0);
    expect(week!.opacity).toBeCloseTo(0.45, 10);
    expect(small).toMatchObject({ color: "#888", noDepth: true });
    expect(small!.position).toEqual(small!.surface);
  });

  it("fios só para os sismos com profundidade", () => {
    const marks = quakeMarks([quake({ id: "a" }), quake({ id: "b", depthKm: null })], {
      projection,
      kmPerPx: 1,
      now: 0,
      colors,
    });
    expect(dropLines(marks)).toEqual([...marks[0]!.surface, ...marks[0]!.position]);
  });

  it("afundam depois de a câmara começar a descer", () => {
    expect(sinkProgress(0)).toBe(0);
    expect(sinkProgress(SINK_DELAY_MS)).toBe(0);
    expect(sinkProgress(SINK_DELAY_MS + SINK_MS / 2)).toBe(0.5);
    expect(sinkProgress(SINK_DELAY_MS + SINK_MS * 2)).toBe(1);
  });
});
