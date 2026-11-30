import {
  useRef,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";

import { dragOrbit, keyAction, pinchTilt } from "@/lib/map/quake-depth-camera";

import { runCameraAction, type RigApi } from "./rig";

/**
 * Arrastar orbita. Com o dedo, só na horizontal (na vertical a página
 * desce); com dois dedos, afastar e aproximar e inclinar. As setas rodam e
 * inclinam, + e - aproximam e afastam.
 */
export function useOrbitInput(rig: RefObject<RigApi | null>) {
  const pointers = useRef(new Map<number, { x: number; y: number; type: string }>());

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    const move = (ev: PointerEvent) => {
      const all = pointers.current;
      const prev = all.get(ev.pointerId);
      if (!prev) return;
      const dx = ev.clientX - prev.x;
      const dy = ev.clientY - prev.y;
      if (all.size === 2) {
        const [a, b] = [...all.values()];
        const before = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        prev.x = ev.clientX;
        prev.y = ev.clientY;
        const after = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        if (before > 0 && after > 0) rig.current?.zoom(before / after);
        rig.current?.orbit(0, pinchTilt(dy));
      } else if (all.size === 1) {
        prev.x = ev.clientX;
        prev.y = ev.clientY;
        rig.current?.orbit(...dragOrbit(dx, dy, prev.type));
      }
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      pointers.current.delete(ev.pointerId);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const r = rig.current;
    if (!r) return;
    const action = keyAction(e);
    if (!action) return;
    e.preventDefault();
    runCameraAction(r, action);
  };

  return { onPointerDown, onKeyDown };
}
