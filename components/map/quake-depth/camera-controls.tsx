import { ChevronsDown, ChevronsUp, Minus, Plus, RotateCcw, RotateCw, Undo2 } from "lucide-react";
import type { RefObject } from "react";

import { useI18n } from "@/lib/i18n/client";
import { cameraActions, type CameraAction } from "@/lib/map/quake-depth-camera";

import { runCameraAction, type RigApi } from "./rig";

/** Os botões da câmara, em duas filas no canto: o painel de detalhe, em baixo, não as tapa nem num telemóvel. */
export function CameraControls({ rig }: { rig: RefObject<RigApi | null> }) {
  const { t } = useI18n();
  const buttons: { label: string; icon: typeof Plus; action: CameraAction }[] = [
    { label: t.map.zoomIn, icon: Plus, action: cameraActions.zoomIn },
    { label: t.map.zoomOut, icon: Minus, action: cameraActions.zoomOut },
    { label: t.view3d.rotateLeft, icon: RotateCcw, action: cameraActions.rotateLeft },
    { label: t.view3d.rotateRight, icon: RotateCw, action: cameraActions.rotateRight },
    { label: t.view3d.tiltMore, icon: ChevronsDown, action: cameraActions.tiltMore },
    { label: t.view3d.tiltLess, icon: ChevronsUp, action: cameraActions.tiltLess },
    { label: t.view3d.reset, icon: Undo2, action: cameraActions.reset },
  ];

  return (
    <div className="absolute top-3 right-3 z-10 grid grid-cols-4 gap-1">
      {buttons.map((b) => (
        <button
          key={b.label}
          type="button"
          aria-label={b.label}
          title={b.label}
          onClick={() => rig.current && runCameraAction(rig.current, b.action)}
          className="flex size-11 items-center justify-center rounded-full glass-button"
        >
          <b.icon aria-hidden className="size-5" />
        </button>
      ))}
    </div>
  );
}
