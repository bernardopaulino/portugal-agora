import type { Region } from "@/data/districts";
import { inBounds, type LocalProjection } from "@/lib/geo/projection";
import { DEPTH_EXAGGERATION, quakeRadiusPx } from "@/lib/geo/scales";
import type { Vec3 } from "@/lib/map/quake-depth-camera";
import type { EarthquakeEvent, Severity } from "@/lib/sources/types";

/*
 * O que a vista "Profundidade" desenha, em números: o bloco de crosta da
 * região (ou do distrito), as linhas da grelha de profundidade, os limites
 * dos distritos e concelhos à superfície e cada sismo à sua profundidade.
 * Listas de segmentos [x1,y1,z1,x2,y2,z2,…] prontas para o three.
 */

type Bounds = [[number, number], [number, number]];
type Ring = number[][];

export type ConcelhoCollection = GeoJSON.FeatureCollection<
  GeoJSON.Polygon | GeoJSON.MultiPolygon,
  { dico: string; name: string; district: string }
>;
export type DistrictCollection = GeoJSON.FeatureCollection<
  GeoJSON.Polygon | GeoJSON.MultiPolygon,
  { slug: string; region: string }
>;

const DAY_MS = 86_400_000;
/** Cada sismo afunda da superfície até à sua profundidade (depois de a câmara começar a descer). */
export const SINK_DELAY_MS = 450;
export const SINK_MS = 1200;

/** [lon, lat] e profundidade em km → ponto da cena (o norte fica para -z). */
export function toScene(
  projection: LocalProjection,
  lonLat: [number, number],
  depthKm?: number | null,
): Vec3 {
  const p = projection.project(lonLat, depthKm);
  return [p.east, p.up, -p.north];
}

/** Meia largura e meia profundidade do bloco (km), e quantos km vale um px do mapa 2D. */
export function blockExtent(
  projection: LocalProjection,
  bounds: Bounds,
): { halfW: number; halfD: number; kmPerPx: number } {
  const corner = projection.project(bounds[1]);
  const halfW = corner.east;
  const halfD = corner.north;
  const span = Math.max(halfW, halfD) * 2;
  return { halfW, halfD, kmPerPx: span / 800 };
}

/** Fundo do bloco na cena: a última linha da grelha, já com o exagero. */
export function blockBottom(grid: number[]): number {
  return grid[grid.length - 1]! * DEPTH_EXAGGERATION;
}

/** Raio da esfera que contém o bloco: dá a distância da câmara e os limites do zoom. */
export function blockRadius(halfW: number, halfD: number, bottom: number): number {
  return 0.5 * Math.hypot(halfW * 2, halfD * 2, bottom);
}

/** Alvo da vista inicial: um pouco abaixo do nível do mar, a meio do bloco. */
export function homeTarget(bottom: number): Vec3 {
  return [0, -bottom * 0.35, 0];
}

/** Arestas do bloco e linhas da grelha de profundidade à volta dele. */
export function blockLines(halfW: number, halfD: number, grid: number[], bottom: number): number[] {
  const p: number[] = [];
  const corners = [
    [-halfW, -halfD],
    [halfW, -halfD],
    [halfW, halfD],
    [-halfW, halfD],
  ] as const;
  for (const depth of grid) {
    const y = -depth * DEPTH_EXAGGERATION;
    for (let i = 0; i < 4; i++) {
      const [x1, z1] = corners[i]!;
      const [x2, z2] = corners[(i + 1) % 4]!;
      p.push(x1, y, z1, x2, y, z2);
    }
  }
  for (const [x, z] of corners) p.push(x, 0, z, x, -bottom, z);
  return p;
}

/** Corta o segmento (x1,z1)–(x2,z2) ao retângulo |x| ≤ hw, |z| ≤ hd (Liang–Barsky). */
export function clipSegment(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  hw: number,
  hd: number,
): [number, number, number, number] | null {
  const dx = x2 - x1;
  const dz = z2 - z1;
  let t0 = 0;
  let t1 = 1;
  const edges: [number, number][] = [
    [-dx, x1 + hw],
    [dx, hw - x1],
    [-dz, z1 + hd],
    [dz, hd - z1],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const r = q / p;
    if (p < 0) {
      if (r > t1) return null;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return null;
      if (r < t1) t1 = r;
    }
  }
  return [x1 + t0 * dx, z1 + t0 * dz, x1 + t1 * dx, z1 + t1 * dz];
}

