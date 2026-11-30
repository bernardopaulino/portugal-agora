import { useMemo } from "react";
import * as THREE from "three";

import { blockLines } from "@/lib/map/quake-depth-scene";

import type { Palette } from "./palette";
import { useSegments } from "./use-geometry";

/**
 * O bloco de crosta: o nível do mar como plano translúcido, as arestas e
 * a grelha de profundidade, e por cima os limites dos distritos (o da
 * página mais forte) e dos seus concelhos.
 */
export function Crust({
  halfW,
  halfD,
  grid,
  bottom,
  districtLines,
  focusLines,
  concelhoLines,
  palette,
}: {
  halfW: number;
  halfD: number;
  grid: number[];
  bottom: number;
  districtLines: number[];
  focusLines: number[];
  concelhoLines: number[];
  palette: Palette;
}) {
  const block = useSegments(
    useMemo(() => blockLines(halfW, halfD, grid, bottom), [halfW, halfD, grid, bottom]),
  );
  const boundaries = useSegments(districtLines);
  const focusBoundary = useSegments(focusLines);
  const concelhoBoundaries = useSegments(concelhoLines);

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} renderOrder={1}>
        <planeGeometry args={[halfW * 2, halfD * 2]} />
        <meshBasicMaterial
          color={palette.sea}
          transparent
          opacity={palette.seaOpacity}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <lineSegments geometry={block}>
        <lineBasicMaterial color={palette.lineSoft} transparent opacity={0.55} />
      </lineSegments>
      <lineSegments geometry={boundaries}>
        <lineBasicMaterial color={palette.line} transparent opacity={0.8} />
      </lineSegments>
      <lineSegments geometry={concelhoBoundaries}>
        <lineBasicMaterial color={palette.focus} transparent opacity={0.35} />
      </lineSegments>
      <lineSegments geometry={focusBoundary}>
        <lineBasicMaterial color={palette.focus} />
      </lineSegments>
    </>
  );
}
