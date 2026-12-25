import type { Dictionary } from "@/lib/i18n/dictionaries";

/** O mapa base de cada tema (OpenFreeMap, sem chave). */
export const BASE_STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
} as const;

/**
 * Camadas de escudos de estrada do estilo com filtros inválidos: nunca
 * desenham nada e só enchem a consola de avisos.
 */
export const BROKEN_STYLE_LAYERS = [
  "highway-shield-non-us",
  "highway-shield-us-interstate",
  "road_shield_us",
];

/** Textos dos controlos do MapLibre no idioma da página. */
export function mapLocale(t: Dictionary) {
  return {
    "NavigationControl.ZoomIn": t.map.zoomIn,
    "NavigationControl.ZoomOut": t.map.zoomOut,
    "NavigationControl.ResetBearing": t.map.resetBearing,
    "AttributionControl.ToggleAttribution": t.map.attribution,
    "CooperativeGesturesHandler.WindowsHelpText": t.map.ctrlScroll,
    "CooperativeGesturesHandler.MacHelpText": t.map.cmdScroll,
    "CooperativeGesturesHandler.MobileHelpText": t.map.twoFingers,
  };
}

// O estilo do OpenFreeMap já credita OpenFreeMap, OpenMapTiles e OpenStreetMap.
export const boundariesAttribution = (t: Dictionary) =>
  `${t.map.boundaries} © <a href="https://www.dgterritorio.gov.pt" target="_blank" rel="noopener">DGT</a> (CAOP 2025)`;

export const reliefAttribution = (t: Dictionary) =>
  `${t.view3d.relief} <a href="https://mapterhorn.com/attribution" target="_blank" rel="noopener">© Mapterhorn</a>`;

/** O RainViewer pede uma ligação junto de qualquer mapa com as imagens dele. */
export const radarAttribution = (t: Dictionary) =>
  `${t.map.layers.radar} <a href="https://www.rainviewer.com" target="_blank" rel="noopener">© RainViewer</a>`;

/**
 * A primeira camada de nomes a seguir à última estrada ou fronteira do mapa
 * base. A primeira de todas não serve: no estilo escuro, a dos nomes das águas
 * vem antes das estradas, e as nossas áreas ficavam riscadas por elas.
 */
export function firstNameLayer(
  layers: readonly { id: string; type: string; source?: string }[],
): string | undefined {
  // Só as do mapa base: as do site têm outras fontes.
  const base = layers.filter((l) => l.source === "openmaptiles");
  return base[base.findLastIndex((l) => l.type !== "symbol") + 1]?.id;
}

/**
 * Este "text-field" de uma camada do estilo usa o nome em inglês? (Os estilos
 * do OpenFreeMap mostram nomes em inglês; preferimos o nome em português.)
 */
export function usesEnglishName(textField: unknown): boolean {
  return Boolean(textField) && JSON.stringify(textField).includes("name_en");
}
