/**
 * Todo o texto que o site escreve, em português e em inglês. As frases
 * que dependem de números são funções. O texto que vem das fontes (IPMA,
 * Fogos.pt) passa por `term`, que traduz o vocabulário conhecido e deixa
 * o resto como está.
 *
 * pt.ts é a referência (o tipo `Dictionary` é o dele); en.ts tem o mesmo
 * tipo, por isso o TypeScript avisa se faltar alguma frase em inglês. As
 * ajudas de gramática partilhadas estão em grammar.ts.
 */
import type { Locale } from "@/lib/i18n/locales";

import { en } from "./en";
import { pt, type Dictionary } from "./pt";

export type { Dictionary };

export const dictionaries: Record<Locale, Dictionary> = { pt, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
