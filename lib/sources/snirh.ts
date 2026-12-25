import "server-only";

import { riverSites } from "@/data/rivers";
import { riverLevel } from "@/lib/rivers/level";
import { localDate } from "@/lib/time/format";

/*
 * Caudal dos rios, medido pela Agência Portuguesa do Ambiente (SNIRH): a média
 * de cada dia, que chega com um ou dois dias de atraso. É o ficheiro CSV que o
 * próprio site oferece ("É permitido o uso dos conteúdos deste site, desde que
 * mencionada a sua fonte").
 */

/** Caudal médio diário no rio e, nas barragens, o da água que sai. */
const PARAMETERS = [1850, 212296818];
/** Dias pedidos: chegam para o mais recente e a véspera, mesmo com atrasos. */
const WINDOW_DAYS = 6;

const DAY_MS = 86_400_000;
const addDays = (day: string, n: number) =>
  new Date(Date.parse(day) + n * DAY_MS).toISOString().slice(0, 10);

/** Todos os pontos num só pedido (~2 KB). */
export function snirhUrl(now: Date): string {
  const today = localDate(now.toISOString());
  const date = (day: string) => day.split("-").reverse().join("/");
  const params = new URLSearchParams({
    sites: riverSites.map((site) => site.station).join(","),
    pars: PARAMETERS.join(","),
    tmin: date(addDays(today, -WINDOW_DAYS)),
    tmax: date(today),
    formato: "csv",
  });
  return `https://snirh.apambiente.pt/snirh/_dadosbase/site/paraCSV/dados_csv.php?${params}`;
}

export interface RiverFlow {
  /** m³/s, em média nesse dia. */
  flow: number;
  /** O do dia anterior. */
  before: number | null;
}

export interface Rivers {
  /** O dia das medições (AAAA-MM-DD), o mesmo para todos os pontos. */
  day: string;
  /** Por ponto (id de data/rivers.ts); falta quem não tenha valor nesse dia. */
  flows: Record<string, RiverFlow>;
}

/** Cada parâmetro ocupa duas colunas: o valor e um sinal que nunca vem preenchido. */
const COLUMNS_PER_SITE = PARAMETERS.length * 2;
/** Há valores impossíveis no SNIRH (75 058 m³/s); o maior caudal conhecido, no Douro, foi de 19 500. */
const MAX_FLOW = 20_000;

/**
 * O ficheiro não traz os nomes das estações: as colunas vêm pela ordem do
 * pedido. Trocar dois rios seria pior do que não ter nenhum, por isso o
 * cabeçalho tem de ser exatamente o esperado.
 */
function checkHeader(rows: string[][]) {
  const names = (rows.find((row) => row[1]?.startsWith("Caudal")) ?? []).slice(1);
  const expected = riverSites.flatMap(() => ["Caudal m", "FLAG", "Caudal efluente", "FLAG"]);
  const last = names.at(-1) === "" ? names.slice(0, -1) : names;
  if (last.length !== expected.length || !expected.every((name, i) => last[i]!.startsWith(name)))
    throw new Error("O SNIRH não devolveu as colunas pedidas");
}

export function normalizeRivers(csv: string): Rivers {
  const rows = csv.split(/\r?\n/).map((line) => line.split(","));
  checkHeader(rows);
  const byDay = new Map(
    rows.flatMap((row) => {
      const date = /^(\d\d)\/(\d\d)\/(\d{4})/.exec(row[0]!);
      return date ? [[`${date[3]}-${date[2]}-${date[1]}`, row]] : [];
    }) as [string, string[]][],
  );
  const flowAt = (day: string, i: number): number | null => {
    const { dam } = riverSites[i]!;
    const cell = byDay.get(day)?.[1 + i * COLUMNS_PER_SITE + (dam ? 2 : 0)];
    const flow = cell ? Number(cell) : NaN;
    // Uma barragem pode não largar água; um rio não pára: está abaixo do que a estação mede (o Tejo, em julho de 2025).
    if (flow === 0 && !dam) return null;
    return flow >= 0 && flow < MAX_FLOW ? flow : null;
  };

  // O dia mais recente em que pelo menos metade dos pontos já tem valor.
  const day = [...byDay.keys()]
    .sort()
    .findLast(
      (d) => riverSites.filter((_, i) => flowAt(d, i) !== null).length * 2 >= riverSites.length,
    );
  if (!day) throw new Error("O SNIRH não tem medições recentes");

  return {
    day,
    flows: Object.fromEntries(
      riverSites.flatMap((site, i) => {
        const flow = flowAt(day, i);
        const before = flowAt(addDays(day, -1), i);
        if (flow === null) return [];
        // Depois de uma falha, o primeiro valor é às vezes um disparate: um caudal alto espera pelo dia seguinte.
        if (before === null && riverLevel(flow, site.limits) > 0) return [];
        return [[site.id, { flow, before }]];
      }),
    ),
  };
}

/** Uma medição de há mais de 3 dias já não diz nada sobre o rio. */
const MAX_AGE_DAYS = 3;

export const dropOldRivers = (data: Rivers, now: Date): Rivers =>
  data.day < addDays(localDate(now.toISOString()), -MAX_AGE_DAYS) ? { ...data, flows: {} } : data;
