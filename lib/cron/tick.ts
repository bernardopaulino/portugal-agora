import "server-only";

import { acquire, claim, release } from "@/lib/cache/source-store";
import { getRedis } from "@/lib/cache/redis";
import { pointFromState } from "@/lib/history/points";
import { appendHistory } from "@/lib/history/store";
import {
  eventNotificationsFor,
  freshEvents,
  notableEvents,
  notificationsFor,
  rises,
  warningLevelsOf,
  type WarningLevels,
} from "@/lib/push/changes";
import { sendAll } from "@/lib/push/send";
import { allSubscriptions } from "@/lib/push/subscriptions";
import { getObservationsAndStations, getSea } from "@/lib/sources/registry";
import type { CountryState } from "@/lib/state/aggregate";
import { getState } from "@/lib/state/get-state";

/*
 * O tick: verifica as fontes em atraso, envia as notificações dos avisos novos
 * ou que subiram de nível (e de incêndios importantes e sismos sentidos novos)
 * e, quando passaram 9 min desde o anterior, junta um ponto ao histórico. Corre de três maneiras:
 * - por um agendador externo de 4 em 4 min (Upstash QStash ou cron-job.org,
 *   ver docs/OPERACAO.md), em /api/cron/tick com o segredo: mantém os dados
 *   frescos e as notificações a tempo mesmo com o site fechado;
 * - pelo GitHub Actions, de 10 em 10 min (reforço; o agendamento do GitHub atrasa);
 * - pelo próprio site, depois de responder a /api/state, se ninguém correu
 *   o tick nos últimos 9 min.
 */

/** O nível de cada tipo de aviso em cada área, na última vez. */
const WARNINGS_KEY = "push:warnings";
/** Incêndios e sismos já notificados (ids, os mais recentes primeiro). */
const SEEN_EVENTS_KEY = "push:events";
/** Cadeado do histórico (e sinal, lido em /api/state, de que o tick está a correr). */
export const TICK_LOCK_KEY = "tick:lock";
const TICK_LOCK_SECONDS = 9 * 60;
/**
 * Dois ticks ao mesmo tempo não podem enviar a mesma notificação duas vezes.
 * O cadeado dura tanto como a função pode durar (TICK_MAX_SECONDS): enquanto
 * quem o tem estiver vivo, não expira; se a função morrer, solta-se sozinho.
 */
const PUSH_LOCK_KEY = "push:lock";
/**
 * Igual ao `maxDuration` de app/api/cron/tick e app/api/state (que corre o
 * tick depois de responder). Tem de ser um número escrito em cada rota.
 */
export const TICK_MAX_SECONDS = 60;
const PUSH_LOCK_SECONDS = TICK_MAX_SECONDS;
/** Margem antes do fim: o último envio pode demorar até 10 s, mais gravar e responder. */
const SAFETY_MS = 15_000;

export interface TickResult {
  generatedAt: string;
  recorded: boolean;
  push: { rises: number; sent: number; removed: number; failed: number; skipped: number };
}

/*
 * Entrega "no máximo uma vez": os avisos e os eventos vistos gravam-se antes
 * de enviar. Se a função morrer a meio, as que faltam perdem-se (e contam
 * como `skipped` quando o prazo acaba), mas ninguém recebe a mesma
 * notificação duas vezes. Para um alerta, repetir é pior do que falhar um
 * (a página continua a mostrar o aviso).
 */
async function notify(state: CountryState, deadline: number): Promise<TickResult["push"]> {
  const none = { rises: 0, sent: 0, removed: 0, failed: 0, skipped: 0 };
  const redis = getRedis();
  if (!redis) return none;
  const token = await acquire(PUSH_LOCK_KEY, PUSH_LOCK_SECONDS);
  if (!token) return none;
  try {
    // Avisos novos ou que sobem e incêndios/sismos novos, lidos num só comando.
    const [prev, seen] = await redis.mget<[WarningLevels | null, string[] | null]>(
      WARNINGS_KEY,
      SEEN_EVENTS_KEY,
    );
    const next = warningLevelsOf(state);
    let changes: ReturnType<typeof rises> = [];
    if (next && JSON.stringify(prev) !== JSON.stringify(next)) {
      await redis.set(WARNINGS_KEY, next);
      // Sem registo anterior (a primeira vez), nada é novo: não se notifica o que já lá estava.
      changes = prev ? rises(prev, next) : [];
    }
    // Sem dados dos incêndios ou dos sismos, não se mexe no registo (voltariam a ser "novos").
    const eventsKnown = state.fires.data !== null && state.earthquakes.data !== null;
    const events = eventsKnown ? freshEvents(seen, notableEvents(state)) : null;
    if (events && (events.fresh.length > 0 || seen === null))
      await redis.set(SEEN_EVENTS_KEY, events.seen);
    const fresh = events?.fresh ?? [];
    if (changes.length === 0 && fresh.length === 0) return none;
    const jobs = (await allSubscriptions()).flatMap((subscription) =>
      [
        ...notificationsFor(subscription, changes, state),
        ...eventNotificationsFor(subscription, fresh),
      ].map((payload) => ({ subscription, payload })),
    );
    return { rises: changes.length + fresh.length, ...(await sendAll(jobs, { deadline })) };
  } finally {
    await release(PUSH_LOCK_KEY, token);
  }
}

export async function runTick(): Promise<TickResult> {
  const deadline = Date.now() + TICK_MAX_SECONDS * 1000 - SAFETY_MS;
  // Verifica primeiro as fontes em atraso: o tick não tem ninguém à espera.
  // Observações e mar não entram no estado, mas também têm de estar frescos com o site fechado.
  const [state] = await Promise.all([
    getState("await"),
    getObservationsAndStations("await"),
    getSea("await"),
  ]);
  const push = await notify(state, deadline);
  const recorded =
    (await claim(TICK_LOCK_KEY, TICK_LOCK_SECONDS)) && (await appendHistory(pointFromState(state)));
  return { generatedAt: state.generatedAt, recorded, push };
}

/** Para chamar depois de /api/state: só quando o cadeado do tick (lido no mesmo MGET) está livre. */
export async function maybeTick(): Promise<void> {
  try {
    await runTick();
  } catch (error) {
    console.error("[tick]", error instanceof Error ? error.message : error);
  }
}
