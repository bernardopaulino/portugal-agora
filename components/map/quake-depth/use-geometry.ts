import { useEffect, useMemo } from "react";
import * as THREE from "three";

/** Liberta a geometria quando é substituída ou quando a cena sai. */
export function useDisposable<T extends { dispose(): void }>(value: T): T {
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

/** Linhas a partir de uma lista de segmentos [x1,y1,z1,x2,y2,z2,…]. */
export function segments(points: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  return g;
}

/** Geometria de segmentos, refeita só quando a lista muda. */
export function useSegments(points: number[]): THREE.BufferGeometry {
  return useDisposable(useMemo(() => segments(points), [points]));
}

/** Um círculo de raio 1 no plano horizontal. */
export function circle(): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}
