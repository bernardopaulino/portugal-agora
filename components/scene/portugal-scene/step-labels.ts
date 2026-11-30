import * as THREE from "three";

import { LABEL_LIFT, labelOpacity, labelTransform, toScreen } from "@/lib/scene/labels";
import { islandsVisibility } from "@/lib/scene/layers";
import type { Weights } from "@/lib/scene/shots";
import { toWorld } from "@/lib/scene/world";

// Ponto de trabalho, reaproveitado a cada passo.
const v = new THREE.Vector3();

export interface LabelsStep {
  root: HTMLDivElement | null;
  camera: THREE.Camera;
  heights: Map<string, number>;
  weights: Weights;
  focus?: string;
  /** Até onde vai o espaço do mapa, em fração da altura do ecrã. */
  bandBottom: number;
  size: { width: number; height: number };
}

/**
 * Etiquetas em HTML: nomes das caixas das ilhas (só onde as ilhas são o
 * assunto, para não atravessarem os painéis) e o distrito apontado. Cada
 * etiqueta diz onde está no viewBox (data-x, data-y) e, a do distrito, qual
 * é (data-slug), para flutuar acima do topo dele.
 */
export function stepLabels({
  root,
  camera,
  heights,
  weights,
  focus,
  bandBottom,
  size,
}: LabelsStep) {
  if (!root) return;
  const islands = islandsVisibility(weights, focus);
  for (const el of root.querySelectorAll<HTMLElement>("[data-x]")) {
    const [wx, wy] = toWorld(Number(el.dataset.x), Number(el.dataset.y));
    const slug = el.dataset.slug;
    const z = slug ? (heights.get(slug) ?? 0) + LABEL_LIFT : 0;
    v.set(wx, wy, z).project(camera);
    const [sx, sy] = toScreen(v.x, v.y, size.width, size.height);
    el.style.opacity = labelOpacity({
      inFront: v.z < 1,
      pointed: Boolean(slug),
      inBand: sy <= bandBottom * size.height,
      islands,
    });
    el.style.transform = labelTransform(sx, sy);
  }
}
