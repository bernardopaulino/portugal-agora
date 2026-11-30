/*
 * A câmara da vista "Profundidade" dos sismos: uma órbita à volta de um
 * alvo, com limites (nunca por baixo nem de pernas para o ar), e o que as
 * teclas, os botões e os gestos lhe fazem. Só números: ângulos em
 * radianos, distâncias em km da cena; o three fica nos componentes.
 */

/** Um ponto da cena: x para leste, y para cima, z para sul. */
export type Vec3 = [number, number, number];

const DEG2RAD = Math.PI / 180;
/** Graus → radianos (a mesma conta do three, para dar os mesmos ângulos). */
export const degToRad = (degrees: number) => degrees * DEG2RAD;

const lerp = (from: number, to: number, k: number) => (1 - k) * from + k * to;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export const FOV = 35;
export const POLAR_MIN = degToRad(8);
export const POLAR_MAX = degToRad(80);
export const ROTATE_STEP = degToRad(15);
export const TILT_STEP = degToRad(8);
export const ZOOM_STEP = 1.25;
const DEFAULT_AZIMUTH = degToRad(-20);
const DEFAULT_POLAR = degToRad(55);

/** A entrada da cena: a câmara desce de cima até à vista inicial. */
export const ENTRY_MS = 1800;
/** Com um sismo escolhido, a imagem sobe: o painel de detalhe ocupa o fundo do mapa. */
export const FOCUS_LIFT = 0.2;

export const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export interface View {
  target: Vec3;
  distance: number;
  azimuth: number;
  polar: number;
}

/** Distância a que a esfera do bloco (raio `radius`) cabe inteira no ecrã. */
export function fitDistance(radius: number, width: number, height: number): number {
  const aspect = width / Math.max(1, height);
  const vfov = degToRad(FOV);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
  return (radius / Math.sin(Math.min(vfov, hfov) / 2)) * 1.02;
}

/** A vista inicial: o bloco inteiro, de lado e um pouco de cima. */
export function homeView(home: Vec3, radius: number, width: number, height: number): View {
  return {
    target: [...home],
    distance: fitDistance(radius, width, height),
    azimuth: DEFAULT_AZIMUTH,
    polar: DEFAULT_POLAR,
  };
}

/** Onde começa a entrada: de cima, mais longe e rodada. */
export function entryView(home: View): View {
  return {
    ...home,
    distance: home.distance * 1.7,
    azimuth: home.azimuth + degToRad(50),
    polar: POLAR_MIN,
  };
}

/** A vista de um sismo escolhido: mais perto, com ele ao centro. */
export function focusView(target: Vec3, radius: number): Pick<View, "target" | "distance"> {
  return { target, distance: radius * 0.9 };
}

/** O ponto `k` (0 a 1) do caminho entre duas vistas. */
export function lerpView(from: View, to: View, k: number): View {
  const [x, y, z] = from.target;
  return {
    target: [x + (to.target[0] - x) * k, y + (to.target[1] - y) * k, z + (to.target[2] - z) * k],
    distance: lerp(from.distance, to.distance, k),
    azimuth: lerp(from.azimuth, to.azimuth, k),
    polar: lerp(from.polar, to.polar, k),
  };
}

export function orbitView(view: View, dAzimuth: number, dPolar: number): View {
  return {
    ...view,
    azimuth: view.azimuth + dAzimuth,
    polar: clamp(view.polar + dPolar, POLAR_MIN, POLAR_MAX),
  };
}

/** Afasta (factor > 1) ou aproxima, entre 0,15 e 4 vezes o raio do bloco. */
export function zoomView(view: View, factor: number, radius: number): View {
  return { ...view, distance: clamp(view.distance * factor, radius * 0.15, radius * 4) };
}

/** Onde fica a câmara para uma vista. */
export function cameraPosition(view: View, radius: number): Vec3 {
  const { target, distance, azimuth, polar } = view;
  const s = Math.sin(polar);
  return [
    target[0] + distance * s * Math.sin(azimuth),
    // Nunca abaixo do nível do mar.
    Math.max(radius * 0.02, target[1] + distance * Math.cos(polar)),
    target[2] + distance * s * Math.cos(azimuth),
  ];
}

/** Planos de corte da câmara, à escala do bloco. */
export function cameraClip(radius: number): { near: number; far: number } {
  return { near: radius / 200, far: radius * 20 };
}

/** O que um botão ou uma tecla pede à câmara. */
export type CameraAction =
  | { type: "orbit"; azimuth: number; polar: number }
  | { type: "zoom"; factor: number }
  | { type: "reset" };

export const cameraActions = {
  zoomIn: { type: "zoom", factor: 1 / ZOOM_STEP },
  zoomOut: { type: "zoom", factor: ZOOM_STEP },
  rotateLeft: { type: "orbit", azimuth: ROTATE_STEP, polar: 0 },
  rotateRight: { type: "orbit", azimuth: -ROTATE_STEP, polar: 0 },
  tiltMore: { type: "orbit", azimuth: 0, polar: TILT_STEP },
  tiltLess: { type: "orbit", azimuth: 0, polar: -TILT_STEP },
  reset: { type: "reset" },
} as const satisfies Record<string, CameraAction>;

const keyActions = new Map<string, CameraAction>([
  ["ArrowLeft", cameraActions.rotateLeft],
  ["ArrowRight", cameraActions.rotateRight],
  ["ArrowUp", cameraActions.tiltMore],
  ["ArrowDown", cameraActions.tiltLess],
  ["+", cameraActions.zoomIn],
  ["=", cameraActions.zoomIn],
  ["-", cameraActions.zoomOut],
  ["_", cameraActions.zoomOut],
]);

/** A ação de uma tecla; com Alt, Ctrl ou ⌘ é um atalho do browser, não da câmara. */
export function keyAction(key: {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}): CameraAction | null {
  const action = keyActions.get(key.key);
  if (!action || key.altKey || key.ctrlKey || key.metaKey) return null;
  return action;
}

/**
 * Arrastar orbita: com o rato nos dois eixos; com o dedo só na horizontal
 * (na vertical a página desce). Devolve [azimute, inclinação].
 */
export function dragOrbit(dx: number, dy: number, pointerType: string): [number, number] {
  return pointerType === "mouse" ? [-dx * 0.006, -dy * 0.005] : [-dx * 0.006, 0];
}

/** Dois dedos a subir ou a descer inclinam a câmara. */
export const pinchTilt = (dy: number) => (-dy * 0.004) / 2;

/** Roda do rato (com Ctrl/⌘) → fator de zoom. */
export const wheelZoom = (deltaY: number) => Math.exp(deltaY * 0.002);
