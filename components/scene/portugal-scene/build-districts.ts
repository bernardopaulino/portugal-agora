import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";

import { mapShapes } from "@/data/map-shapes";

/** Um distrito pronto a desenhar: o relevo (altura 1, escalado depois) e os contornos. */
export interface District {
  slug: string;
  island: boolean;
  geometry: THREE.ExtrudeGeometry;
  rings: THREE.Vector2[][];
  anchor: [number, number];
}

/** Os distritos a partir dos caminhos SVG do mapa do boletim, todos de uma vez. */
export function buildDistricts(): District[] {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg">${mapShapes
    .map((s) => `<path d="${s.d}"/>`)
    .join("")}</svg>`;
  return new SVGLoader().parse(svg).paths.map((path, i) => {
    const shape = mapShapes[i]!;
    const shapes = path.toShapes();
    return {
      slug: shape.slug,
      island: shape.region !== "continente",
      geometry: new THREE.ExtrudeGeometry(shapes, {
        depth: 1,
        bevelEnabled: false,
        curveSegments: 1,
      }),
      rings: shapes.flatMap((s) => [s.getPoints(), ...s.holes.map((h) => h.getPoints())]),
      anchor: shape.anchor,
    };
  });
}
