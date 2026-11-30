import { expect, test } from "@playwright/test";

import { picker } from "./helpers";

// O cabeçalho em telemóveis estreitos e em ecrãs largos.

test("os cinco separadores cabem num telemóvel de 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/lisboa/risco", "/en/lisboa/risco"]) {
    await page.goto(path);
    const tabs = page.getByRole("navigation").first().getByRole("link");
    await expect(tabs).toHaveCount(5);
    for (const tab of await tabs.all()) {
      const box = (await tab.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(360);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  }
});

test("'Perto de mim' mostra texto e o distrito cabe ao lado a 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const [path, name] of [
    ["/", "Perto de mim"],
    ["/en", "Near me"],
  ] as const) {
    await page.goto(path);
    const button = page.getByRole("button", { name, exact: true });
    await expect(button).toBeVisible();
    await expect(button).toContainText(name === "Perto de mim" ? "Perto" : name);
    const box = (await button.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(360);
    expect(box.height).toBeGreaterThanOrEqual(44);
    // O seletor ao lado tem espaço para o nome mais comprido.
    const select = picker(page, path === "/" ? undefined : "Choose a district or region");
    await select.selectOption("viana-do-castelo");
    await expect(page).toHaveURL(/viana-do-castelo$/);
    const fits = await picker(
      page,
      path === "/" ? undefined : "Choose a district or region",
    ).evaluate((el) => el.scrollWidth <= el.clientWidth);
    expect(fits).toBe(true);
  }
});

test("em ecrãs largos, o logótipo, os separadores e os controlos não se sobrepõem", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Só em computador.");
  type Box = { x: number; y: number; width: number; height: number };
  const overlap = (a: Box, b: Box) =>
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  for (const width of [1024, 1280, 1366, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/en"]) {
      await page.goto(path);
      const header = page.locator("[data-site-header]");
      const logo = (await header.getByRole("link").first().boundingBox())!;
      const nav = (await header.getByRole("navigation").getByRole("list").boundingBox())!;
      const picker = (await header.getByRole("combobox").boundingBox())!;
      expect(overlap(logo, nav), `${path} a ${width} px: logótipo e separadores`).toBe(false);
      expect(overlap(nav, picker), `${path} a ${width} px: separadores e distrito`).toBe(false);
      // Os separadores cabem sem deslizar.
      const fits = await header
        .getByRole("navigation")
        .getByRole("list")
        .evaluate((el) => el.scrollWidth <= el.clientWidth);
      expect(fits, `${path} a ${width} px: separadores cabem`).toBe(true);
    }
  }
});
