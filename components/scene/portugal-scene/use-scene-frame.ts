import { useFrame, useThree } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type * as THREE from "three";

import type { Pointer } from "@/lib/scene/camera";
import { growth } from "@/lib/scene/layers";
import { sectionWeights } from "@/lib/scene/sections";
import type { Frames, Shot, Weights } from "@/lib/scene/shots";
import type { SceneTheme } from "@/lib/scene/theme";
import type { MapLevel } from "@/lib/state/levels";
import type { SceneFire, SceneQuake } from "@/lib/state/markers";

import type { District } from "./build-districts";
import { readSections } from "./dom";
import { stepCamera } from "./step-camera";
import { stepDistricts } from "./step-districts";
import { stepLabels } from "./step-labels";
import { stepMarkers } from "./step-markers";
import type { DistrictMaterials } from "./use-district-materials";

export interface SceneFrameInput {
  districts: District[];
  levels: Record<string, MapLevel>;
  risk: Record<string, number>;
  fires: SceneFire[];
  quakes: SceneQuake[];
  focus?: string;
  focusAnchor: [number, number] | null;
  pointed: string | null;
  colors: SceneTheme;
  reduced: boolean;
  materials: Map<string, DistrictMaterials>;
  pointer: RefObject<Pointer>;
  meshes: RefObject<Map<string, THREE.Mesh>>;
  edges: RefObject<Map<string, THREE.Group>>;
  beams: RefObject<THREE.Group | null>;
  rings: RefObject<THREE.Group | null>;
  labels: RefObject<HTMLDivElement | null>;
  onReady: () => void;
}

/**
 * Cada imagem da cena, por esta ordem: a câmara, os distritos (a altura de
 * cada um), os incêndios e sismos assentes nessa altura, e as etiquetas
 * projetadas com a câmara já no sítio. Enquanto algo se move, pede outra
 * imagem; parado, a cena não desenha.
 */
export function useSceneFrame(input: SceneFrameInput) {
  const invalidate = useThree((s) => s.invalidate);
  const size = useThree((s) => s.size);
  const cam = useRef<Shot | null>(null);
  const born = useRef<number | null>(null);
  const heights = useRef(new Map<string, number>());
  const lift = useRef(new Map<string, number>());
  const ready = useRef(false);

  useFrame(({ camera, scene }, delta) => {
    const now = performance.now();
    if (born.current === null) born.current = now;
    const dt = Math.min(delta, 0.1);
    const { focus, reduced } = input;

    // Pesos das secções (numa página de distrito, só a vista geral).
    const { weights, frames }: { weights: Weights; frames: Frames } = focus
      ? { weights: { hero: 1 }, frames: {} }
      : sectionWeights(readSections(), innerHeight);

    const view = stepCamera({
      camera,
      scene,
      cam,
      pointer: input.pointer.current,
      weights,
      frames,
      focusAnchor: input.focusAnchor,
      reduced,
      size,
      dt,
    });
    let moving = view.moving;

    const { grow, growK } = growth(now - born.current, reduced);
    if (grow < 1) moving = true;
    const districtsMoving = stepDistricts({
      districts: input.districts,
      levels: input.levels,
      risk: input.risk,
      focus,
      pointed: input.pointed,
      colors: input.colors,
      materials: input.materials,
      meshes: input.meshes.current,
      edges: input.edges.current,
      heights: heights.current,
      lift: lift.current,
      weights,
      growK,
      reduced,
      dt,
    });
    if (districtsMoving) moving = true;

    stepMarkers({
      beams: input.beams.current,
      rings: input.rings.current,
      fires: input.fires,
      quakes: input.quakes,
      heights: heights.current,
      weights,
      focused: Boolean(focus),
      growK,
    });
    stepLabels({
      root: input.labels.current,
      camera,
      heights: heights.current,
      weights,
      focus,
      bandBottom: view.bandBottom,
      size,
    });

    if (!ready.current) {
      ready.current = true;
      input.onReady();
    }
    if (moving) invalidate();
  });
}
