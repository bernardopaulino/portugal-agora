import { clientErrorSchema } from "@/lib/errors/client-error";

/**
 * Recebe os erros das páginas (app/[lang]/error.tsx e app/global-error.tsx) e
 * escreve-os nos logs da Vercel, ao lado dos do servidor. O pedido é público:
 * só aceita três campos curtos, vindos do próprio site, e no máximo alguns por
 * minuto em cada instância, para ninguém encher os logs.
 */

const MAX_PER_MINUTE = 20;
let windowStart = 0;
let count = 0;

function allowed(now: number): boolean {
  if (now - windowStart > 60_000) {
    windowStart = now;
    count = 0;
  }
  count += 1;
  return count <= MAX_PER_MINUTE;
}

const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin")
    return new Response(null, { status: 403, headers: noStore });
  const text = await request.text();
  let body: unknown = null;
  try {
    body = text.length <= 2000 ? JSON.parse(text) : null;
  } catch {}
  const parsed = clientErrorSchema.safeParse(body);
  if (!parsed.success) return new Response(null, { status: 400, headers: noStore });
  // JSON.stringify: uma linha só, sem quebras que imitem outras entradas do log.
  if (allowed(Date.now())) console.error("[erro no browser]", JSON.stringify(parsed.data));
  return new Response(null, { status: 204, headers: noStore });
}
