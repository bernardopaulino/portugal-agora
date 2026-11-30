import { useEffect, useState, type RefObject } from "react";

import { useI18n } from "@/lib/i18n/client";
import { wheelZoom } from "@/lib/map/quake-depth-camera";

import type { RigApi } from "./rig";

/**
 * Roda do rato: só com Ctrl/⌘, como no mapa 2D; sem tecla, a página desce
 * e aparece a dica (devolvida aqui, por 1,5 s).
 */
export function useWheelZoom(
  wrap: RefObject<HTMLDivElement | null>,
  rig: RefObject<RigApi | null>,
): string | null {
  const { t } = useI18n();
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const mac = /Mac|iPhone|iPad/.test(navigator.platform);
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        rig.current?.zoom(wheelZoom(e.deltaY));
        setHint(null);
        return;
      }
      setHint(mac ? t.map.cmdScroll : t.map.ctrlScroll);
      clearTimeout(timer);
      timer = setTimeout(() => setHint(null), 1500);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      clearTimeout(timer);
    };
  }, [t, wrap, rig]);

  return hint;
}
