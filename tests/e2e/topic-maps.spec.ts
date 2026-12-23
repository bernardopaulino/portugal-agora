import { expect, test } from "@playwright/test";

// O mapa das páginas de tema: posição, camadas, zonas e dia do risco.

test("nas páginas de tema, o mapa vem antes da lista e pode ser saltado", async ({ page }) => {
  await page.goto("/lisboa/incendios");
  const map = page.locator("#mapa");
  const list = page.locator("#lista");
  const mapBox = (await map.boundingBox())!;
  const listBox = (await list.boundingBox())!;
  // Em telemóveis o mapa fica por cima da lista; em ecrãs largos, à esquerda.
  const before = mapBox.y < listBox.y || mapBox.x + mapBox.width <= listBox.x;
  expect(before).toBe(true);
  // O link de saltar o mapa leva o foco para a lista.
  const skip = page.getByRole("link", { name: "Saltar o mapa" });
  await skip.focus();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(list).toBeFocused();
});

test("o mapa mostra só o tema da página", async ({ page }) => {
  // Num tema de distrito: sem botões de camadas, com ligação para o país.
  await page.goto("/lisboa/incendios");
  await expect(page.getByRole("radio", { name: "Risco de incêndio", exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Ver os incêndios em todo o país" }).click();
  await expect(page).toHaveURL(/\/incendios$/);

  // Na página do risco, escolhe-se entre risco de incêndio e qualidade do ar.
  await page.goto("/risco");
  const air = page.getByRole("radio", { name: "Qualidade do ar", exact: true });
  await expect(air).toHaveAttribute("aria-checked", "false");
  await air.click();
  await expect(air).toHaveAttribute("aria-checked", "true");
});

test("o mapa só oferece as zonas que têm dados", async ({ page }) => {
  const zones = page.getByRole("radiogroup", { name: "Zona do mapa" });
  // O risco de incêndio do IPMA é só do continente: sem escolha de zona.
  await page.goto("/risco");
  await expect(page.getByRole("radio", { name: "Risco de incêndio", exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(zones).toHaveCount(0);
  // A qualidade do ar cobre as ilhas.
  await page.getByRole("radio", { name: "Qualidade do ar", exact: true }).click();
  await expect(zones.getByRole("radio")).toHaveText(["Continente", "Açores", "Madeira"]);
  // O Fogos.pt não tem os Açores.
  await page.goto("/incendios");
  await expect(zones.getByRole("radio")).toHaveText(["Continente", "Madeira"]);
});

test("nos Açores, os incêndios dizem que não há dados e para onde ir", async ({ page }) => {
  await page.goto("/acores/incendios");
  await expect(page.getByText("O Fogos.pt não tem dados de incêndios nos Açores.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Proteção Civil \(SRPCBA/ })).toHaveAttribute(
    "href",
    "https://www.prociv.azores.gov.pt",
  );
  await page.goto("/acores");
  // A linha dos incêndios do resumo: sem dados, e porquê (não "nenhum em curso").
  await expect(
    page.getByRole("link", { name: /Incêndios.*Sem dados.*o Fogos\.pt não tem dados nos Açores/ }),
  ).toBeVisible();
});

test("o mapa do risco de incêndio mostra hoje ou amanhã", async ({ page }) => {
  await page.goto("/lisboa/risco");
  const days = page.getByRole("radiogroup", { name: "Dia do risco de incêndio" });
  const today = days.getByRole("radio", { name: "Hoje" });
  const tomorrow = days.getByRole("radio", { name: "Amanhã" });
  await expect(today).toHaveAttribute("aria-checked", "true");
  await tomorrow.click();
  await expect(tomorrow).toHaveAttribute("aria-checked", "true");
  await expect(today).toHaveAttribute("aria-checked", "false");
  // Na qualidade do ar não há dia a escolher.
  await page.getByRole("radio", { name: "Qualidade do ar", exact: true }).click();
  await expect(days).toHaveCount(0);
});

test("as escolhas do mapa mudam com as setas e são uma só paragem do Tab", async ({ page }) => {
  await page.goto("/risco");
  const layers = page.getByRole("radiogroup").filter({
    has: page.getByRole("radio", { name: "Risco de incêndio", exact: true }),
  });
  const risk = layers.getByRole("radio", { name: "Risco de incêndio", exact: true });
  const air = layers.getByRole("radio", { name: "Qualidade do ar", exact: true });
  await risk.click();
  await page.keyboard.press("ArrowRight");
  await expect(air).toBeFocused();
  await expect(air).toBeChecked();
  await expect(risk).not.toBeChecked();
  // O Tab sai do grupo, em vez de passar por cada opção.
  await page.keyboard.press("Tab");
  await expect(layers.getByRole("radio").and(page.locator(":focus"))).toHaveCount(0);
});
