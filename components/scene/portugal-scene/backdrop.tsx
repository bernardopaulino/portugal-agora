import { useEffect, useMemo } from "react";
import * as THREE from "three";

import type { SceneTheme } from "@/lib/scene/theme";
import { gridPositions } from "@/lib/scene/world";

/** Luzes e chão: uma grelha fina que se perde no nevoeiro. */
export function Backdrop({ colors }: { colors: SceneTheme }) {
  const grid = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(gridPositions(), 3));
    return g;
  }, []);
  useEffect(() => () => grid.dispose(), [grid]);

  return (
    <>
      <hemisphereLight args={[colors.sky, colors.soil, colors.hemisphere]} />
      <directionalLight position={[-900, 1400, 1800]} intensity={colors.sun} />
      <mesh position={[0, 0, -2]}>
        <planeGeometry args={[12000, 12000]} />
        <meshBasicMaterial color={colors.ground} />
      </mesh>
      <lineSegments geometry={grid}>
        <lineBasicMaterial color={colors.grid} transparent opacity={colors.gridOpacity} />
      </lineSegments>
    </>
  );
}
