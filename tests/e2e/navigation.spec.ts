import { expect, test } from "@playwright/test";

import { expectAccessible, pageTitle, picker } from "./helpers";

// Navegar: a página inicial, as páginas de tema, o seletor de distrito e
// concelho, as regiões autónomas e a troca de idioma.

test("página inicial mostra o boletim do país", async ({ page }) => {
  await page.goto("/");
  await expect(pageTitle(page)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Todos os distritos" })).toBeVisible();
  await expect(page.getByRole("link", { name: "112" })).toHaveAttribute("href", "tel:112");
  await expectAccessible(page);
});

test("cada tema tem a sua página", async ({ page }) => {
  for (const [path, title] of [
    ["/avisos", "Avisos meteorológicos"],
    ["/incendios", "Incêndios"],
    ["/sismos", "Sismos"],
    ["/risco", "Risco de incêndio e qualidade do ar"],
  ]) {
    await page.goto(path);
    await expect(pageTitle(page)).toHaveText(title);
  }
  await expectAccessible(page);
});

test("o seletor leva à página do distrito", async ({ page }) => {
  await page.goto("/");
  await picker(page).selectOption("porto");
  await expect(page).toHaveURL(/\/porto$/);
  await expect(pageTitle(page)).toContainText("Porto");
  await expect(page.getByRole("heading", { name: "Previsão para o Porto" })).toBeVisible();
  // Durante a view transition da mudança de página (~350 ms) o React tira o <title>
  // antigo e só põe o novo no fim; espera-se pelo título antes da auditoria.
  await expect(page).toHaveTitle(/^Porto/);
  await expectAccessible(page);
});

test("o distrito tem uma página por tema e o seletor mantém o tema", async ({ page }) => {
  await page.goto("/lisboa/avisos");
  await expect(pageTitle(page)).toHaveText("Avisos em Lisboa");
  // O menu do cabeçalho passa a ser o do distrito.
  const menu = page.getByRole("navigation", { name: "Temas: Lisboa" });
  await expect(menu.getByRole("link", { name: "Avisos" })).toHaveAttribute("aria-current", "page");
  await expectAccessible(page);

  await picker(page).selectOption("porto");
  await expect(page).toHaveURL(/\/porto\/avisos$/);
  await expect(pageTitle(page)).toHaveText("Avisos no Porto");
});

test("enquanto a página nova não chega, um traço no topo mostra que está a mudar", async ({
  page,
}) => {
  // Uma resposta atrasada imita uma ligação lenta (também a do prefetch, se a
  // lista do histórico mostrar a ligação para o Porto).
  await page.route(
    (url) => url.pathname === "/porto/avisos" && url.searchParams.has("_rsc"),
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      await route.continue();
    },
  );
  await page.goto("/avisos");
  await expect(pageTitle(page)).toHaveText("Avisos meteorológicos");
  const bar = page.locator(".nav-progress");
  await picker(page).selectOption("porto");
  await expect(page.locator("html")).toHaveAttribute("data-navigating", "");
  await expect
    .poll(() => bar.evaluate((el) => Number(getComputedStyle(el).opacity)))
    .toBeGreaterThan(0.5);
  await expect(pageTitle(page)).toHaveText("Avisos no Porto");
  await expect(page.locator("html")).not.toHaveAttribute("data-navigating");
});

test("regiões autónomas têm página própria", async ({ page }) => {
  await page.goto("/acores");
  await expect(pageTitle(page)).toContainText("Açores");
  // Sem risco de incêndio do IPMA nas ilhas: a página do risco mostra só ar e UV.
  await page.goto("/acores/risco");
  await expect(pageTitle(page)).toHaveText("Ar e raios UV nos Açores");
});

test("versão em inglês", async ({ page }) => {
  await page.goto("/en/porto/avisos");
  await expect(page.locator("html")).toHaveAttribute("lang", "en-GB");
  await expect(pageTitle(page)).toHaveText("Warnings in Porto");
  await expectAccessible(page);
  // PT|EN leva à mesma página no outro idioma.
  await page.getByRole("link", { name: "Português" }).click();
  await expect(page).toHaveURL(/\/porto\/avisos$/);
  await expect(pageTitle(page)).toHaveText("Avisos no Porto");
});

test("o seletor mostra os concelhos do distrito e sai bem de um concelho", async ({ page }) => {
  await page.goto("/lisboa");
  await picker(page).selectOption("lisboa/sintra");
  await expect(page).toHaveURL(/\/lisboa\/sintra$/);
  await expect(picker(page)).toHaveValue("lisboa/sintra");
  // Mudar de distrito numa página de concelho leva ao resumo do distrito.
  await picker(page).selectOption("porto");
  await expect(page).toHaveURL(/\/porto$/);
});

test("o distrito liga aos seus concelhos", async ({ page }) => {
  await page.goto("/lisboa");
  const list = page.getByRole("region", { name: "Concelhos" });
  await list.getByRole("link", { name: "Sintra" }).click();
  await expect(page).toHaveURL(/\/lisboa\/sintra$/);
});
