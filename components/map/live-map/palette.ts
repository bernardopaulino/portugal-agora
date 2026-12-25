import { riskColors } from "@/components/cards/fire-risk";
import { mapColors } from "@/components/status/severity";
import type { MapPalette } from "@/lib/map/paint";

/**
 * As cores do mapa MapLibre em cada tema (as camadas estão em lib/map/overlay-layers.ts).
 * A chuva é uma só cor, do mais apagado ao que mais se destaca do fundo: mais
 * escura no tema claro, mais clara no escuro. Nunca amarelo, laranja nem
 * vermelho, que neste site são os níveis dos avisos.
 */
export const mapPalette: Record<"light" | "dark", MapPalette> = {
  light: {
    levels: mapColors.light,
    risk: riskColors,
    casing: "#ffffff",
    ink: "#0d2b3a",
    districtLine: "#44596a",
    mask: "#eef2f5",
    selection: "#185f8c",
    observed: "#185f8c",
    sea: "#0e6f7a",
    rain: { 1: "#257de0", 2: "#1757ac", 3: "#0e3d7e", 4: "#06182f" },
    fireNone: "#7c8b94",
    hillshade: { exaggeration: 0.3, shadow: "#3d5262", highlight: "#ffffff", accent: "#3d5262" },
  },
  dark: {
    levels: mapColors.dark,
    risk: riskColors,
    casing: "#0b1a23",
    ink: "#e3ecf0",
    districtLine: "#a3b5bf",
    mask: "#06121d",
    selection: "#7bc4ee",
    observed: "#7bc4ee",
    sea: "#4fb3bf",
    placeNames: "#b9c6cf",
    rain: { 1: "#2370cd", 2: "#519ced", 3: "#9dc8f7", 4: "#f0f7ff" },
    fireNone: "#8d9ba3",
    hillshade: { exaggeration: 0.4, shadow: "#000000", highlight: "#3a5168", accent: "#000000" },
  },
};
