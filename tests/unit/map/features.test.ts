import { describe, expect, it } from "vitest";

import { bboxOf, collection, pointFeature, type MapFeature } from "@/lib/map/features";

const polygon = (coordinates: number[][][]): MapFeature => ({
  type: "Feature",
  geometry: { type: "Polygon", coordinates },
  properties: {},
});

describe("GeoJSON do mapa", () => {
  it("um ponto com as propriedades dadas", () => {
    expect(pointFeature([-9.1, 38.7], { eventId: "a" })).toEqual({
      type: "Feature",
      geometry: { type: "Point", coordinates: [-9.1, 38.7] },
      properties: { eventId: "a" },
    });
    expect(collection([])).toEqual({ type: "FeatureCollection", features: [] });
  });

  it("a caixa de várias formas, a qualquer profundidade de coordenadas", () => {
    const a = polygon([
      [
        [-9, 38],
        [-8, 38],
        [-8, 39],
        [-9, 38],
      ],
    ]);
    const b: MapFeature = {
      type: "Feature",
      geometry: {
        type: "MultiPolygon",
        coordinates: [
          [
            [
              [-7, 37],
              [-6.5, 40],
              [-7, 37],
            ],
          ],
        ],
      },
      properties: {},
    };
    expect(bboxOf([a, b])).toEqual([
      [-9, 37],
      [-6.5, 40],
    ]);
  });

  it("sem coordenadas, sem caixa", () => {
    expect(bboxOf([])).toBeNull();
  });
});
