import { useThree } from "@react-three/fiber";
import { useEffect, useEffectEvent, useRef, type RefObject } from "react";

import { cameraDuration, prefersReducedMotion } from "@/lib/hooks/webgl";
import {
  cameraClip,
  cameraPosition,
  easeInOut,
  easeOut,
  ENTRY_MS,
  entryView,
  FOCUS_LIFT,
  focusView,
  homeView as homeViewFor,
  lerpView,
  orbitView,
  zoomView,
  type CameraAction,
  type Vec3,
  type View,
} from "@/lib/map/quake-depth-camera";

/** O que os botões, as teclas e os gestos podem pedir à câmara. */
export interface RigApi {
  orbit(dAzimuth: number, dPolar: number): void;
  zoom(factor: number): void;
  reset(duration: number): void;
}

export function runCameraAction(rig: RigApi, action: CameraAction) {
  if (action.type === "orbit") rig.orbit(action.azimuth, action.polar);
  else if (action.type === "zoom") rig.zoom(action.factor);
  else rig.reset(cameraDuration());
}

function cancelFrame(frame: RefObject<number | null>) {
  if (frame.current !== null) cancelAnimationFrame(frame.current);
  frame.current = null;
}

/** Câmara em órbita à volta de um alvo, com limites (nunca por baixo nem de pernas para o ar). */
export function Rig({
  entryKey,
  apiRef,
  home,
  radius,
  focusPoint,
  onMove,
  onArrive,
}: {
  /** Região (e distrito) da cena: a entrada da câmara toca uma vez por cada. */
  entryKey: string;
  apiRef: RefObject<RigApi | null>;
  /** Alvo da vista inicial. */
  home: Vec3;
  /** Raio da esfera que contém o bloco: dá a distância inicial e os limites do zoom. */
  radius: number;
  focusPoint: Vec3 | null;
  /** Começou uma viagem da câmara (0 = salto, sem animação). */
  onMove: (duration: number) => void;
  /** A viagem chegou ao fim (para os testes: uma viagem cortada nunca chega). */
  onArrive: () => void;
}) {
  // A câmara lê-se do estado na altura (get), não no render: é um objeto do three que se altera.
  const get = useThree((s) => s.get);
  const size = useThree((s) => s.size);
  const view = useRef<View | null>(null);
  const frame = useRef<number | null>(null);
  const touched = useRef(false);
  // Com um sismo escolhido, a imagem sobe: o painel de detalhe ocupa o fundo do mapa.
  const lift = useRef(0);

  const homeView = (): View => {
    const { width, height } = get().size;
    return homeViewFor(home, radius, width, height);
  };

  const apply = () => {
    const v = view.current;
    if (!v) return;
    const { camera, invalidate, size } = get();
    camera.position.set(...cameraPosition(v, radius));
    if (lift.current > 0)
      camera.setViewOffset(
        size.width,
        size.height,
        0,
        size.height * lift.current,
        size.width,
        size.height,
      );
    else camera.clearViewOffset();
    const { near, far } = cameraClip(radius);
    camera.near = near;
    camera.far = far;
    camera.updateProjectionMatrix();
    camera.lookAt(...v.target);
    invalidate();
  };

  const stop = () => cancelFrame(frame);

  const animateTo = (to: Partial<View>, duration: number, ease = easeOut) => {
    stop();
    const from = view.current ?? homeView();
    const goal: View = { ...from, ...to, target: [...(to.target ?? from.target)] };
    onMove(duration);
    if (duration <= 0) {
      view.current = goal;
      apply();
      onArrive();
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const k = ease(Math.min(1, (now - start) / duration));
      view.current = lerpView(from, goal, k);
      apply();
      frame.current = k < 1 ? requestAnimationFrame(step) : null;
      if (k >= 1) onArrive();
    };
    frame.current = requestAnimationFrame(step);
  };

  // Vista inicial; volta a ela quando a região muda. Enquanto a pessoa não
  // mexer, acompanha o tamanho do mapa.
  const onResize = useEffectEvent(() => {
    // Durante uma viagem da câmara, ela própria acompanha o tamanho a cada fotograma.
    if (frame.current === null && (!view.current || !touched.current)) view.current = homeView();
    // Sempre: o desvio da imagem (lift) depende do tamanho.
    apply();
  });
  useEffect(() => onResize(), [size.width, size.height]);

  // A entrada: ao abrir (e ao mudar de região), a câmara parte de cima, mais
  // longe e rodada, e desce até à vista inicial; depois fica quieta.
  // Dois casos que não são "abrir":
  // - o bloco muda de tamanho com a cena à vista (chegam dados novos com outro
  //   sismo mais fundo): ajusta-se com uma viagem curta, sem voltar ao topo;
  // - a página volta a aparecer (o Next guarda escondidas as páginas já
  //   visitadas e mostra-as outra vez ao regressar): o efeito corre de novo
  //   com o mesmo bloco, e aí é uma entrada como as outras.
  const enteredKey = useRef<string | null>(null);
  const lastLayout = useRef<{ home: Vec3; radius: number } | null>(null);
  const onLayout = useEffectEvent(() => {
    const layoutChanged =
      lastLayout.current !== null &&
      (lastLayout.current.home !== home || lastLayout.current.radius !== radius);
    lastLayout.current = { home, radius };
    if (enteredKey.current === entryKey && layoutChanged) {
      if (!touched.current) animateTo(homeView(), cameraDuration());
      return;
    }
    enteredKey.current = entryKey;
    touched.current = false;
    const h = homeView();
    if (prefersReducedMotion()) {
      view.current = h;
      apply();
      onMove(0);
      return;
    }
    view.current = entryView(h);
    apply();
    animateTo(h, ENTRY_MS, easeInOut);
  });
  useEffect(() => onLayout(), [home, radius, entryKey]);

  // Escolher um sismo leva a câmara até ele; tirar a seleção volta à vista geral.
  const hadFocus = useRef(false);
  const onFocus = useEffectEvent(() => {
    if (focusPoint) {
      hadFocus.current = true;
      lift.current = FOCUS_LIFT;
      touched.current = true;
      animateTo(focusView(focusPoint, radius), cameraDuration());
    } else if (hadFocus.current) {
      hadFocus.current = false;
      lift.current = 0;
      const h = homeView();
      animateTo({ target: h.target, distance: h.distance }, cameraDuration());
    }
  });
  useEffect(() => onFocus(), [focusPoint]);

  // A cada render: os comandos usam sempre o raio e o alvo atuais.
  useEffect(() => {
    apiRef.current = {
      orbit(dAzimuth, dPolar) {
        stop();
        touched.current = true;
        view.current = orbitView(view.current ?? homeView(), dAzimuth, dPolar);
        apply();
      },
      zoom(factor) {
        stop();
        touched.current = true;
        view.current = zoomView(view.current ?? homeView(), factor, radius);
        apply();
      },
      reset(duration) {
        touched.current = false;
        animateTo(homeView(), duration);
      },
    };
  });
  // Só ao desmontar: o efeito de cima corre a cada render, e um render a meio
  // de uma viagem (chegam os contornos dos distritos, o rato passa por um
  // sismo) não a pode cortar.
  useEffect(
    () => () => {
      cancelFrame(frame);
      apiRef.current = null;
    },
    [apiRef],
  );

  return null;
}
