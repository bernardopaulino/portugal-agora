/*
 * As vistas da câmara da cena de Portugal: uma por secção da página
 * (marcada com data-scene). Só dados; as contas estão em camera.ts.
 */

export type SceneKey = "hero" | "avisos" | "incendios" | "sismos" | "risco" | "ar" | "distritos";

/** Uma vista da câmara: alvo (no plano do mapa), distância e ângulos. */
export interface View {
  x: number;
  y: number;
  distance: number;
  /** Inclinação a partir da vertical, em graus. */
  tilt: number;
  /** Rotação à volta do alvo, em graus (0 = de sul para norte). */
  turn: number;
}

export interface Shot extends View {
  /** Altura do ecrã (0 em cima, 1 em baixo) onde fica o alvo. */
  fy: number;
  /** Largura do ecrã (0 à esquerda, 1 à direita) onde fica o alvo. */
  fx: number;
}

/** O que cada secção mostra em ecrãs estreitos: centro e tamanho (w × h) no mundo da cena. */
export interface Subject {
  x: number;
  y: number;
  w: number;
  h: number;
  tilt: number;
  turn: number;
}

/** Um espaço para o mapa, em fração da altura do ecrã: centro (c) e altura (b). */
export interface Frame {
  c: number;
  b: number;
}

/** O espaço livre ao lado do painel, em fração da largura do ecrã. */
export interface Side {
  left: number;
  right: number;
}

/** Quanto pesa cada secção visível (somam 1). */
export type Weights = Partial<Record<SceneKey, number>>;
/** O espaço para o mapa de cada secção, quando o tem. */
export type Frames = Partial<Record<SceneKey, Frame>>;

/** Abaixo desta largura os painéis não ficam ao lado do mapa (o lg do Tailwind). */
export const NARROW_MAX = 1024;
/** Campo de visão vertical da câmara, em graus. */
export const FOV = 32;

/** As vistas de cada secção, em unidades do mapa (o viewBox do boletim, centrado). */
export const SHOTS: Record<SceneKey, View> = {
  hero: { x: 0, y: -20, distance: 1700, tilt: 42, turn: -8 },
  avisos: { x: -10, y: 60, distance: 1250, tilt: 50, turn: 10 },
  incendios: { x: 20, y: 270, distance: 950, tilt: 56, turn: 20 },
  sismos: { x: -470, y: 60, distance: 1050, tilt: 56, turn: -22 },
  risco: { x: -10, y: 0, distance: 1350, tilt: 28, turn: 4 },
  ar: { x: -20, y: -20, distance: 1400, tilt: 30, turn: -6 },
  distritos: { x: 60, y: 0, distance: 2200, tilt: 18, turn: 0 },
};

/*
 * Mundo da cena: o continente vai de x ≈ -75 a 400 e de y ≈ -480 a 480;
 * a caixa dos Açores está centrada em (-260, 40) e a da Madeira em (-245, -310).
 */
export const SUBJECTS: Record<SceneKey, Subject> = {
  hero: { x: -10, y: 0, w: 860, h: 1000, tilt: 36, turn: -6 },
  avisos: { x: 160, y: 10, w: 500, h: 980, tilt: 44, turn: 8 },
  incendios: { x: 170, y: 250, w: 580, h: 520, tilt: 50, turn: 16 },
  sismos: { x: -250, y: 50, w: 440, h: 380, tilt: 50, turn: -18 },
  risco: { x: 160, y: 0, w: 500, h: 980, tilt: 26, turn: 4 },
  ar: { x: 160, y: 0, w: 500, h: 980, tilt: 30, turn: -6 },
  distritos: { x: -10, y: 0, w: 860, h: 1000, tilt: 18, turn: 0 },
};

/** Página de um distrito: o tamanho e os ângulos do distrito em foco, em ecrãs estreitos. */
export const FOCUS_SUBJECT = { w: 380, h: 420, tilt: 48, turn: -12 } as const;
