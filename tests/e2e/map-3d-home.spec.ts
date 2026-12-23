import { expect, test } from "@playwright/test";

import { consoleErrors, pageTitle, settle } from "./helpers";
import {
  depthScene,
  isThree,
  liveMap,
  sceneFrames,
  sceneLayer,
  withTestQuakes,
} from "./map-3d-helpers";

/*
 * A página inicial imersiva (o país em 3D atrás do boletim), em telemóvel,
 * sem WebGL e com reduzir movimento; e o three só onde há cena.
 */

// O service worker do PWA responderia a /api/state antes do page.route dos sismos de teste.
test.use({ serviceWorkers: "block" });

test("página inicial imersiva: o país em 3D atrás do boletim, um painel por tema", async ({
  page,
}) => {
  const errors = consoleErrors(page);
  await page.goto("/");
  await expect(pageTitle(page)).toBeVisible();
  await expect(sceneLayer(page)).toHaveAttribute("data-scene-ready", "on");
  await expect(sceneLayer(page).locator("canvas")).toBeAttached();
  // Um painel por tema, cada um com a ligação para a sua página.
  for (const name of ["Abrir os avisos", "Abrir os incêndios", "Abrir os sismos"]) {
    await expect(page.getByRole("link", { name })).toBeAttached();
  }
  // Os painéis ficam por cima da cena: as ligações continuam a funcionar.
  const quakes = page.getByRole("link", { name: "Abrir os sismos" });
  await quakes.scrollIntoViewIfNeeded();
  await settle(page);
  await quakes.click();
  await expect(page).toHaveURL(/\/sismos$/);
  expect(errors).toEqual([]);
});

test("no telemóvel, o país fica entre o cabeçalho e cada painel", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Só em ecrãs estreitos os painéis ocupam a largura toda.");
  await page.goto("/");
  await expect(sceneLayer(page)).toHaveAttribute("data-scene-ready", "on");
  // O espaço do país vem antes do painel do boletim, e o título aparece no primeiro ecrã.
  const frame = (await sceneFrames(page).first().boundingBox())!;
  const title = (await pageTitle(page).boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(frame.height).toBeGreaterThan(100);
  expect(frame.y + frame.height).toBeLessThan(title.y);
  expect(title.y + 40).toBeLessThan(viewport.height);
  // Cada tema e o índice dos distritos têm o seu espaço por cima do painel.
  for (const id of ["avisos", "incendios", "sismos", "risco", "distritos"]) {
    await expect(page.locator(`[data-scene="${id}"] [data-scene-frame]`)).toHaveCount(1);
  }
});

test("em ecrãs largos, as ilhas ficam ao lado do boletim, nunca por baixo dele", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Nos estreitos, o país fica por cima do painel.");
  // Sem a entrada da câmara: a cena abre já na posição final.
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [
    [1024, 768],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(sceneLayer(page)).toHaveAttribute("data-scene-ready", "on");
    const panel = (await page.locator("[data-scene-panel]").boundingBox())!;
    // Os nomes das regiões estão no canto de cima, à esquerda, da caixa de cada uma.
    for (const region of ["Açores", "Madeira"]) {
      const label = sceneLayer(page).getByText(region, { exact: true });
      await expect
        .poll(async () => (await label.boundingBox())?.x ?? 0, { timeout: 20_000 })
        .toBeGreaterThan(panel.x + panel.width);
    }
  }
});

test("num telemóvel baixo, o título vem antes do país", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Só em ecrãs estreitos.");
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await expect(sceneFrames(page).first()).toBeHidden();
  const title = (await pageTitle(page).boundingBox())!;
  expect(title.y + 80).toBeLessThan(568);
});

