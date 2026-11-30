import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";

import { FOG_FAR, FOG_NEAR, type Pointer } from "@/lib/scene/camera";

/** A câmara olha de cima para baixo com o norte para cima: o "up" é o eixo z. */
export function useCameraSetup(bg: string) {
  const get = useThree((s) => s.get);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const { camera, scene } = get();
    camera.up.set(0, 0, 1);
    scene.fog = new THREE.Fog(bg, FOG_NEAR, FOG_FAR);
    scene.background = null;
    invalidate();
  }, [get, invalidate, bg]);
}

/**
 * Scroll, rato e tamanho: a cena só desenha quando algo muda. Devolve a
 * posição do rato (só o rato, e não com "reduzir movimento") para o paralaxe.
 */
export function usePointerParallax(reduced: boolean) {
  const invalidate = useThree((s) => s.invalidate);
  const pointer = useRef<Pointer>({ x: 0, y: 0, sx: 0, sy: 0 });
  useEffect(() => {
    const onScroll = () => invalidate();
    const onMove = (e: PointerEvent) => {
      if (reduced || e.pointerType !== "mouse") return;
      pointer.current.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / innerHeight) * 2 - 1;
      invalidate();
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pointermove", onMove, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("pointermove", onMove);
    };
  }, [invalidate, reduced]);
  return pointer;
}
