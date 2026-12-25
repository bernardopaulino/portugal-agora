import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import { consoleErrors, expectAccessible } from "./helpers";

// O radar de chuva no mapa dos avisos, com imagens guardadas (sem depender do RainViewer).

// O service worker respondia antes do page.route.
test.use({ serviceWorkers: "block" });

const image = readFileSync("tests/fixtures/rainviewer-5-15-12.png");
const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-PT", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Lisbon",
  });

/** 13 imagens, de 10 em 10 min até há 5 min; `failing` é uma que não se consegue descarregar. */
async function fakeRadar(page: Page, options: { data?: null; failing?: number } = {}) {
  const newest = Date.now() - 5 * 60_000;
  const frames = Array.from({ length: 13 }, (_, i) => ({
    time: new Date(newest - (12 - i) * 600_000).toISOString(),
    path: `/v2/radar/imagem${i}`,
  }));
  const rain = { faro: { level: 3, share: 0.42 }, beja: { level: 1, share: 0.08 } };
  await page.route("**/api/radar", (route) =>
    route.fulfill({
      json:
        options.data === null
          ? { id: "rainviewer", status: "unavailable", data: null }
          : {
              id: "rainviewer",
              status: "ok",
              fetchedAt: new Date().toISOString(),
              dataAt: frames.at(-1)!.time,
              data: { frames, rain },
            },
    }),
  );
  /** As imagens pedidas até agora. */
  const asked = new Set<string>();
  await page.route("https://tilecache.rainviewer.com/**", (route) => {
    const path = new URL(route.request().url()).pathname.split("/512/")[0]!;
    asked.add(path);
    const headers = { "access-control-allow-origin": "*" };
    return path === `/v2/radar/imagem${options.failing}`
      ? route.fulfill({ status: 404, headers, body: "" })
      : route.fulfill({ headers, contentType: "image/png", body: image });
  });
  return { frames, asked };
}

const panel = (page: Page) => page.locator("#mapa");
const openRadar = (page: Page) =>
  page.getByRole("radio", { name: "Radar de chuva", exact: true }).click();

test("o radar diz onde chove, e só pede a imagem mais recente", async ({ page }) => {
  const errors = consoleErrors(page);
  const { frames, asked } = await fakeRadar(page);
  await page.goto("/avisos");
  await openRadar(page);
  const now = time(frames.at(-1)!.time);
  await expect(panel(page).getByText(`Às ${now}, o radar mostra chuva em terra:`)).toBeVisible();
  await expect(page.getByTestId("map-legend").getByRole("listitem")).toHaveText([
    "Muito forte",
    "Forte: Faro",
    "Moderada",
    "Fraca: Beja",
  ]);
  // Já carregou: diz há quanto tempo é a imagem.
  await expect(panel(page).getByText(`Imagem das ${now}, há 5 min`)).toBeVisible();
  expect([...asked]).toEqual(["/v2/radar/imagem12"]);
  await expect(panel(page).getByRole("link", { name: "RainViewer" }).first()).toBeVisible();
  await expectAccessible(page);
  expect(errors).toEqual([]);
});

test("as últimas 2 horas correm uma vez e param, e o cursor escolhe a hora", async ({ page }) => {
  const { frames, asked } = await fakeRadar(page);
  await page.goto("/avisos");
  await openRadar(page);
  const slider = page.getByRole("slider", { name: "Hora da imagem do radar" });
  await expect(slider).toHaveAttribute("aria-valuetext", time(frames[12]!.time));

  await page.getByRole("button", { name: "Ver as últimas 2 horas" }).click();
  await expect(page.getByRole("button", { name: "Parar" })).toBeVisible();
  await expect(slider).toHaveAttribute("aria-valuetext", time(frames[0]!.time));
  await expect(page.getByRole("button", { name: "Ver as últimas 2 horas" })).toBeVisible({
    timeout: 20_000,
  });
  await expect(slider).toHaveAttribute("aria-valuetext", time(frames[12]!.time));
  // De 20 em 20 min: metade das imagens.
  expect([...asked].sort()).toEqual(
    [0, 10, 12, 2, 4, 6, 8].map((i) => `/v2/radar/imagem${i}`).sort(),
  );

  await slider.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(slider).toHaveAttribute("aria-valuetext", time(frames[10]!.time));
  await expect(panel(page).getByText(`Imagem das ${time(frames[10]!.time)}`)).toBeVisible();
});

test("quando o radar falha, diz-se", async ({ page }) => {
  await fakeRadar(page, { data: null });
  await page.goto("/avisos");
  await openRadar(page);
  await expect(page.getByText("O radar de chuva não está disponível de momento.")).toBeVisible();
  await expect(page.getByRole("slider")).toHaveCount(0);

  // A imagem mais recente não se consegue descarregar: não parece que não chove.
  await page.unroute("**/api/radar");
  await page.unroute("https://tilecache.rainviewer.com/**");
  await fakeRadar(page, { failing: 12 });
  await page.reload();
  await openRadar(page);
  await expect(page.getByText("incompleta: pode faltar chuva no mapa")).toBeVisible();
});

test("do tempo agora do distrito vai-se direto ao radar", async ({ page }) => {
  const { frames } = await fakeRadar(page);
  await page.route("**/api/weather", (route) =>
    route.fulfill({
      json: {
        stations: { id: "ipma-observations", status: "ok", data: [] },
        observations: {
          id: "ipma-observations",
          status: "ok",
          fetchedAt: new Date().toISOString(),
          data: {
            faro: {
              station: "Faro (Aeródromo)",
              time: new Date().toISOString(),
              temperature: 14.2,
              windKmh: 10,
              windDir: null,
              humidity: 80,
              rainMm: 1.2,
            },
          },
        },
        sea: { id: "ipma-sea", status: "unavailable", data: null },
      },
    }),
  );
  await page.goto("/faro");
  await page.getByRole("link", { name: "Ver a chuva no radar" }).click();
  await expect(page).toHaveURL(/\/faro\/avisos#radar$/);
  await expect(page.getByRole("radio", { name: "Radar de chuva", exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(
    page.getByText(
      `Às ${time(frames.at(-1)!.time)}, o radar mostra chuva em cerca de 40% do distrito, forte nos pontos mais intensos.`,
    ),
  ).toBeVisible();
});
