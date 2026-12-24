import { expect, test, type Page } from "@playwright/test";

import { expectAccessible, pageTitle } from "./helpers";

// A lupa do cabeçalho: procurar um concelho ou um distrito pelo nome.

const open = async (page: Page) => {
  await page.getByRole("button", { name: "Procurar concelho ou distrito" }).click();
  const dialog = page.getByRole("dialog", { name: "Procurar um sítio" });
  // O campo fica logo pronto a escrever.
  await expect(
    dialog.getByRole("combobox", { name: "Nome do concelho ou do distrito" }),
  ).toBeFocused();
  return dialog;
};

test("escrever o nome de um concelho e carregar em Enter leva à página dele", async ({ page }) => {
  await page.goto("/");
  const dialog = await open(page);
  // Não precisa de acentos.
  await page.keyboard.type("obidos");
  await expect(dialog.getByRole("option")).toHaveText(["ÓbidosConcelho, Leiria"]);
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/leiria\/obidos$/);
  await expect(pageTitle(page)).toHaveText("Óbidos");
  await expect(dialog).toBeHidden();
});

test("nomes repetidos distinguem-se pelo distrito; também se escolhe com as setas ou o dedo", async ({
  page,
}) => {
  await page.goto("/avisos");
  let dialog = await open(page);
  await page.keyboard.type("lagoa");
  await expect(dialog.getByRole("option", { name: /Lagoa.*Faro/ })).toBeVisible();
  await dialog.getByRole("option", { name: /Lagoa.*Açores/ }).click();
  await expect(page).toHaveURL(/\/acores\/lagoa$/);

  dialog = await open(page);
  // Reabre vazia.
  await expect(dialog.getByRole("combobox")).toHaveValue("");
  await page.keyboard.type("lisboa");
  await expect(dialog.getByRole("option").first()).toContainText("Distrito");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/lisboa\/lisboa$/);
});

test("sem resultados diz o que fazer, e o Esc fecha e volta ao botão", async ({ page }) => {
  await page.goto("/sobre");
  const dialog = await open(page);
  await page.keyboard.type("xyz");
  await expect(dialog.getByText(/Nenhum concelho ou distrito com esse nome/)).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Procurar concelho ou distrito" })).toBeFocused();
});
