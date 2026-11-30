import { expect, test } from "@playwright/test";

// "Perto de mim": o atalho na página inicial, o GPS, a posição aproximada e a confirmação.

test("o concelho do “Perto de mim” fica como atalho na página inicial", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("pa:distrito", "lisboa");
    localStorage.setItem("pa:concelho", "lisboa/sintra");
  });
  await page.goto("/");
  await expect(page.getByText("O seu concelho:")).toBeVisible();
  await page.getByRole("link", { name: "Sintra" }).first().click();
  await expect(page).toHaveURL(/\/lisboa\/sintra$/);
});

test.describe("Perto de mim em Oeiras", () => {
  test.use({ permissions: ["geolocation"] });

  test("com GPS, vai direto para Oeiras", async ({ page, context }) => {
    await context.setGeolocation({ latitude: 38.6915, longitude: -9.3105, accuracy: 20 });
    await page.goto("/");
    await page.getByRole("button", { name: "Perto de mim" }).click();
    await expect(page).toHaveURL(/\/lisboa\/oeiras$/);
  });

  test("com a posição aproximada, pergunta o concelho em vez de adivinhar", async ({
    page,
    context,
  }) => {
    // O browser de um computador: posição pelo Wi-Fi ou IP, com quilómetros de erro.
    await context.setGeolocation({ latitude: 38.6915, longitude: -9.3105, accuracy: 8000 });
    await page.goto("/");
    await page.getByRole("button", { name: "Perto de mim" }).click();
    await expect(page.getByText(/só sabe a localização aproximada/)).toBeVisible();
    const choices = page.getByRole("status").getByRole("button");
    await expect(choices.first()).toHaveText("Oeiras");
    await expect(page.getByRole("status").getByRole("button", { name: "Sintra" })).toBeVisible();
    await choices.first().click();
    await expect(page).toHaveURL(/\/lisboa\/oeiras$/);
  });
});

test.describe("Perto de mim: confirmar o concelho", () => {
  test.use({ permissions: ["geolocation"] });

  test("a página pergunta “É aqui?” e a correção fica para a próxima vez", async ({
    page,
    context,
  }) => {
    // Um computador cuja posição (Wi-Fi) cai em Sintra, a 2 km de Oeiras.
    await context.setGeolocation({ latitude: 38.7535, longitude: -9.274, accuracy: 150 });
    await page.goto("/");
    await page.getByRole("button", { name: "Perto de mim" }).click();
    await expect(page).toHaveURL(/\/lisboa\/sintra$/);
    const check = page.getByRole("region", { name: "Confirmar o concelho" });
    await expect(check).toContainText("está em Sintra. É aqui?");
    await check.getByRole("button", { name: "Oeiras" }).click();
    await expect(page).toHaveURL(/\/lisboa\/oeiras$/);

    // Da próxima vez, com a mesma posição, vai direto para Oeiras, sem perguntar.
    await page.goto("/");
    await page.getByRole("button", { name: "Perto de mim" }).click();
    await expect(page).toHaveURL(/\/lisboa\/oeiras$/);
    await expect(page.getByRole("region", { name: "Confirmar o concelho" })).toHaveCount(0);
  });
});
