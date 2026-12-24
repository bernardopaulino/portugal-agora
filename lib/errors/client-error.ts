import { z } from "zod";

/*
 * O registo dos erros que partem uma página no browser. Sem ele, um erro só
 * se conhecia se alguém se queixasse. Vai o mínimo para o encontrar: a
 * mensagem do erro, a página (sem a parte da pesquisa) e o código do Next.
 * Nada de quem o viu: nem browser, nem endereço, nem identificador.
 */

export const clientErrorSchema = z.strictObject({
  message: z.string().min(1).max(300),
  path: z.string().max(200).regex(/^\//),
  digest: z.string().max(100).optional(),
});

export type ClientError = z.infer<typeof clientErrorSchema>;

/** O valor lançado pode não ser um Error (ver error.md do Next). */
export function toClientError(error: unknown, pathname: string): ClientError {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  const digest =
    typeof error === "object" && error !== null && "digest" in error ? error.digest : undefined;
  return {
    message: message.slice(0, 300) || "Erro sem mensagem",
    path: pathname.slice(0, 200),
    ...(typeof digest === "string" ? { digest: digest.slice(0, 100) } : {}),
  };
}

/** Envia o erro ao site, sem esperar pela resposta; se falhar, paciência. */
export function reportClientError(error: unknown): void {
  try {
    void fetch("/api/client-error", {
      method: "POST",
      keepalive: true,
      credentials: "omit",
      body: JSON.stringify(toClientError(error, location.pathname)),
    }).catch(() => undefined);
  } catch {}
}
