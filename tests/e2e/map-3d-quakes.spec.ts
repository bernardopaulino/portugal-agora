import { expect, test } from "@playwright/test";

import { consoleErrors } from "./helpers";
import { choose, depthScene, legend, liveMap, withTestQuakes } from "./map-3d-helpers";

/*
 * Os sismos em profundidade (three): a entrada, "Ver no mapa", o regresso
 * ao 2D e os dados novos.
 */

// O service worker do PWA responderia a /api/state antes do page.route dos sismos de teste.
test.use({ serviceWorkers: "block" });

test("sismos em profundidade: entrada, ver no mapa e voltar ao 2D", async ({ page }) => {
  const errors = consoleErrors(page);
  await withTestQuakes(page);
  // Os contornos dos distritos chegam a meio da entrada da câmara: o render que
  // isso provoca não pode cortar a viagem (cortava, e a câmara ficava a meio).
  await page.route("**/geo/distritos.json", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    await route.continue();
  });
  await page.goto("/sismos");
  // Pelo id: os dados reais do IPMA também podem ter um sismo "a oeste de Cascais".
  const row = page.locator("#sismo-teste-cascais");
  await expect(row).toBeVisible();
  await expect(page.locator("#sismo-teste-loule")).toContainText("profundidade não indicada");

  const scene = depthScene(page);
  await expect(scene.locator("canvas")).toBeVisible();
  // A entrada: a câmara desce de cima durante 1,8 s.
  await expect(scene).toHaveAttribute("data-camera-duration", "1800");
  await expect(scene).toHaveAttribute("data-camera-arrived", "true", { timeout: 5000 });
  await expect(scene).toHaveAttribute("aria-label", /\d+ sismos?; o mais profundo a \d+ km\./);
  await expect(legend(page)).toContainText("Profundidade exagerada 3×.");
  await expect(legend(page)).toContainText("ficam à superfície, com contorno tracejado");
  await expect(page.getByText("Nível do mar", { exact: true })).toBeAttached();
  await expect(liveMap(page)).toHaveCount(0);

  // "Ver no mapa" seleciona o sismo na vista 3D: a câmara vai até ele e abre o painel.
  await row.getByRole("button", { name: "Ver no mapa" }).click();
  await expect(row.getByRole("button", { name: "Ver no mapa" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const panel = page.locator("#mapa").getByText("a 24 km de profundidade");
  await expect(panel).toBeVisible();
  await expect(scene).toHaveAttribute("data-camera-duration", "600");
  await expect(scene).toHaveAttribute("data-camera-arrived", "true", { timeout: 5000 });

  // O teclado roda e aproxima, sem sair da página.
  await scene.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("+");
  await page.getByRole("button", { name: "Repor vista" }).click();

  // "Mapa" volta ao 2D, com a mesma seleção.
  await choose(page, "Mapa");
  await expect(depthScene(page)).toHaveCount(0);
  await expect(liveMap(page)).toBeVisible();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect(panel).toBeVisible();
  await expect(legend(page)).not.toContainText("exagerada");

  expect(errors).toEqual([]);
});

test("dados novos não repetem a entrada da câmara dos sismos", async ({ page }) => {
  // O primeiro estado faz a entrada da câmara; a renovação seguinte traz um
  // sismo mais fundo: o bloco cresce e a câmara ajusta-se com uma viagem
  // curta, sem voltar ao topo.
  let calls = 0;
  await page.route("**/api/state", async (route) => {
    calls += 1;
    if (calls === 1) return route.continue();
    const state = await (await route.fetch()).json();
    // Um sismo mais fundo do que qualquer um real, dentro do bloco do continente.
    state.earthquakes.data = [
      ...(state.earthquakes.data ?? []),
      {
        kind: "earthquake",
        id: "sismo-teste-fundo",
        title: "Sismo de teste",
        severity: "none",
        magnitude: 2.5,
        depthKm: 150,
        felt: false,
        occurredAt: state.generatedAt,
        coordinates: [-9.6, 38.65],
        place: { district: "lisboa", region: "continente", label: "a oeste de Cascais" },
      },
    ];
    await route.fulfill({ json: state });
  });
  await page.goto("/sismos");
  await expect(depthScene(page)).toHaveAttribute("data-camera-duration", "1800");
  // O SWR volta a pedir o estado quando a janela ganha o foco (no máximo de 5 em 5 s).
  await page.waitForTimeout(5500);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(depthScene(page)).toHaveAttribute("data-camera-duration", "600", {
    timeout: 10_000,
  });
});

test("sismos em 3D numa página de distrito", async ({ page }) => {
  const errors = consoleErrors(page);
  await withTestQuakes(page);
  await page.goto("/lisboa/sismos");
  // O bloco é o do distrito, não o do continente inteiro.
  await expect(depthScene(page)).toHaveAttribute("aria-label", /Lisboa: \d+ sismos?/);
  await expect(page.getByRole("link", { name: "Saltar o mapa" })).toBeAttached();
  expect(errors).toEqual([]);
});
