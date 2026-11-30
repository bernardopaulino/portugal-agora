/**
 * GeoJSON das fontes do mapa MapLibre. As propriedades são livres: são as
 * expressões das camadas (lib/map/overlay-layers.ts) que as leem.
 */
export type MapFeature = GeoJSON.Feature<GeoJSON.Geometry, Record<string, unknown>>;
export type MapCollection = GeoJSON.FeatureCollection<GeoJSON.Geometry, Record<string, unknown>>;

/** [[oeste, sul], [este, norte]], como o fitBounds do MapLibre aceita. */
export type Bounds = [[number, number], [number, number]];

export function collection(features: MapFeature[]): MapCollection {
  return { type: "FeatureCollection", features };
}

/** Um ponto [lon, lat] com as propriedades dadas. */
export function pointFeature(
  coordinates: [number, number],
  properties: Record<string, unknown>,
): MapFeature {
  return { type: "Feature", geometry: { type: "Point", coordinates }, properties };
}

/** A caixa que contém todas as formas, ou null se não houver coordenadas. */
export function bboxOf(features: MapFeature[]): Bounds | null {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const visit = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === "number") {
      const [x, y] = c as [number, number];
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    } else if (Array.isArray(c)) c.forEach(visit);
  };
  features.forEach((f) => visit((f.geometry as { coordinates: unknown }).coordinates));
  return Number.isFinite(minX)
    ? [
        [minX, minY],
        [maxX, maxY],
      ]
    : null;
}
