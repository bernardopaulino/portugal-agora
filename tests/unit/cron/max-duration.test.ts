import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { TICK_MAX_SECONDS } from "@/lib/cron/tick";

/*
 * O `maxDuration` de uma rota tem de ser um número escrito no ficheiro (o
 * Next lê-o sem correr o código), por isso não pode importar
 * TICK_MAX_SECONDS. Este teste garante que os dois não se desencontram.
 */
describe("prazo das rotas que correm o tick", () => {
  it.each(["app/api/cron/tick/route.ts", "app/api/state/route.ts"])("%s", (file) => {
    const source = readFileSync(file, "utf8");
    expect(source).toMatch(new RegExp(`export const maxDuration = ${TICK_MAX_SECONDS};`));
  });
});
