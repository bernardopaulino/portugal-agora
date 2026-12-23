import {
  FOCUS_SUBJECT,
  FOV,
  SHOTS,
  SUBJECTS,
  type Frame,
  type Frames,
  type SceneKey,
  type Shot,
  type Side,
  type Subject,
  type Weights,
} from "./shots";

/*
 * As contas da câmara da cena: que vista corresponde às secções visíveis,
 * como a câmara se aproxima dela e onde fica no espaço. Números simples,
 * sem three, para se poderem testar.
 */

/** O mesmo fator que o THREE.MathUtils.degToRad, para dar os mesmos números. */
const DEG2RAD = Math.PI / 180;
export const degToRad = (degrees: number) => degrees * DEG2RAD;

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const SHOT_KEYS = ["x", "y", "distance", "tilt", "turn", "fy", "fx"] as const;

/** Sem espaço medido, o mapa fica um pouco acima do meio, em meio ecrã. */
const DEFAULT_FRAME: Frame = { c: 0.45, b: 0.5 };

/**
 * A vista que põe o assunto dentro do espaço: longe o bastante para caber
 * na largura do ecrã e na altura do espaço, com o alvo no centro do espaço.
 * Quando o espaço sai do ecrã, o alvo fica no alto (fy ≥ 0.2) e o painel
 * passa por cima.
 */
export function frameShot(s: Subject, frame: Frame | undefined, aspect: number): Shot {
  const f = frame ?? DEFAULT_FRAME;
  const tan = Math.tan(degToRad(FOV / 2));
  const b = clamp(f.b, 0.2, 0.6);
  const byWidth = s.w / 2 / (tan * aspect);
  const byHeight = (s.h * Math.cos(degToRad(s.tilt))) / 2 / (tan * b);
  return {
    x: s.x,
    y: s.y,
    distance: Math.max(byWidth, byHeight) * 1.1,
    tilt: s.tilt,
    turn: s.turn,
    fy: clamp(f.c, 0.2, 0.75),
    fx: 0.5,
  };
}

/** A média das vistas, cada uma com o seu peso. */
export function mix(parts: [Shot, number][]): Shot {
  const s: Shot = { x: 0, y: 0, distance: 0, tilt: 0, turn: 0, fy: 0, fx: 0 };
  for (const [shot, w] of parts) for (const key of SHOT_KEYS) s[key] += shot[key] * w;
  return s;
}

const entries = (weights: Weights) => Object.entries(weights) as [SceneKey, number][];

/** Ecrãs largos: o painel fica à esquerda e o assunto à direita do centro. */
function wideShot(key: SceneKey, wide: boolean): Shot {
  const s = { ...SHOTS[key], fy: 0.5, fx: 0.5 };
  // Largo mas ao alto (um tablet grande ao alto): o mapa vai ao centro e afasta-se.
  return wide ? s : { ...s, x: s.x + 150, distance: s.distance * 1.55 };
}

/**
 * A primeira vista em ecrãs largos: o país inteiro, com as caixas das ilhas,
 * no espaço livre ao lado do painel (que as tapava). Nunca mais perto do que
 * a vista normal; afasta-se só o que for preciso para caber na largura.
 */
export function besideShot({ left, right }: Side, aspect: number): Shot {
  const { x, w } = SUBJECTS.hero;
  const width = Math.max(0.2, right - left);
  const byWidth = w / 2 / (Math.tan(degToRad(FOV / 2)) * aspect * width);
  return {
    ...SHOTS.hero,
    x,
    distance: Math.max(SHOTS.hero.distance, byWidth * 1.1),
    fy: 0.5,
    fx: (left + right) / 2,
  };
}

/** Ecrãs largos: a média das vistas; a primeira usa o espaço ao lado do painel, quando medido. */
export function blendShots(weights: Weights, wide: boolean, beside?: Shot): Shot {
  return mix(
    entries(weights).map(([k, w]) => [k === "hero" && beside ? beside : wideShot(k, wide), w]),
  );
}

/** Ecrãs estreitos: cada assunto enquadrado no espaço da sua secção. */
export function narrowShots(weights: Weights, frames: Frames, aspect: number): Shot {
  return mix(entries(weights).map(([k, w]) => [frameShot(SUBJECTS[k], frames[k], aspect), w]));
}

