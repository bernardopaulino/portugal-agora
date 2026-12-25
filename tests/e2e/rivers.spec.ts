import { expect, test, type Page } from "@playwright/test";

import { riverSites } from "@/data/rivers";

import { consoleErrors, expectAccessible } from "./helpers";

// O caudal dos rios nas páginas dos avisos e dos concelhos, com respostas simuladas.

// O service worker respondia antes do page.route.
test.use({ serviceWorkers: "block" });

/** Todos com 5 m³/s (normal em qualquer um), menos os indicados: [no dia, na véspera]. */
async function fakeRivers(page: Page, measured: Record<string, [number, number] | null> | null) {
  const asked: string[] = [];
  await page.route("**/api/rivers", (route) => {
    asked.push(route.request().url());
    const flows = riverSites.flatMap(({ id }) => {
      const value = measured && id in measured ? measured[id] : [5, 5];
      return value ? [[id, { flow: value[0], before: value[1] }]] : [];
    });
    return route.fulfill({
      json: {
        id: "snirh",
        status: "ok",
        fetchedAt: new Date().toISOString(),
        data: { day: "2026-02-06", flows: measured ? Object.fromEntries(flows) : {} },
      },
    });
  });
  return asked;
}

const rivers = (page: Page) => page.locator("#rios");

/** Os caudais medidos a 6 de fevereiro de 2026. */
const FLOOD: Record<string, [number, number]> = {
  "tejo-almourol": [6189.4, 5500],
  "douro-crestuma": [6564, 5302],
};

test("em cheia, o país vê primeiro os rios que saem do normal", async ({ page }) => {
  const errors = consoleErrors(page);
  await fakeRivers(page, { ...FLOOD, "nabao-matrena": null });
  await page.goto("/avisos");
  await expect(rivers(page).getByRole("heading", { name: "Rios", exact: true })).toBeVisible();
  // São medições de um dia: diz-se qual.
  await expect(rivers(page)).toContainText("Caudal médio de sexta-feira, 6 de fevereiro.");
  const rows = rivers(page).getByRole("listitem");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText("Tejo em Almourol");
  await expect(rows.nth(0)).toContainText("Excecional");
  await expect(rows.nth(0)).toContainText("Cerca de 6200 m³/s; na véspera, 5500.");
  await expect(rows.nth(1)).toContainText("Douro na barragem de Crestuma");
  await expect(rows.nth(1)).toContainText("Muito acima do normal");
  await expect(rivers(page)).toContainText(
    "Com caudal normal: Lima na barragem do Touvedo, Cávado",
  );
  await expect(rivers(page)).toContainText("Sem medição nesse dia: Nabão na Matrena (Tomar).");
  // Cada nível explica-se uma vez só.
  await expect(rivers(page).getByText("uma vez em cada 10 anos")).toHaveCount(1);
  // Não se confunde com o que se passa agora, e aponta-se para quem dá os alertas.
  await expect(rivers(page)).toContainText("não mostram como está o rio agora");
  await expect(rivers(page).getByRole("link", { name: /InfoÁgua/ })).toHaveAttribute(
    "href",
    "https://infoagua.apambiente.pt/pt/cheias",
  );
  await expectAccessible(page);
  expect(errors).toEqual([]);
});

test("num dia calmo, uma frase chega", async ({ page }) => {
  await fakeRivers(page, {});
  await page.goto("/avisos");
  await expect(rivers(page)).toContainText(
    "Normal em todos os rios que seguimos: Lima, Cávado, Tâmega, Douro, Mondego, Zêzere, Nabão, Tejo e Guadiana.",
  );
  await expect(rivers(page).getByRole("listitem")).toHaveCount(0);
});

test("um concelho ribeirinho tem o seu rio, e os outros nem o pedem", async ({ page }) => {
  const asked = await fakeRivers(page, {
    "tejo-almourol": [307.52, 260.89],
    "mondego-raiva": [0, 9.7],
  });
  await page.goto("/santarem/golega");
  await expect(rivers(page).getByRole("heading", { name: "Rio Tejo" })).toBeVisible();
  const row = rivers(page).getByRole("listitem");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Tejo em Almourol");
  // Num dia normal, a véspera não interessa.
  await expect(row).toContainText("Cerca de 310 m³/s.");
  await expectAccessible(page);

  // Uma barragem pode não largar água num dia.
  await page.goto("/coimbra/penacova");
  await expect(rivers(page)).toContainText("Mondego na barragem da Raiva");
  await expect(rivers(page)).toContainText("Não saiu água nesse dia.");

  asked.length = 0;
  await page.goto("/lisboa/sintra");
  await expect(page.locator("#avisos")).toBeVisible();
  await expect(rivers(page)).toHaveCount(0);
  expect(asked).toEqual([]);
});

test("sem medições dos rios, diz-se", async ({ page }) => {
  await fakeRivers(page, null);
  await page.goto("/santarem/avisos");
  await expect(rivers(page)).toContainText("Sem medições recentes.");
  await expect(rivers(page).getByRole("link", { name: /InfoÁgua/ })).toBeVisible();
});