test("sem WebGL, o telemóvel mostra o mapa plano e os painéis seguidos", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Em ecrãs largos o mapa plano fica ao lado do painel.");
  // Um browser sem WebGL2.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        return type === "webgl2" ? null : Reflect.apply(original, this, [type, ...rest]);
      },
    });
  });
  await page.goto("/");
  await expect(pageTitle(page)).toBeVisible();
  await expect(
    sceneFrames(page).getByRole("group", { name: /Mapa de Portugal com o nível de aviso/ }),
  ).toBeVisible();
  await expect(page.locator("[data-scene-ready]")).toHaveCount(0);
  // Sem a cena, os temas não guardam espaço vazio para ela.
  await expect(page.locator("[data-scene='avisos'] [data-scene-frame]")).toHaveCount(0);
});

test("com o dedo, o primeiro toque mostra o distrito e a etiqueta abre-o", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Toque.");
  await page.goto("/");
  await expect(sceneLayer(page)).toHaveAttribute("data-scene-ready", "on");
  const frame = (await sceneFrames(page).first().boundingBox())!;
  const label = sceneLayer(page).locator("[data-slug]");
  // Um ponto no continente; enquanto a câmara acaba a entrada, pode calhar no mar.
  await expect(async () => {
    await page.touchscreen.tap(frame.x + frame.width * 0.66, frame.y + frame.height * 0.62);
    await expect(label).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 15_000 });
  const slug = await label.getAttribute("data-slug");
  // O primeiro toque não sai da página; a etiqueta diz como abrir.
  await expect(page).toHaveURL(/\/$/);
  await expect(label).toContainText("Abrir");
  // A etiqueta vai para cima do distrito no desenho seguinte da cena.
  await expect.poll(async () => ((await label.boundingBox())?.y ?? 0) > frame.y - 120).toBe(true);
  const box = (await label.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height - 12);
  await expect(page).toHaveURL(new RegExp(`/${slug}$`));
});

test("o índice dos distritos é o caminho do teclado para cada distrito", async ({ page }) => {
  await page.goto("/");
  const lisboa = page
    .getByRole("region", { name: "Todos os distritos" })
    .getByRole("link", { name: /Lisboa$/ });
  await lisboa.focus();
  await expect(lisboa).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/lisboa$/);
  await expect(page.locator("[data-scene-ready]").first()).toHaveAttribute(
    "data-scene-ready",
    "on",
  );
});

test.describe("com reduzir movimento", () => {
  test.use({ reducedMotion: "reduce" });

  test("tudo aparece no estado final, sem transições", async ({ page }) => {
    await withTestQuakes(page);
    await page.goto("/sismos");
    await expect(depthScene(page)).toHaveAttribute("data-camera-duration", "0");
    await page.locator("#sismo-teste-cascais").getByRole("button", { name: "Ver no mapa" }).click();
    await expect(depthScene(page)).toHaveAttribute("data-camera-duration", "0");

    await page.goto("/risco");
    await expect(liveMap(page)).toHaveAttribute("data-camera-duration", "0");

    // Página inicial: a cena aparece sem entrada e nada fica a animar nem escondido.
    await page.goto("/");
    await expect(sceneLayer(page)).toHaveAttribute("data-scene-ready", "on");
    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((a) => a.playState === "running" && Number(a.effect?.getTiming().duration) > 1)
          .length,
    );
    expect(running).toBe(0);
    await page.mouse.wheel(0, 3000);
    await expect(page.locator(".reveal-wait")).toHaveCount(0);
  });
});

test("o three não entra nas páginas sem 3D", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, serviceWorkers: "block" });
  const page = await context.newPage();
  let bodies: Promise<string>[] = [];
  page.on("response", (r) => {
    if (r.request().resourceType() === "script") bodies.push(r.text().catch(() => ""));
  });
  await page.goto("/avisos");
  await expect(liveMap(page)).toBeVisible();
  await page.waitForTimeout(1500);
  expect((await Promise.all(bodies)).some(isThree)).toBe(false);

  // Na página inicial chega depois do primeiro desenho, para a cena.
  bodies = [];
  await page.goto("/");
  await expect(sceneLayer(page)).toHaveAttribute("data-scene-ready", "on");
  expect((await Promise.all(bodies)).some(isThree)).toBe(true);
  await context.close();
});

test("o tema da casa é o escuro, mesmo com o sistema em claro", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
