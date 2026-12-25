import { expect, test, type Page } from "@playwright/test";

import { expectAccessible, pageTitle } from "./helpers";

// A lupa do cabeçalho: procurar um sítio pelo nome.

const open = async (page: Page) => {
  await page.getByRole("button", { name: "Procurar um sítio" }).click();
  const dialog = page.getByRole("dialog", { name: "Procurar um sítio" });
  // O campo fica logo pronto a escrever.
  await expect(
    dialog.getByRole("combobox", { name: "Nome do concelho, da freguesia ou da localidade" }),
  ).toBeFocused();
  return dialog;
};

test("escrever o nome de um concelho e carregar em Enter leva à página dele", async ({ page }) => {
  await page.goto("/");
  const dialog = await open(page);
  // Não precisa de acentos.
  await page.keyboard.type("obidos");
  await expect(dialog.getByRole("option").first()).toHaveText("ÓbidosConcelho, Leiria");
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/leiria\/obidos$/);
  await expect(pageTitle(page)).toHaveText("Óbidos");
  await expect(dialog).toBeHidden();
});

test("uma localidade abre a página do seu concelho", async ({ page }) => {
  // O ficheiro das localidades só se pede ao abrir a pesquisa.
  const requested: string[] = [];
  page.on("request", (r) => requested.push(new URL(r.url()).pathname));
  await page.goto("/sobre");
  await expect(pageTitle(page)).toBeVisible();
  expect(requested).not.toContain("/geo/localidades.json");
  const dialog = await open(page);
  await page.keyboard.type("ericeira");
  await expect(dialog.getByRole("option")).toHaveText(["EriceiraMafra, Lisboa"]);
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/lisboa\/mafra$/);
  await expect(pageTitle(page)).toHaveText("Mafra");
  expect(requested.filter((path) => path === "/geo/localidades.json")).toHaveLength(1);
  // O que se escreve não sai do dispositivo.
  expect(requested.filter((path) => /ericeira/i.test(path))).toEqual([]);
});

test.describe("sem a lista das localidades", () => {
  // O service worker respondia antes do page.route.
  test.use({ serviceWorkers: "block" });

  test("os concelhos continuam a encontrar-se, e diz o que fazer", async ({ page }) => {
    await page.route("**/geo/localidades.json", (route) => route.abort());
    await page.goto("/sobre");
    const dialog = await open(page);
    await page.keyboard.type("ericeira");
    await expect(dialog.getByText(/não foi possível carregar a lista/)).toBeVisible();
    await page.getByRole("combobox").fill("mafra");
    await expect(dialog.getByRole("option")).toHaveText(["MafraConcelho, Lisboa"]);
  });
});

test("nomes repetidos distinguem-se pelo distrito; também se escolhe com as setas ou o dedo", async ({
  page,
}) => {
  await page.goto("/avisos");
  let dialog = await open(page);
  await page.keyboard.type("lagoa");
  await expect(dialog.getByRole("option", { name: "Lagoa Concelho, Faro" })).toBeVisible();
  await dialog.getByRole("option", { name: "Lagoa Concelho, Açores" }).click();
  await expect(page).toHaveURL(/\/acores\/lagoa$/);

  dialog = await open(page);
  // Reabre vazia.
  await expect(dialog.getByRole("combobox")).toHaveValue("");
  await page.keyboard.type("lisboa");
  await expect(dialog.getByRole("option").first()).toContainText("Distrito");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/lisboa\/lisboa$/);

  // Um nome que há em muitos concelhos: aparecem todos, e juntar o concelho desempata.
  dialog = await open(page);
  await page.keyboard.type("torre");
  await expect(dialog.getByText(/resultados\. Junte o nome do concelho/)).toBeVisible();
  await page.keyboard.type(" tomar");
  await expect(dialog.getByRole("option")).toHaveText(["TorreTomar, Santarém"]);
});

test("sem resultados diz o que fazer, e o Esc fecha e volta ao botão", async ({ page }) => {
  await page.goto("/sobre");
  const dialog = await open(page);
  await page.keyboard.type("xyz");
  await expect(dialog.getByText(/Nenhum sítio com esse nome/)).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Procurar um sítio" })).toBeFocused();
});
