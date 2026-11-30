import { useEffect, useMemo, type RefObject } from "react";
import * as THREE from "three";

import { beamHeight } from "@/lib/scene/world";
import type { SceneFire } from "@/lib/state/markers";

const FIRE = "#ff6a2a";

/**
 * Colunas de luz, uma por incêndio, com um brilho no chão. A altura e a
 * opacidade acertam-se a cada passo (step-markers), pela ordem de fires.
 */
export function FireBeams({
  fires,
  group,
}: {
  fires: SceneFire[];
  group: RefObject<THREE.Group | null>;
}) {
  const beamGeo = useMemo(() => new THREE.CylinderGeometry(2.4, 2.4, 1, 10, 1, true), []);
  const glowGeo = useMemo(() => new THREE.CircleGeometry(1, 32), []);
  useEffect(() => () => [beamGeo, glowGeo].forEach((g) => g.dispose()), [beamGeo, glowGeo]);

  return (
    <group ref={group}>
      {fires.map((f) => (
        <group key={f.id} position={[f.x, f.y, 0]}>
          <mesh
            geometry={beamGeo}
            rotation-x={Math.PI / 2}
            scale={[1, beamHeight(f.people), 1]}
            position-z={beamHeight(f.people) / 2}
          >
            <meshBasicMaterial
              color={FIRE}
              transparent
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh geometry={glowGeo} scale={12} position-z={0.5} userData={{ glow: true }}>
            <meshBasicMaterial
              color={FIRE}
              transparent
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
