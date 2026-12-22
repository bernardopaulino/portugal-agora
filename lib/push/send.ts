import "server-only";

import webpush from "web-push";

import { env } from "@/lib/config/env";

import type { PushPayload } from "./changes";
import { isPushService, removeSubscription, type StoredSubscription } from "./subscriptions";

/** Um serviço de push que não responde não pode prender o tick. */
const SEND_TIMEOUT_MS = 10_000;
/**
 * Envios em simultâneo. Sem teto, 10 000 subscrições eram 10 000 ligações
 * HTTPS abertas ao mesmo tempo numa só função.
 */
export const SEND_CONCURRENCY = 50;

let configured = false;

function configure(): boolean {
  const e = env();
  if (!e.NEXT_PUBLIC_VAPID_PUBLIC_KEY || !e.VAPID_PRIVATE_KEY) return false;
  if (!configured) {
    webpush.setVapidDetails(
      `mailto:${e.CONTACT_EMAIL ?? "geral@portugalagora.pt"}`,
      e.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
      e.VAPID_PRIVATE_KEY,
    );
    configured = true;
  }
  return true;
}

export interface SendResult {
  sent: number;
  removed: number;
  failed: number;
  /** Não chegaram a sair: o prazo acabou antes (ver `deadline`). */
  skipped: number;
}

/**
 * Envia as notificações, no máximo SEND_CONCURRENCY de cada vez. Uma
 * subscrição que o serviço de push dá como desaparecida (404/410: a pessoa
 * desligou as notificações ou limpou o browser) é apagada.
 *
 * `deadline` (hora em ms): depois dela não começa nenhum envio novo, para a
 * função acabar antes de a plataforma a matar. Os que ficam por enviar
 * contam como `skipped` (e aparecem no registo), em vez de desaparecerem
 * sem rasto.
 */
export async function sendAll(
  jobs: { subscription: StoredSubscription; payload: PushPayload }[],
  { deadline = Infinity }: { deadline?: number } = {},
): Promise<SendResult> {
  if (!configure()) return { sent: 0, removed: 0, failed: jobs.length, skipped: 0 };
  let sent = 0;
  let removed = 0;
  let failed = 0;
  let next = 0;

  async function sendOne({ subscription, payload }: (typeof jobs)[number]) {
    // Subscrições guardadas antes da lista de serviços de push: não se envia, apaga-se.
    if (!isPushService(subscription.subscription.endpoint)) {
      await removeSubscription(subscription.subscription.endpoint);
      removed += 1;
      return;
    }
    try {
      await webpush.sendNotification(subscription.subscription, JSON.stringify(payload), {
        TTL: 6 * 3600,
        urgency: "high",
        timeout: SEND_TIMEOUT_MS,
      });
      sent += 1;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await removeSubscription(subscription.subscription.endpoint);
        removed += 1;
      } else failed += 1;
    }
  }

  // Cada "trabalhador" tira o envio seguinte da fila até ela acabar ou o prazo chegar.
  async function worker() {
    while (next < jobs.length && Date.now() < deadline) {
      const job = jobs[next++]!;
      // Um erro inesperado (ex.: o Redis ao apagar) não pode parar o trabalhador.
      await sendOne(job).catch(() => {
        failed += 1;
      });
    }
  }

  await Promise.all(Array.from({ length: Math.min(SEND_CONCURRENCY, jobs.length) }, worker));
  const skipped = jobs.length - next;
  if (skipped > 0) console.error(`[push] prazo esgotado: ${skipped} notificações por enviar`);
  return { sent, removed, failed, skipped };
}
