import { expect, test, type Page } from "@playwright/test";

import { expectAccessible, pageTitle } from "./helpers";

// Os avisos: nas ilhas, só os do grupo de cada concelho; e se já estão em
// vigor ou são só para mais tarde. O estado do país é o verdadeiro, com os
// avisos trocados por outros conhecidos.

// O service worker responderia a /api/state antes do page.route.
test.use({ serviceWorkers: "block" });

interface FakeWarning {
  area: string;
  district: string;
  region: string;
  severity: "yellow" | "orange";
  /** Horas a partir de agora. */
  from: number;
  to: number;
}

async function withWarnings(page: Page, warnings: FakeWarning[]) {
  await page.route("**/api/state", async (route) => {
    const response = await route.fetch();
    const state = await response.json();
    const at = (hours: number) =>
      new Date(Date.parse(state.generatedAt) + hours * 3_600_000).toISOString();
    for (const status of Object.values<{ level: string; warnings: number }>(state.districts)) {
      status.level = "none";
      status.warnings = 0;
    }
    for (const w of warnings) {
      const status = state.districts[w.district];
      if (status.level !== "orange") status.level = w.severity;
      status.warnings += 1;
    }
    state.level = warnings.some((w) => w.severity === "orange") ? "orange" : "yellow";
    state.levelKnown = true;
    state.warnings = {
      id: "ipma-warnings",
      status: "ok",
      fetchedAt: state.generatedAt,
      data: warnings.map((w) => ({
        kind: "warning",
        id: `${w.area}-${w.from}`,
        severity: w.severity,
        title: "",
        type: "Precipitação",
        description: "Períodos de chuva forte.",
        area: w.area,
        place: { district: w.district, region: w.region, label: w.area },
        startsAt: at(w.from),
        endsAt: at(w.to),
      })),
    };
    await route.fulfill({ response, json: state });
  });
}

const eastern: FakeWarning = {
  area: "AOR",
  district: "acores",
  region: "acores",
  severity: "orange",
  from: -2,
  to: 5,
};

test("um aviso para o Grupo Oriental não aparece no Corvo", async ({ page }) => {
  await withWarnings(page, [eastern]);
  const tile = page.locator("#resumo-titulo + ul > li").first();

  await page.goto("/acores/corvo");
  await expect(tile).toContainText("no Grupo Ocidental dos Açores");
  await expect(
    page.getByText("Sem avisos meteorológicos no Grupo Ocidental dos Açores."),
  ).toBeVisible();

  await page.goto("/acores/ponta-delgada");
  await expect(tile).toContainText("precipitação. Em vigor até");
  await expect(page.locator("#avisos")).toContainText("Períodos de chuva forte.");
  await expectAccessible(page);

  // A página da região diz em que grupo é.
  await page.goto("/acores");
  await expect(pageTitle(page)).toHaveText(
    "Aviso laranja de precipitação no Grupo Oriental dos Açores.",
  );
});

test("o boletim distingue o que já está em vigor do que é só para mais tarde", async ({ page }) => {
  await withWarnings(page, [
    {
      area: "LSB",
      district: "lisboa",
      region: "continente",
      severity: "orange",
      from: 30,
      to: 40,
    },
    {
      area: "LSB",
      district: "lisboa",
      region: "continente",
      severity: "yellow",
      from: -1,
      to: 3,
    },
  ]);
  for (const path of ["/", "/lisboa"]) {
    await page.goto(path);
    await expect(pageTitle(page)).toContainText("Aviso laranja");
    await expect(
      page.getByText(/^Laranja previsto a partir de .+; amarelo em vigor até .+\.$/),
    ).toBeVisible();
  }
});
