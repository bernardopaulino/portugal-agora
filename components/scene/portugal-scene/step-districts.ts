import * as THREE from "three";

import { approach, easeFactor, layerWeights } from "@/lib/scene/layers";
import { districtHeight, districtPaint, LIFT, type DistrictLook } from "@/lib/scene/relief";
import type { Weights } from "@/lib/scene/shots";
import type { SceneTheme } from "@/lib/scene/theme";
import type { MapLevel } from "@/lib/state/levels";

import { riskColors } from "@/components/cards/fire-risk";

import type { District } from "./build-districts";
import type { DistrictMaterials } from "./use-district-materials";

// Cores de trabalho, reaproveitadas a cada passo (nada se cria por imagem).
const tmp = new THREE.Color();
const tmp2 = new THREE.Color();

export interface DistrictsStep {
  districts: District[];
  levels: Record<string, MapLevel>;
  risk: Record<string, number>;
  focus?: string;
  pointed: string | null;
  colors: SceneTheme;
  materials: Map<string, DistrictMaterials>;
  meshes: Map<string, THREE.Mesh>;
  edges: Map<string, THREE.Group>;
  /** Altura atual de cada distrito (lida também pelos incêndios, sismos e etiquetas). */
  heights: Map<string, number>;
  /** Quanto está levantado cada distrito (o apontado sobe). */
  lift: Map<string, number>;
  weights: Weights;
  growK: number;
  reduced: boolean;
  dt: number;
}

/**
 * Um passo dos distritos: cor e altura entre o aviso e o risco; os outros
 * esbatidos numa página de distrito; o apontado levantado. Diz se ainda se
 * move.
 */
export function stepDistricts(s: DistrictsStep): boolean {
  let moving = false;
  const { risk: wRisk, warn: wWarn } = layerWeights(s.weights, Boolean(s.focus));
  const liftK = easeFactor(s.dt, 12, s.reduced);
  const heightK = easeFactor(s.dt, 6, s.reduced);
  const palette = { dim: s.colors.dim, risk: riskColors };
  for (const d of s.districts) {
    const look: DistrictLook = {
      level: s.levels[d.slug] ?? "unknown",
      risk: s.risk[d.slug] ?? 0,
      dim: s.focus !== undefined && s.focus !== d.slug,
      wRisk,
      wWarn,
    };
    const paint = districtPaint(look, palette);
    tmp.set(paint.base);
    for (const [color, t] of paint.mixes) tmp.lerp(tmp2.set(color), t);
    const [top, wall] = s.materials.get(d.slug)!;
    top.color.copy(tmp);
    top.emissive.copy(tmp).multiplyScalar(s.colors.emissive);
    wall.color.copy(tmp).multiplyScalar(0.5);

    const lt = s.pointed === d.slug ? LIFT : 0;
    const nl = approach(s.lift.get(d.slug) ?? 0, lt, liftK);
    if (Math.abs(lt - nl) > 0.05) moving = true;
    s.lift.set(d.slug, nl);
    const h = Math.max(0.01, districtHeight(look) * s.growK);
    const hh = approach(s.heights.get(d.slug) ?? h, h, heightK);
    if (Math.abs(hh - h) > 0.05) moving = true;
    s.heights.set(d.slug, hh);

    const mesh = s.meshes.get(d.slug);
    if (mesh) {
      mesh.scale.z = hh;
      mesh.position.z = nl;
    }
    const e = s.edges.get(d.slug);
    if (e) e.position.z = hh + nl + 0.1;
  }
  return moving;
}
