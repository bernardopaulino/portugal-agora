/** Cores da cena por tema (as dos níveis vêm de mapColors, como no 2D). */
export const palettes = {
  light: {
    sea: "#5d9fd0",
    seaOpacity: 0.28,
    line: "#44596a",
    lineSoft: "#7d8f9e",
    focus: "#0d2b3a",
    ink: "#0a1d2e",
    accent: "#0b5cad",
  },
  dark: {
    sea: "#3a7fbf",
    seaOpacity: 0.3,
    line: "#a3b5bf",
    lineSoft: "#6f8594",
    focus: "#e3ecf0",
    ink: "#e3ecf0",
    accent: "#7fc7ff",
  },
} as const;

export type Palette = (typeof palettes)[keyof typeof palettes];
