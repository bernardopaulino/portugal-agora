import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Espera que as entradas animadas acabem (nada anda em loop, por isso acabam sempre). */
export async function settle(page: Page) {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== "running" && !a.pending),
  );
}

export async function expectAccessible(page: Page) {
  // A meio de uma entrada, o texto ainda está transparente e o contraste baixaria.
  await settle(page);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    // O canvas do mapa é complementar; a mesma informação está nas listas.
    .exclude(".maplibregl-canvas")
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
}

// Com Cache Components, o Next mantém a página anterior escondida (React <Activity>)
// para o "voltar" ser instantâneo; por isso procuramos o título visível pelo papel.
export const pageTitle = (page: Page) => page.getByRole("heading", { level: 1 });

// O seletor existe duas vezes no HTML (cabeçalho em computador, linha própria em
// telemóvel); getByRole só encontra o que está visível.
// Espera que o seletor já reaja (data-ready): escolher antes disso, com a máquina
// carregada pelos testes em paralelo, podia perder-se.
export const picker = (page: Page, name = "Escolher distrito ou região") =>
  page.getByRole("combobox", { name }).and(page.locator("[data-ready]"));

/** Erros na consola e erros de página durante o teste. */
export function consoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}