/** Página de um distrito: a vista que vai até ao ponto do distrito. */
export function focusShot(
  [x, y]: [number, number],
  {
    narrow,
    wide,
    frame,
    aspect,
  }: { narrow: boolean; wide: boolean; frame?: Frame; aspect: number },
): Shot {
  if (narrow) return frameShot({ x, y, ...FOCUS_SUBJECT }, frame, aspect);
  return {
    x: x - (wide ? 120 : 0),
    y: y - 60,
    distance: wide ? 900 : 1300,
    tilt: FOCUS_SUBJECT.tilt,
    turn: FOCUS_SUBJECT.turn,
    fy: 0.5,
    fx: 0.5,
  };
}

/**
 * Ecrãs largos: o cabeçalho fica fixo no topo; o país centra-se no que sobra
 * por baixo dele e afasta-se um pouco, para o norte não ficar tapado.
 */
export function belowHeader(goal: Shot, headerBottom: number, height: number): Shot {
  const covered = clamp(headerBottom / height, 0, 0.4);
  return { ...goal, fy: 0.5 + covered / 2, distance: goal.distance * (1 + covered / 2) };
}

/** Onde acaba um espaço, em fração da altura do ecrã (sem espaço, no fundo). */
const frameBottom = (f?: Frame) => (f ? f.c + f.b / 2 : 1);

/**
 * Ecrãs estreitos: até onde vai o espaço do mapa (as etiquetas das ilhas não
 * descem para baixo dos painéis). Nos largos não há limite.
 */
export function mapBandBottom({
  narrow,
  focused,
  focusFrame,
  shown,
  frames,
}: {
  narrow: boolean;
  focused: boolean;
  focusFrame?: Frame;
  shown: Weights;
  frames: Frames;
}): number {
  if (!narrow) return Infinity;
  if (focused) return frameBottom(focusFrame);
  return entries(shown).reduce((s, [key, w]) => s + w * frameBottom(frames[key]), 0);
}

/** A entrada: a câmara parte de cima e de longe, e desce até à primeira vista. */
export function introShot(goal: Shot, reduced: boolean): Shot {
  return reduced
    ? { ...goal }
    : { ...goal, distance: goal.distance * 1.9, tilt: 6, turn: goal.turn - 40 };
}

/** Abaixo destas diferenças a câmara já chegou (e a cena deixa de desenhar). */
const SETTLED: Record<(typeof SHOT_KEYS)[number], number> = {
  x: 0.02,
  y: 0.02,
  distance: 0.5,
  tilt: 0.02,
  turn: 0.02,
  fy: 0.0005,
  fx: 0.0005,
};

/**
 * Aproxima a câmara (c) da vista pretendida, uma fração k do caminho (a
 * distância e a inclinação um pouco mais devagar). Diz se ainda se move.
 */
export function approachShot(c: Shot, goal: Shot, k: number): boolean {
  let moving = false;
  for (const key of SHOT_KEYS) {
    const d = goal[key] - c[key];
    if (Math.abs(d) > SETTLED[key]) moving = true;
    c[key] += d * (key === "distance" || key === "tilt" ? k * 0.85 : k);
  }
  return moving;
}

/** O rato, de -1 a 1 em cada eixo (x, y), e a posição suavizada que a câmara segue (sx, sy). */
export interface Pointer {
  x: number;
  y: number;
  sx: number;
  sy: number;
}

/** Aproxima a posição suavizada do rato da real. Diz se ainda se move. */
export function smoothPointer(p: Pointer, k: number): boolean {
  p.sx += (p.x - p.sx) * k;
  p.sy += (p.y - p.sy) * k;
  return Math.abs(p.x - p.sx) + Math.abs(p.y - p.sy) > 0.002;
}

/** Onde fica a câmara: à volta do alvo, com um leve paralaxe ao rato. */
export function orbitPosition(c: Shot, sx: number, sy: number): [number, number, number] {
  const tilt = degToRad(c.tilt + sy * 3);
  const turn = degToRad(c.turn + sx * 5);
  return [
    c.x + c.distance * Math.sin(tilt) * Math.sin(turn),
    c.y - c.distance * Math.sin(tilt) * Math.cos(turn),
    c.distance * Math.cos(tilt),
  ];
}

/** Quanto deslocar a imagem (em px) para o alvo ficar nessa fração (fx ou fy) do ecrã. */
export const lensShift = (fraction: number, size: number) => (0.5 - fraction) * size;

/** O nevoeiro: começa e acaba a estas distâncias da câmara. */
export const FOG_NEAR = 1400;
export const FOG_FAR = 5200;

/**
 * De mais longe, o nevoeiro recua para o país não se apagar: em ecrãs
 * estreitos sempre, nos largos conforme o peso da primeira vista (0 a 1).
 */
export const fogScale = (recede: number, distance: number) =>
  1 + recede * Math.max(0, distance / 1900 - 1);
