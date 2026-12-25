import { expect, test } from "@playwright/test";

import { expectAccessible, pageTitle } from "./helpers";

// Quando alguma coisa falha: sem rede, e com uma página que não se consegue desenhar.

test("sem rede, a página de emergência abre mesmo sem nunca ter sido visitada", async ({
  page,
  context,
}) => {
  await page.goto("/sobre");
  // O service worker instala-se na primeira visita e guarda-a.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() => page.evaluate(async () => Boolean(await caches.match("/en/emergencia"))))
    .toBe(true);

  await context.setOffline(true);
  await page.goto("/emergencia");
  await expect(pageTitle(page)).toHaveText("Em caso de emergência");
  await expect(page.getByRole("link", { name: "SNS 24: 808 24 24 24" })).toBeVisible();
  // Com os estilos e o código: a barra "sem ligação" é o React que a põe.
  await expect(page.getByText("Sem ligação à internet.")).toBeVisible();
  // A pesquisa, que ainda não foi descarregada, não abre, mas também não estraga a página.
  await page.getByRole("button", { name: "Procurar um sítio" }).click();
  await expect(
    page.getByRole("button", { name: "Procurar um sítio", expanded: false }),
  ).toBeVisible();
  await expect(pageTitle(page)).toHaveText("Em caso de emergência");
  await page.goto("/en/emergencia");
  await expect(pageTitle(page)).toHaveText("In an emergency");
});

test("uma página que falha mostra uma saída e regista o erro, sem dados de quem a viu", async ({
  page,
}) => {
  // Uma resposta com a forma errada: a página do concelho não a consegue desenhar.
  await page.route("**/api/weather", (route) =>
    route.fulfill({ json: { stations: { data: [{}] }, sea: null } }),
  );
  const report = page.waitForRequest("**/api/client-error");
  await page.goto("/lisboa/sintra?de=teste");
  await expect(pageTitle(page)).toHaveText("Esta página teve um problema.");
  // O cabeçalho e o 112 continuam no sítio.
  await expect(page.getByRole("link", { name: "112" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Em caso de emergência" }).first()).toBeVisible();
  await expectAccessible(page);

  const sent = (await report).postDataJSON();
  expect(Object.keys(sent).sort()).toEqual(["message", "path"]);
  expect(sent.path).toBe("/lisboa/sintra");

  // "Tentar de novo" recupera quando os dados voltam ao normal.
  await page.unroute("**/api/weather");
  await page.reload();
  await expect(pageTitle(page)).toHaveText("Sintra");
});

test("se falhar até o cabeçalho, fica uma página simples com o 112", async ({ page }) => {
  await page.route("**/api/state", (route) =>
    route.fulfill({ json: { generatedAt: "2026-01-01T00:00:00Z", levelKnown: true } }),
  );
  await page.goto("/avisos");
  await expect(pageTitle(page)).toHaveText("O site teve um problema.");
  await expect(page.getByRole("link", { name: "112" }).first()).toHaveAttribute("href", "tel:112");
  await expectAccessible(page);
});

test("sem WebGL falta o mapa, mas os avisos continuam a ler-se", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        return type === "webgl2" ? null : Reflect.apply(original, this, [type, ...rest]);
      },
    });
  });
  for (const [path, title, list] of [
    ["/avisos", "Avisos meteorológicos", "Em vigor e previstos"],
    ["/sismos", "Sismos", "Últimos 7 dias"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByText("Este browser não consegue mostrar o mapa")).toBeVisible();
    await expect(pageTitle(page)).toHaveText(title);
    await expect(page.getByRole("heading", { name: list })).toBeVisible();
  }
  await expectAccessible(page);
});
