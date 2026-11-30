import type { Page } from "@playwright/test";

/*
 * O que os testes da vista 3D (map-3d-*.spec.ts) partilham: os sismos de
 * teste e os localizadores da cena, do mapa e da legenda.
 */

export const RELIEF = /^https:\/\/tiles\.mapterhorn\.com\//;

/**
 * Junta dois sismos conhecidos ao estado que o browser pede (/api/state):
 * um sentido a 24 km de profundidade junto a Cascais e outro sem
 * profundidade indicada junto a Loulé. Assim o teste não depende de
 * haver sismos reais esta semana.
 */
export async function withTestQuakes(page: Page) {
  await page.route("**/api/state", async (route) => {
    const response = await route.fetch();
    const state = await response.json();
    const occurredAt = new Date(Date.parse(state.generatedAt) - 3_600_000).toISOString();
    const quake = (props: Record<string, unknown>) => ({
      kind: "earthquake",
      title: "Sismo de teste",
      felt: false,
      occurredAt,
      ...props,
    });
    const quakes = [
      quake({
        id: "sismo-teste-cascais",
        severity: "yellow",
        magnitude: 3.8,
        depthKm: 24,
        felt: true,
        coordinates: [-9.6, 38.65],
        place: { district: "lisboa", region: "continente", label: "a oeste de Cascais" },
      }),
      quake({
        id: "sismo-teste-loule",
        severity: "none",
        magnitude: 2.1,
        depthKm: null,
        coordinates: [-8.02, 37.2],
        place: { district: "faro", region: "continente", label: "a norte de Loulé" },
      }),
    ];
    state.earthquakes = {
      ...state.earthquakes,
      data: [...quakes, ...(state.earthquakes.data ?? [])],
    };
    await route.fulfill({ response, json: state });
  });
}

export const view = (page: Page) => page.getByRole("radiogroup", { name: "Vista do mapa" });
export const choose = (page: Page, name: "Mapa" | "3D") =>
  view(page).getByRole("radio", { name, exact: true }).click();
export const depthScene = (page: Page) => page.getByRole("img", { name: /Vista 3D dos sismos/ });
export const liveMap = (page: Page) => page.getByRole("region", { name: /Mapa interativo/ });
export const legend = (page: Page) => page.getByTestId("map-legend");
export const sceneLayer = (page: Page) => page.locator("[data-scene-ready]").first();
export const sceneFrames = (page: Page) => page.locator("[data-scene-frame]");

/** O three minificado ainda traz o nome nas mensagens de erro do WebGLRenderer. */
export const isThree = (code: string) => code.includes("THREE.WebGLRenderer");
