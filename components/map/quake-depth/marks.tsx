import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import { prefersReducedMotion } from "@/lib/hooks/webgl";
import { easeOut } from "@/lib/map/quake-depth-camera";
import { dropLines, sinkProgress, type Mark } from "@/lib/map/quake-depth-scene";

import { circle, useDisposable, useSegments } from "./use-geometry";

/** Os sismos: esfera à profundidade, fio até à superfície, anel se foi sentido. */
export function Marks({
  marks,
  selectedId,
  hitRadius,
  ink,
  accent,
  onPick,
  onHover,
}: {
  marks: Mark[];
  selectedId: string | null;
  hitRadius: number;
  ink: string;
  accent: string;
  onPick: (id: string) => void;
  onHover: (hovering: boolean) => void;
}) {
  const sphere = useDisposable(useMemo(() => new THREE.SphereGeometry(1, 24, 16), []));
  const torus = useDisposable(useMemo(() => new THREE.TorusGeometry(1, 0.09, 8, 48), []));
  const ring = useDisposable(useMemo(() => circle(), []));
  // Quando cada sismo apareceu (para afundar da superfície até à profundidade).
  const born = useRef(new Map<string, number>());
  const groups = useRef(new Map<string, THREE.Group>());
  const animate = useMemo(() => !prefersReducedMotion(), []);
  useFrame(({ invalidate }) => {
    const now = performance.now();
    let moving = false;
    for (const m of marks) {
      const g = groups.current.get(m.id);
      if (!g) continue;
      if (!born.current.has(m.id)) born.current.set(m.id, now);
      const k = animate ? sinkProgress(now - born.current.get(m.id)!) : 1;
      if (k < 1) moving = true;
      g.position.set(m.position[0], m.position[1] * easeOut(k), m.position[2]);
    }
    if (moving) invalidate();
  });
  const drops = useSegments(useMemo(() => dropLines(marks), [marks]));

  return (
    <>
      <lineSegments geometry={drops}>
        <lineBasicMaterial color={ink} transparent opacity={0.3} />
      </lineSegments>
      {marks.map((m) => {
        const selected = m.id === selectedId;
        return (
          <group
            key={m.id}
            ref={(g) => {
              if (g) groups.current.set(m.id, g);
              else groups.current.delete(m.id);
            }}
          >
            <mesh geometry={sphere} scale={m.radius} renderOrder={2}>
              <meshLambertMaterial
                color={m.color}
                transparent
                opacity={selected ? 1 : m.opacity}
                depthWrite={false}
              />
            </mesh>
            {selected ? (
              <mesh geometry={sphere} scale={m.radius * 1.25}>
                <meshBasicMaterial color={accent} side={THREE.BackSide} />
              </mesh>
            ) : null}
            {m.felt ? (
              <mesh geometry={torus} scale={m.radius * 1.7} rotation-x={Math.PI / 2}>
                <meshBasicMaterial color={ink} />
              </mesh>
            ) : null}
            {m.noDepth ? (
              <lineLoop
                geometry={ring}
                scale={m.radius * 1.35}
                onUpdate={(line) => line.computeLineDistances()}
              >
                <lineDashedMaterial color={ink} dashSize={0.3} gapSize={0.22} />
              </lineLoop>
            ) : null}
            {/* Área de toque maior do que a esfera, invisível. */}
            <mesh
              geometry={sphere}
              scale={Math.max(m.radius * 1.3, hitRadius)}
              onClick={(e: ThreeEvent<MouseEvent>) => {
                e.stopPropagation();
                onPick(m.id);
              }}
              onPointerOver={(e: ThreeEvent<PointerEvent>) => {
                e.stopPropagation();
                onHover(true);
              }}
              onPointerOut={() => onHover(false)}
            >
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}
