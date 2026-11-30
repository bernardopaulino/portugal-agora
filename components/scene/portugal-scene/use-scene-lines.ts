import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";

import { mapFrames } from "@/data/map-shapes";
import type { SceneTheme } from "@/lib/scene/theme";
import { boxRing, closedRingPositions, type Point } from "@/lib/scene/world";

import type { District } from "./build-districts";

/** Linhas fechadas à volta de cada anel, todas com o mesmo material. */
function makeLines(rings: Point[][], color: string, opacity: number) {
  const material = new LineMaterial({
    color,
    linewidth: 1,
    transparent: true,
    opacity,
    worldUnits: false,
    // O mapa é espelhado em Y (o SVG cresce para baixo).
    side: THREE.DoubleSide,
  });
  return rings.map((ring) => {
    const geometry = new LineGeometry();
    geometry.setPositions(closedRingPositions(ring));
    return new Line2(geometry, material);
  });
}

/**
 * As linhas da cena: o contorno de cada distrito (fino), o mesmo contorno
 * em destaque (para o distrito apontado) e as caixas das ilhas.
 */
export function useSceneLines(districts: District[], colors: SceneTheme) {
  const invalidate = useThree((s) => s.invalidate);
  const size = useThree((s) => s.size);

  const outlines = useMemo(() => {
    const out = new Map<string, Line2[]>();
    for (const d of districts) out.set(d.slug, makeLines(d.rings, colors.edge, colors.edgeOpacity));
    return out;
  }, [districts, colors.edge, colors.edgeOpacity]);
  const accent = useMemo(() => {
    const out = new Map<string, Line2[]>();
    for (const d of districts) out.set(d.slug, makeLines(d.rings, colors.accent, 1));
    return out;
  }, [districts, colors.accent]);
  const frames = useMemo(
    () =>
      (["acores", "madeira"] as const).flatMap((r) =>
        makeLines([boxRing(mapFrames[r])], colors.frame, 0.35),
      ),
    [colors.frame],
  );
  useEffect(() => {
    const all = [...outlines.values(), ...accent.values(), frames].flat();
    return () =>
      all.forEach((l) => {
        l.geometry.dispose();
        l.material.dispose();
      });
  }, [outlines, accent, frames]);
  // Espessuras em px: contornos finos, o distrito apontado mais grosso.
  useEffect(() => {
    const set = (ls: Line2[], width: number) =>
      ls.forEach((l) => {
        l.material.resolution.set(size.width, size.height);
        l.material.linewidth = width;
      });
    for (const ls of outlines.values()) set(ls, 1);
    for (const ls of accent.values()) set(ls, 2.5);
    set(frames, 1);
    invalidate();
  }, [outlines, accent, frames, size.width, size.height, invalidate]);

  return { outlines, accent, frames };
}