/** Junta a `out` os contornos de um (multi)polígono à superfície, cortados à borda do bloco. */
function pushOutline(
  out: number[],
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon,
  projection: LocalProjection,
  halfW: number,
  halfD: number,
) {
  const polygons: Ring[][] =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  for (const polygon of polygons)
    for (const ring of polygon)
      for (let i = 1; i < ring.length; i++) {
        const a = toScene(projection, ring[i - 1] as [number, number]);
        const b = toScene(projection, ring[i] as [number, number]);
        const seg = clipSegment(a[0], a[2], b[0], b[2], halfW, halfD);
        if (seg) out.push(seg[0], 0, seg[1], seg[2], 0, seg[3]);
      }
}

/**
 * Limites dos distritos da região, à superfície: [os outros, o da página].
 * Os distritos vizinhos são cortados à borda do bloco.
 */
export function districtOutlines(
  districts: DistrictCollection | null,
  region: Region,
  focus: string | undefined,
  projection: LocalProjection,
  halfW: number,
  halfD: number,
): [number[], number[]] {
  const all: number[] = [];
  const focused: number[] = [];
  for (const f of districts?.features ?? []) {
    if (f.properties.region !== region) continue;
    pushOutline(f.properties.slug === focus ? focused : all, f.geometry, projection, halfW, halfD);
  }
  return [all, focused];
}

/** Os concelhos do distrito da página (linhas finas por dentro do contorno). */
export function concelhoOutlines(
  concelhos: ConcelhoCollection | null,
  focus: string | undefined,
  projection: LocalProjection,
  halfW: number,
  halfD: number,
): number[] {
  const out: number[] = [];
  for (const f of concelhos?.features ?? []) {
    if (f.properties.district !== focus) continue;
    pushOutline(out, f.geometry, projection, halfW, halfD);
  }
  return out;
}

/** Os sismos que cabem no bloco: com coordenadas, da região e dentro dos limites. */
export function quakesInBlock(
  quakes: EarthquakeEvent[],
  region: Region,
  bounds: Bounds,
): EarthquakeEvent[] {
  return quakes.filter(
    (q) => q.coordinates && q.place.region === region && inBounds(q.coordinates, bounds),
  );
}

/** O sismo mais fundo (km), ou null se nenhum tem profundidade. */
export function deepestKm(quakes: EarthquakeEvent[]): number | null {
  const depths = quakes.flatMap((q) => (q.depthKm === null ? [] : [q.depthKm]));
  return depths.length > 0 ? Math.max(...depths) : null;
}

/** Um sismo na cena. */
export interface Mark {
  id: string;
  /** No hipocentro (ou à superfície, sem profundidade). */
  position: Vec3;
  /** No epicentro. */
  surface: Vec3;
  radius: number;
  color: string;
  opacity: number;
  felt: boolean;
  noDepth: boolean;
}

/**
 * Os sismos como marcas: o tamanho na escala do mapa 2D, a cor do nível e
 * a opacidade a baixar com a idade (até uma semana). As cores vêm de quem
 * chama (mapColors), porque são dos componentes.
 */
export function quakeMarks(
  quakes: EarthquakeEvent[],
  {
    projection,
    kmPerPx,
    now,
    colors,
  }: {
    projection: LocalProjection;
    kmPerPx: number;
    now: number;
    colors: Record<Severity | "info", string>;
  },
): Mark[] {
  return quakes.map((q) => {
    const age = Math.min(1, Math.max(0, (now - Date.parse(q.occurredAt)) / (7 * DAY_MS)));
    return {
      id: q.id,
      position: toScene(projection, q.coordinates!, q.depthKm),
      surface: toScene(projection, q.coordinates!),
      radius: quakeRadiusPx(q.magnitude) * kmPerPx,
      color: q.severity === "none" ? colors.info : colors[q.severity],
      opacity: 0.95 - age * 0.5,
      felt: q.felt,
      noDepth: q.depthKm === null,
    };
  });
}

/** Fios da superfície até cada sismo com profundidade. */
export function dropLines(marks: Mark[]): number[] {
  return marks.filter((m) => !m.noDepth).flatMap((m) => [...m.surface, ...m.position]);
}

/** Quanto já afundou (0 a 1) um sismo que apareceu há `elapsedMs`. */
export function sinkProgress(elapsedMs: number): number {
  return Math.min(1, Math.max(0, (elapsedMs - SINK_DELAY_MS) / SINK_MS));
}
