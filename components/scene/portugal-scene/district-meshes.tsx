import type { ThreeEvent } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type * as THREE from "three";
import type { Line2 } from "three/addons/lines/Line2.js";

import type { District } from "./build-districts";
import type { DistrictMaterials } from "./use-district-materials";

export interface DistrictHandlers {
  /** Rato por cima de um distrito (ou de nenhum). */
  onHover: (slug: string | null) => void;
  /** Toque (dedo ou caneta) num distrito. */
  onTap: (slug: string) => void;
  onOpen: (slug: string) => void;
}

/**
 * O relevo de cada distrito e o seu contorno (em destaque no apontado e no
 * distrito em foco). A altura acerta-se a cada passo (step-districts),
 * pelos mapas meshes e edges.
 */
export function DistrictMeshes({
  districts,
  materials,
  outlines,
  accent,
  pointed,
  focus,
  meshes,
  edges,
  onHover,
  onTap,
  onOpen,
}: {
  districts: District[];
  materials: Map<string, DistrictMaterials>;
  outlines: Map<string, Line2[]>;
  accent: Map<string, Line2[]>;
  pointed: string | null;
  focus?: string;
  meshes: RefObject<Map<string, THREE.Mesh>>;
  edges: RefObject<Map<string, THREE.Group>>;
} & DistrictHandlers) {
  // O último toque num distrito foi com o dedo ou caneta (e não com o rato)?
  const touch = useRef(false);

  return districts.map((d) => (
    <group key={d.slug}>
      <mesh
        ref={(m) => {
          if (m) meshes.current.set(d.slug, m);
          else meshes.current.delete(d.slug);
        }}
        geometry={d.geometry}
        material={materials.get(d.slug)}
        scale={[1, 1, 0.01]}
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          touch.current = e.pointerType !== "mouse";
        }}
        // Com o dedo não há "passar por cima": ao levantar o dedo viria logo o "sair".
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (e.pointerType !== "mouse") return;
          e.stopPropagation();
          onHover(d.slug);
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          if (e.pointerType === "mouse") onHover(null);
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          if (touch.current) onTap(d.slug);
          else onOpen(d.slug);
        }}
      />
      <group
        ref={(g) => {
          if (g) edges.current.set(d.slug, g);
          else edges.current.delete(d.slug);
        }}
      >
        {(pointed === d.slug || focus === d.slug
          ? (accent.get(d.slug) ?? [])
          : (outlines.get(d.slug) ?? [])
        ).map((l, i) => (
          <primitive key={i} object={l} />
        ))}
      </group>
    </group>
  ));
}
