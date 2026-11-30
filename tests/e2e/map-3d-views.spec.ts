import { expect, test } from "@playwright/test";

import { consoleErrors } from "./helpers";
import { RELIEF, choose, legend, liveMap, view } from "./map-3d-helpers";

/*
 * A vista 3D opcional dos mapas de tema: que mapas abrem nela, a entrada
 * da câmara ao mudar de distrito, o relevo dos incêndios e a altura do risco.
 */

// O service worker do PWA responderia a /api/state antes do page.route dos sismos de teste.
test.use({ serviceWorkers: "block" });

test("os mapas com vista 3D abrem nela; avisos e qualidade do ar ficam em 2D", async ({ page }) => {
  for (const path of ["/lisboa/sismos", "/sismos", "/incendios", "/risco"]) {
    await page.goto(path);
    await expect(view(page).getByRole("radio", { name: "3D", exact: true })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await expect(view(page).getByRole("radio", { name: "Mapa" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  }
  // Na qualidade do ar, só 2D.
  await page.getByRole("radio", { name: "Qualidade do ar", exact: true }).click();
  await expect(view(page)).toHaveCount(0);

  for (const path of ["/avisos", "/lisboa/avisos"]) {
    await page.goto(path);
    await expect(page.locator("#mapa")).toBeVisible();
    await expect(view(page)).toHaveCount(0);
  }
});

test("mudar de distrito no mesmo tema volta a inclinar o mapa 3D", async ({ page }) => {
  // O Next reaproveitava o mapa do distrito anterior (ou reconstruía-o ao voltar
  // a uma página já vista): o mapa ficava plano, sem a entrada, e com os
  // contornos do distrito antigo. Cada distrito tem agora a sua vista.
  const pick = async (district: string) => {
    await page.locator("select:visible").selectOption(district);
    await expect(page).toHaveURL(new RegExp(`/${district}/risco$`));
  };
  await page.goto("/lisboa/risco");
  await expect(liveMap(page)).toHaveAttribute("data-pitch", "55", { timeout: 20_000 });
  for (const district of ["porto", "lisboa"]) {
    await pick(district);
    await expect(liveMap(page)).toHaveAttribute("data-pitch", "55", { timeout: 20_000 });
  }
});

test("voltar a um distrito já visitado repete a entrada da câmara", async ({ page }) => {
  // O Next guarda escondidas as páginas já visitadas e volta a mostrá-las:
  // a cena 3D é a mesma, mas a entrada tem de acontecer outra vez.
  // Cada movimento fica com a página em que aconteceu.
  await page.addInitScript(() => {
    const w = window as unknown as { __moves: [string, string][] };
    w.__moves = [];
    new MutationObserver((records) => {
      for (const r of records)
        w.__moves.push([location.pathname, (r.target as HTMLElement).dataset.cameraDuration ?? ""]);
    }).observe(document, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-camera-duration"],
    });
  });
  const moves = () =>
    page.evaluate(() => (window as unknown as { __moves: [string, string][] }).__moves);
  const pick = async (district: string) => {
    await page.locator("select:visible").selectOption(district);
    await expect(page).toHaveURL(new RegExp(`/${district}/sismos$`));
  };
  await page.goto("/acores/sismos");
  await expect.poll(moves).toContainEqual(["/acores/sismos", "1800"]);
  await pick("braga");
  await expect.poll(moves).toContainEqual(["/braga/sismos", "1800"]);
  await pick("acores");
  // Os movimentos depois do regresso aos Açores: o primeiro é a entrada longa.
  await expect
    .poll(async () => {
      const all = await moves();
      const back = all.slice(all.findLastIndex(([path]) => path === "/braga/sismos") + 1);
      return back.find(([path]) => path === "/acores/sismos")?.[1] ?? null;
    })
    .toBe("1800");
});

test("incêndios abrem com relevo; o botão Mapa volta ao plano", async ({ page }) => {
  const errors = consoleErrors(page);
  const tile = page.waitForResponse((r) => RELIEF.test(r.url()) && r.ok());
  await page.goto("/incendios");
  await tile;
  await expect(legend(page)).toContainText("Relevo exagerado 2×.");
  await expect(liveMap(page)).toHaveAttribute("data-camera-duration", "1800");
  // Rotação só nesta vista: o compasso aparece.
  await expect(page.getByRole("button", { name: "Repor orientação" })).toBeVisible();

  await choose(page, "Mapa");
  await expect(page.getByRole("button", { name: "Repor orientação" })).toHaveCount(0);
  await expect(legend(page)).not.toContainText("Relevo exagerado");
  await expect(liveMap(page)).toHaveAttribute("data-camera-duration", "600");

  // Voltar ao 3D: a segunda entrada usa a curva por omissão. Já houve um erro
  // aqui que parava o desenho do mapa (ficava plano e sem se mexer).
  await choose(page, "3D");
  await expect(legend(page)).toContainText("Relevo exagerado 2×.");
  await page.waitForTimeout(1000);
  // Nenhum tile de mar pedido (a Mapterhorn responderia 404 e haveria erros aqui).
  expect(errors).toEqual([]);
});

test("o relevo só é pedido onde há vista 3D dele", async ({ page }) => {
  const relief: string[] = [];
  page.on("request", (r) => {
    if (RELIEF.test(r.url())) relief.push(r.url());
  });
  for (const path of ["/", "/avisos", "/sismos", "/risco"]) {
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
    await page.waitForTimeout(800);
  }
  expect(relief).toEqual([]);
});

test("risco de incêndio em altura", async ({ page }) => {
  const errors = consoleErrors(page);
  await page.goto("/risco");
  await expect(legend(page)).toContainText("A altura de cada concelho repete a classe de risco");
  await expect(liveMap(page)).toHaveAttribute("data-camera-duration", "1800");
  // Hoje e amanhã continuam a funcionar.
  await page.getByRole("radio", { name: "Amanhã" }).click();
  await expect(legend(page)).toContainText("repete a classe de risco");
  // A qualidade do ar fica só em 2D: o chip desaparece e o mapa volta a ficar plano.
  await page.getByRole("radio", { name: "Qualidade do ar", exact: true }).click();
  await expect(view(page)).toHaveCount(0);
  await expect(legend(page)).not.toContainText("repete a classe");
  expect(errors).toEqual([]);
});

test("a CSP inclui a origem do relevo", async ({ request }) => {
  const csp = (await request.get("/incendios")).headers()["content-security-policy"]!;
  for (const directive of ["img-src", "connect-src"]) {
    const value = csp.split(";").find((d) => d.trim().startsWith(directive));
    expect(value, directive).toContain("https://tiles.mapterhorn.com");
  }
  expect(csp).not.toContain("wasm-unsafe-eval");
});
