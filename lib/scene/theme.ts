/** As cores e luzes da cena em cada tema. */
export interface SceneTheme {
  bg: string;
  ground: string;
  grid: string;
  gridOpacity: number;
  edge: string;
  edgeOpacity: number;
  dim: string;
  accent: string;
  frame: string;
  sky: string;
  soil: string;
  /** Intensidade da luz do céu (hemisférica). */
  hemisphere: number;
  /** Intensidade da luz direta. */
  sun: number;
  /** Quanto o topo dos distritos brilha com a própria cor. */
  emissive: number;
}

export const SCENE_THEMES: Record<"light" | "dark", SceneTheme> = {
  dark: {
    bg: "#05080f",
    ground: "#070d18",
    grid: "#6fe3ff",
    gridOpacity: 0.07,
    edge: "#ffffff",
    edgeOpacity: 0.55,
    dim: "#1c2b40",
    accent: "#6fe3ff",
    frame: "#6fe3ff",
    sky: "#9cc7ff",
    soil: "#05080f",
    hemisphere: 1.35,
    sun: 2.2,
    emissive: 0.38,
  },
  light: {
    bg: "#eaf0f7",
    ground: "#e2e9f2",
    grid: "#0060c7",
    gridOpacity: 0.06,
    edge: "#ffffff",
    edgeOpacity: 0.85,
    dim: "#c9d6e5",
    accent: "#0060c7",
    frame: "#0060c7",
    sky: "#ffffff",
    soil: "#c3cfdd",
    hemisphere: 1.6,
    sun: 1.6,
    emissive: 0.08,
  },
};
