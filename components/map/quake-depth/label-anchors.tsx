import { useFrame } from "@react-three/fiber";
import { useMemo, type RefObject } from "react";
import * as THREE from "three";

import { DEPTH_EXAGGERATION } from "@/lib/geo/scales";
import { nearestCorner, placeDepthLabels } from "@/lib/map/quake-depth-labels";

/** As etiquetas da grelha de profundidade são HTML: aqui só se calcula onde ficam. */
export function LabelAnchors({
  labels,
  depths,
  halfW,
  halfD,
}: {
  labels: RefObject<(HTMLSpanElement | null)[]>;
  depths: number[];
  halfW: number;
  halfD: number;
}) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const [x, z] = nearestCorner(camera.position.toArray(), halfW, halfD);
    const elements = depths.map((_, i) => labels.current[i] ?? null);
    const anchors = elements.map((el, i) => {
      if (!el) return null;
      v.set(x, -depths[i]! * DEPTH_EXAGGERATION, z).project(camera);
      return { x: v.x, y: v.y, z: v.z, width: el.offsetWidth, height: el.offsetHeight };
    });
    placeDepthLabels(anchors, size).forEach((place, i) => {
      const el = elements[i];
      if (!el || !place) return;
      el.style.visibility = place.visible ? "visible" : "hidden";
      if (place.translate) {
        const [tx, ty] = place.translate;
        el.style.transform = `translate(${tx}px, ${ty}px)`;
      }
    });
  });
  return null;
}
