import { useEffect, useMemo, type RefObject } from "react";
import * as THREE from "three";

import { ringScale } from "@/lib/scene/world";
import type { SceneQuake } from "@/lib/state/markers";

/**
 * Anéis, um por sismo, maiores com a magnitude. A altura e a opacidade
 * acertam-se a cada passo (step-markers), pela ordem de quakes.
 */
export function QuakeRings({
  quakes,
  color,
  group,
}: {
  quakes: SceneQuake[];
  color: string;
  group: RefObject<THREE.Group | null>;
}) {
  const ringGeo = useMemo(() => new THREE.RingGeometry(0.82, 1, 48), []);
  useEffect(() => () => ringGeo.dispose(), [ringGeo]);

  return (
    <group ref={group}>
      {quakes.map((q) => (
        <mesh key={q.id} geometry={ringGeo} position={[q.x, q.y, 0]} scale={ringScale(q.magnitude)}>
          <meshBasicMaterial color={color} transparent side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
