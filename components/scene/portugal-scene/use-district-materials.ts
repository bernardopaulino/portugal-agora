import { useEffect, useMemo } from "react";
import * as THREE from "three";

import type { District } from "./build-districts";

/** O topo e as paredes de um distrito. */
export type DistrictMaterials = [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial];

/** Materiais: topo e paredes por distrito (a cor muda entre aviso e risco, a cada passo). */
export function useDistrictMaterials(districts: District[]) {
  const materials = useMemo(() => {
    const out = new Map<string, DistrictMaterials>();
    for (const d of districts) {
      out.set(d.slug, [
        new THREE.MeshStandardMaterial({
          roughness: 0.55,
          metalness: 0.05,
          side: THREE.DoubleSide,
        }),
        new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, side: THREE.DoubleSide }),
      ]);
    }
    return out;
  }, [districts]);
  useEffect(() => () => materials.forEach(([a, b]) => (a.dispose(), b.dispose())), [materials]);
  return materials;
}
