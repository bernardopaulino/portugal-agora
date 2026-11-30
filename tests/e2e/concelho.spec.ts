import { expect, test } from "@playwright/test";

import { expectAccessible } from "./helpers";

// A página de um concelho e a sua previsão.

test("página de um concelho: dados ao abrir, sem dados no HTML", async ({ page, request }) => {
  const html = await (await request.get("/lisboa/sintra")).text();
  // Sem o estado do país no HTML: a página é estática e não conta como ISR write.
  expect(html).not.toContain("generatedAt");
  await page.goto("/lisboa/sintra");
  await expect(page.getByRole("heading", { level: 1, name: "Sintra" })).toBeVisible();
  for (const name of ["Num relance", "No mapa", "Avisos meteorológicos", "Risco de incêndio"])
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  // O resumo: um mosaico por tema, cada um a levar à sua secção.
  const tiles = page.locator("#resumo-titulo + ul > li");
  await expect(tiles).toHaveCount(6);
  await tiles.filter({ hasText: "Risco de incêndio hoje" }).getByRole("link").click();
  await expect(page).toHaveURL(/#risco$/);
  // O mapa: os concelhos do distrito, cada um com ligação (Sintra realçado, sem ligação).
  const map = page.getByRole("group", { name: /Mapa dos concelhos de Lisboa/ });
  await expect(map.getByRole("link").first()).toBeVisible();
  // Incêndios: no resumo, "Nenhum", quantos, ou "Dados indisponíveis" (no CI não há
  // chave do Fogos.pt); quando há algum, também a caixa com a lista.
  const firesTile = tiles.filter({ hasText: "Incêndios até 15 km" });
  await expect(firesTile).toContainText(/Nenhum|ocorrência|Dados indisponíveis/);
  // A tabela do risco compara com os concelhos mais próximos.
  await expect(page.locator("#risco tbody tr")).toHaveCount(5);
  await expectAccessible(page);
  expect((await request.get("/lisboa/nao-existe")).status()).toBe(404);
});

test("a previsão de um concelho é a do concelho, não a da capital", async ({ page, request }) => {
  const forecast = { status: "ok", fetchedAt: new Date().toISOString() };
  const day = (date: string, max: number) => ({
    date,
    min: 10,
    max,
    rainChance: 0,
    weather: "Céu limpo",
    weatherId: 1,
    wind: "Vento fraco de norte",
  });
  const days = (max: number) =>
    [0, 1, 2, 3, 4].map((i) =>
      day(new Date(Date.now() + i * 86_400_000).toISOString().slice(0, 10), max + i),
    );
  // As próximas horas: de hora a hora a partir de agora (a faixa mostra de 3 em 3).
  const start = Math.floor(Date.now() / 3_600_000) * 3_600_000;
  const hours = Array.from({ length: 30 }, (_, i) => ({
    time: new Date(start + i * 3_600_000).toISOString(),
    temp: 12 + (i % 5),
    rainChance: i === 3 ? null : 20,
    weather: "Céu limpo",
    weatherId: 1,
    windKmh: 10,
    windDir: "N",
  }));
  const withUv = days(31).map((d) => ({ ...d, uv: { index: 6.4, label: "Elevado" } }));
  await page.route("**/api/forecast/concelho/1111", (route) =>
    route.fulfill({
      json: {
        ...forecast,
        id: "ipma-forecast",
        data: { days: withUv, hours },
        place: "Sintra",
      },
    }),
  );
  await page.goto("/lisboa/sintra");
  await expect(
    page.getByRole("heading", { name: "Previsão para o concelho de Sintra" }),
  ).toBeVisible();
  await expect(page.locator("#previsao-titulo + ol")).toContainText("31°");
  // As próximas horas, de 3 em 3: 8 colunas.
  await expect(page.getByRole("heading", { name: "Próximas horas" })).toBeVisible();
  await expect(page.locator("#horas-titulo + ol > li")).toHaveCount(8);
  // O UV de hoje é o do concelho (6,4), não o da capital.
  await expect(page.locator("#ar")).toContainText("6,4");
  await expect(page.getByText(/capital de distrito/)).toHaveCount(0);

  // Sem a previsão do concelho, a da capital, e diz-se.
  await page.route("**/api/forecast/concelho/1106", (route) =>
    route.fulfill({ json: { ...forecast, id: "ipma-forecast", status: "error", data: null } }),
  );
  await page.goto("/lisboa/lisboa");
  await expect(page.getByRole("heading", { name: "Previsão para Lisboa" })).toBeVisible();
  await expect(page.getByText(/esta é a da capital de distrito, Lisboa/)).toBeVisible();

  // O endpoint: um local por concelho; nas ilhas, o local de previsão mais próximo.
  const ribeiraBrava = await (await request.get("/api/forecast/concelho/3107")).json();
  expect(ribeiraBrava.place).toBe("Lugar de Baixo");
  expect((await request.get("/api/forecast/concelho/9999")).status()).toBe(404);
});
