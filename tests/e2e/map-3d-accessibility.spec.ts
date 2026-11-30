import { expect, test } from "@playwright/test";

import { expectAccessible } from "./helpers";
import { choose, depthScene, legend, liveMap, sceneLayer, withTestQuakes } from "./map-3d-helpers";

// Auditoria de acessibilidade das páginas com 3D, nos dois temas.

// O service worker do PWA responderia a /api/state antes do page.route dos sismos de teste.
test.use({ serviceWorkers: "block" });

for (const theme of ["dark", "light"] as const) {
  test(`acessibilidade nas páginas com 3D, tema ${theme === "light" ? "claro" : "escuro"}`, async ({
    page,
  }) => {
    await page.addInitScript((t) => localStorage.setItem("pa:tema", t), theme);
    await withTestQuakes(page);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(sceneLayer(page)).toHaveAttribute("data-scene-ready", "on");
    await expectAccessible(page);
    for (const path of ["/sismos", "/incendios", "/risco"]) {
      await page.goto(path);
      await expect(legend(page)).toContainText(/exagerad|repete a classe/);
      if (path === "/sismos") await expect(depthScene(page).locator("canvas")).toBeVisible();
      await expectAccessible(page);
      await choose(page, "Mapa");
      await expect(liveMap(page)).toBeVisible();
      await expectAccessible(page);
    }
  });
}
