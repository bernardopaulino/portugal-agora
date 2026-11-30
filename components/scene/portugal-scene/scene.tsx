import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import type * as THREE from "three";

import { SCENE_THEMES } from "@/lib/scene/theme";
import { MAP_H, MAP_W, toWorld } from "@/lib/scene/world";
import type { MapLevel } from "@/lib/state/levels";
import type { SceneFire, SceneQuake } from "@/lib/state/markers";

import { Backdrop } from "./backdrop";
import type { District } from "./build-districts";
import { DistrictMeshes, type DistrictHandlers } from "./district-meshes";
import { FireBeams } from "./fire-beams";
import { QuakeRings } from "./quake-rings";
import { useDistrictMaterials } from "./use-district-materials";
import { useSceneFrame } from "./use-scene-frame";
import { useSceneLines } from "./use-scene-lines";
import { useCameraSetup, usePointerParallax } from "./use-scene-setup";

export interface SceneProps extends DistrictHandlers {
  districts: District[];
  levels: Record<string, MapLevel>;
  risk: Record<string, number>;
  fires: SceneFire[];
  quakes: SceneQuake[];
  focus?: string;
  pointed: string | null;
  theme: "light" | "dark";
  reduced: boolean;
  onReady: () => void;
  labels: RefObject<HTMLDivElement | null>;
}

/** O conteúdo do Canvas: luzes, chão, distritos, incêndios e sismos, e o passo de cada imagem. */
export function Scene({
  districts,
  levels,
  risk,
  fires,
  quakes,
  focus,
  pointed,
  theme,
  reduced,
  onHover,
  onTap,
  onOpen,
  onReady,
  labels,
}: SceneProps) {
  const invalidate = useThree((s) => s.invalidate);
  const colors = SCENE_THEMES[theme];
  const meshes = useRef(new Map<string, THREE.Mesh>());
  const edges = useRef(new Map<string, THREE.Group>());
  const beams = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);

  useCameraSetup(colors.bg);
  const pointer = usePointerParallax(reduced);
  const materials = useDistrictMaterials(districts);
  const { outlines, accent, frames } = useSceneLines(districts, colors);

  // Levantar o distrito apontado.
  useEffect(() => invalidate(), [pointed, invalidate]);

  const focusAnchor = useMemo(() => {
    const d = districts.find((x) => x.slug === focus);
    return d ? toWorld(d.anchor[0], d.anchor[1]) : null;
  }, [districts, focus]);

  useSceneFrame({
    districts,
    levels,
    risk,
    fires,
    quakes,
    focus,
    focusAnchor,
    pointed,
    colors,
    reduced,
    materials,
    pointer,
    meshes,
    edges,
    beams,
    rings,
    labels,
    onReady,
  });

  return (
    <>
      <Backdrop colors={colors} />
      {/* O viewBox do boletim (y para baixo), centrado e espelhado para o norte ficar em cima. */}
      <group position={[-MAP_W / 2, MAP_H / 2, 0]} scale={[1, -1, 1]}>
        {frames.map((l, i) => (
          <primitive key={`f${i}`} object={l} />
        ))}
        <DistrictMeshes
          districts={districts}
          materials={materials}
          outlines={outlines}
          accent={accent}
          pointed={pointed}
          focus={focus}
          meshes={meshes}
          edges={edges}
          onHover={onHover}
          onTap={onTap}
          onOpen={onOpen}
        />
        <FireBeams fires={fires} group={beams} />
        <QuakeRings quakes={quakes} color={colors.accent} group={rings} />
      </group>
    </>
  );
}
