import type { Map as MapLibreMap } from "maplibre-gl";
import type { RefObject } from "react";

/**
 * O que os efeitos do mapa partilham sobre a câmara. Vive num ref (não
 * redesenha nada) e recomeça com cada mapa novo (ver use-map-instance.ts).
 */
export interface CameraState {
  /** Enquadramento atual (região ou distrito), com a duração dada. */
  fit: ((duration: number) => void) | null;
  /**
   * A pessoa já mexeu no mapa (ou pediu para ver um evento): enquanto não
   * mexer, o mapa volta a enquadrar quando muda de tamanho.
   */
  userMoved: boolean;
  /** Um reenquadramento à espera do fim de uma viagem da câmara. */
  pendingRefit: boolean;
  /** Havia uma seleção? Quando sai, o mapa volta ao enquadramento inicial. */
  hadSelection: boolean;
  /** Vista 3D: se já está em 3D e se a entrada longa já foi feita (neste mapa). */
  was3d: boolean;
  entered: boolean;
}

export const initialCamera = (): CameraState => ({
  fit: null,
  userMoved: false,
  pendingRefit: false,
  hadSelection: false,
  was3d: false,
  entered: false,
});

/** Os reenquadramentos (fitBounds) mantêm a inclinação e a orientação da vista atual. */
export const tilt = (map: MapLibreMap) => ({ pitch: map.getPitch(), bearing: map.getBearing() });

/**
 * Reenquadrar sem animação (mudou o tamanho, chegaram os limites), se a pessoa
 * não mexeu no mapa. Durante uma viagem da câmara (a entrada no 3D), espera
 * que ela acabe: um fitBounds a meio cancelava-a e o mapa ficava plano.
 */
export function refit(map: MapLibreMap, cameraRef: RefObject<CameraState>) {
  const camera = cameraRef.current;
  if (camera.userMoved) return;
  if (!map.isMoving()) {
    camera.fit?.(0);
    return;
  }
  if (camera.pendingRefit) return;
  camera.pendingRefit = true;
  map.once("moveend", () => {
    camera.pendingRefit = false;
    if (!camera.userMoved) camera.fit?.(0);
  });
}
