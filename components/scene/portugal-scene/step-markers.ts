import type * as THREE from "three";

import { beamOpacity, fireVisibility, quakeVisibility } from "@/lib/scene/layers";
import type { Weights } from "@/lib/scene/shots";
import type { SceneFire, SceneQuake } from "@/lib/state/markers";

export interface MarkersStep {
  /** O grupo das colunas de luz: um grupo por incêndio, pela ordem de fires. */
  beams: THREE.Group | null;
  /** O grupo dos anéis: um anel por sismo, pela ordem de quakes. */
  rings: THREE.Group | null;
  fires: SceneFire[];
  quakes: SceneQuake[];
  heights: Map<string, number>;
  weights: Weights;
  focused: boolean;
  growK: number;
}

const materialOf = (m: THREE.Object3D) => (m as THREE.Mesh).material as THREE.MeshBasicMaterial;

/**
 * Um passo das colunas de luz (incêndios) e dos anéis (sismos): assentes no
 * topo do distrito e mais vivos na sua secção.
 */
export function stepMarkers({
  beams,
  rings,
  fires,
  quakes,
  heights,
  weights,
  focused,
  growK,
}: MarkersStep) {
  const fireVis = fireVisibility(weights, focused);
  const quakeVis = quakeVisibility(weights, focused);
  beams?.children.forEach((g, i) => {
    const f = fires[i];
    if (!f) return;
    g.position.z = heights.get(f.slug ?? "") ?? 0;
    g.children.forEach((m) => {
      materialOf(m).opacity = beamOpacity(Boolean(m.userData.glow), fireVis, growK);
    });
  });
  rings?.children.forEach((m, i) => {
    const q = quakes[i];
    if (!q) return;
    m.position.z = (heights.get(q.slug ?? "") ?? 0) + 0.6;
    materialOf(m).opacity = quakeVis * growK;
  });
}
