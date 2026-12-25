import { expect, test } from "@playwright/test";

import { expectAccessible } from "./helpers";

// Páginas e metadados: autor, fontes, 404, imagens de partilha e emergência.

test("as páginas indicam o autor (o LinkedIn mostra-o)", async ({ page }) => {
  for (const path of ["/", "/en/lisboa"]) {
    await page.goto(path);
    await expect(page.locator("meta[name=author]")).toHaveAttribute("content", "Bernardo Paulino");
  }
});

test("página de fontes explica os níveis", async ({ page }) => {
  await page.goto("/fontes");
  await expect(page.locator("#niveis")).toBeVisible();
  await expectAccessible(page);
});

test("uma ligação para um ponto das fontes não o esconde atrás do cabeçalho", async ({ page }) => {
  for (const id of ["niveis", "radar", "rios"]) {
    await page.goto(`/fontes#${id}`);
    await expect(async () => {
      const header = (await page.getByRole("banner").boundingBox())!;
      const title = (await page.locator(`#${id}`).boundingBox())!;
      expect(title.y).toBeGreaterThanOrEqual(header.y + header.height);
      // E parou nele, em vez de ficar no topo da página.
      expect(title.y).toBeLessThan(200);
    }).toPass({ timeout: 5000 });
  }
});

test("endereço inexistente devolve 404", async ({ page }) => {
  for (const path of ["/distrito-que-nao-existe", "/distrito-que-nao-existe/avisos"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Esta página não existe." })).toBeVisible();
  }
});

test("cada idioma partilha a sua imagem", async ({ page, request }) => {
  const pages = {
    pt: ["/", "/lisboa", "/avisos", "/porto/risco"],
    en: ["/en", "/en/lisboa", "/en/avisos", "/en/porto/risco"],
  };
  for (const [lang, paths] of Object.entries(pages)) {
    for (const path of paths) {
      await page.goto(path);
      const content = await page.locator('meta[property="og:image"]').getAttribute("content");
      const image = new URL(content!).pathname;
      expect(image, path).toMatch(new RegExp(`^/${lang}(/[a-z-]+)?/opengraph-image$`));
      const response = await request.get(image);
      expect(response.status(), image).toBe(200);
      expect(response.headers()["content-type"]).toBe("image/png");
    }
  }
});

test("emergência: a página, a ligação na barra e o destaque num dia mau", async ({ page }) => {
  await page.goto("/emergencia");
  await expect(
    page.getByRole("heading", { level: 1, name: "Em caso de emergência" }),
  ).toBeVisible();
  await expect(page.locator("main a[href='tel:112']").first()).toBeVisible();
  for (const name of ["Incêndio rural", "Tempo quente", "Sismo"])
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await expectAccessible(page);

  // A barra do 112, em todas as páginas, leva lá.
  await page.goto("/fontes");
  await page.getByRole("link", { name: "O que fazer" }).click();
  await expect(page).toHaveURL(/\/emergencia$/);
});

test.describe("num dia mau", () => {
  // O service worker serve o /api/state, e o Playwright não interceta o que ele trata.
  test.use({ serviceWorkers: "block" });

  test("a barra do 112 fica em destaque e diz porquê", async ({ page }) => {
    await page.route("**/api/state", async (route) => {
      const state = await (await route.fetch()).json();
      await route.fulfill({ json: { ...state, levelKnown: true, level: "red" } });
    });
    await page.goto("/");
    await expect(page.getByText("Hoje há aviso vermelho ou um incêndio importante.")).toBeVisible();
  });
});
