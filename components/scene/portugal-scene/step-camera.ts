import * as THREE from "three";

import {
  approachShot,
  belowHeader,
  besideShot,
  blendShots,
  fogScale,
  FOG_FAR,
  FOG_NEAR,
  focusShot,
  introShot,
  lensShift,
  mapBandBottom,
  narrowShots,
  orbitPosition,
  smoothPointer,
  type Pointer,
} from "@/lib/scene/camera";
import { easeFactor } from "@/lib/scene/layers";
import { NARROW_MAX, type Frames, type Shot, type Weights } from "@/lib/scene/shots";

import { besidePanel, headerBottom, pageFrame } from "./dom";

export interface CameraStep {
  camera: THREE.Camera;
  scene: THREE.Scene;
  /** A vista atual da câmara (null antes do primeiro passo). */
  cam: { current: Shot | null };
  pointer: Pointer;
  weights: Weights;
  frames: Frames;
  /** O ponto do distrito em foco (página de um distrito), no mundo da cena. */
  focusAnchor: [number, number] | null;
  reduced: boolean;
  size: { width: number; height: number };
  dt: number;
}

/**
 * Um passo da câmara: a vista pretendida para as secções visíveis, um pouco
 * mais perto dela, e o nevoeiro à medida. Diz se ainda se move e até onde
 * vai o espaço do mapa (para as etiquetas).
 */
export function stepCamera({
  camera,
  scene,
  cam,
  pointer: p,
  weights,
  frames,
  focusAnchor,
  reduced,
  size,
  dt,
}: CameraStep): { moving: boolean; bandBottom: number } {
  const k = easeFactor(dt, 3.2, reduced);
  const aspect = size.width / Math.max(1, size.height);
  const narrow = size.width < NARROW_MAX;
  const wide = aspect > 1.05;

  // Com "reduzir movimento", a câmara fica na vista geral.
  const shown: Weights = reduced ? { hero: 1 } : weights;
  const focusFrame = focusAnchor ? pageFrame() : undefined;
  const side = focusAnchor || narrow ? undefined : besidePanel(size.width);
  let goal: Shot = focusAnchor
    ? focusShot(focusAnchor, { narrow, wide, frame: focusFrame, aspect })
    : narrow
      ? narrowShots(shown, frames, aspect)
      : blendShots(shown, wide, side && besideShot(side, aspect));
  if (!narrow) goal = belowHeader(goal, headerBottom(), size.height);
  const bandBottom = mapBandBottom({
    narrow,
    focused: focusAnchor !== null,
    focusFrame,
    shown,
    frames,
  });

  let moving = smoothPointer(p, k);
  if (!cam.current) cam.current = introShot(goal, reduced);
  const c = cam.current;
  if (approachShot(c, goal, k)) moving = true;

  camera.position.set(...orbitPosition(c, p.sx, p.sy));
  camera.lookAt(c.x, c.y, 0);
  // O alvo no ponto (fx, fy) do ecrã: desloca-se a imagem (como uma objetiva descentrada), sem mudar a perspetiva.
  const lens = camera as THREE.PerspectiveCamera;
  const shiftX = lensShift(c.fx, size.width);
  const shiftY = lensShift(c.fy, size.height);
  if (Math.abs(shiftX) > 0.5 || Math.abs(shiftY) > 0.5)
    lens.setViewOffset(size.width, size.height, shiftX, shiftY, size.width, size.height);
  else if (lens.view?.enabled) lens.clearViewOffset();
  if (scene.fog instanceof THREE.Fog) {
    const far = fogScale(narrow ? 1 : side ? (shown.hero ?? 0) : 0, c.distance);
    scene.fog.near = FOG_NEAR * far;
    scene.fog.far = FOG_FAR * far;
  }
  return { moving, bandBottom };
}
