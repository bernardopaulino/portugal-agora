/*
 * Ajudas de gramática partilhadas pelos dicionários: artigos e preposições
 * do português, plurais e listas ("a, b e c").
 */

/** Capitais de distrito que levam artigo: "no Porto", "na Guarda", "no Funchal". */
const capitalArticle: Record<string, "o" | "a"> = { Porto: "o", Guarda: "a", Funchal: "o" };

/** "em Lisboa" / "no Porto", "para Lisboa" / "para o Porto". */
export function ptCapital(prep: "em" | "para", name: string): string {
  const a = capitalArticle[name];
  if (!a) return `${prep} ${name}`;
  return prep === "em" ? `${a === "o" ? "no" : "na"} ${name}` : `para ${a} ${name}`;
}

/** "em" com o artigo que a zona de aviso pede: "nos Açores, Grupo Central", "na Madeira, costa norte", "no Porto". */
export function ptInArea(label: string): string {
  if (label.startsWith("Açores")) return "nos ";
  if (label.startsWith("Madeira")) return "na ";
  if (label === "Porto") return "no ";
  if (label === "Guarda") return "na ";
  return "em ";
}

/** "em Lisboa" → "de Lisboa", "no Porto" → "do Porto", "nos Açores" → "dos Açores". */
export const ofPlace = (inName: string) =>
  inName.replace(
    /^(em|no|na|nos|nas) /,
    (_, p: string) => ({ em: "de ", no: "do ", na: "da ", nos: "dos ", nas: "das " })[p] ?? "de ",
  );

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function joinWith(and: string) {
  return (items: string[]) =>
    items.length <= 1
      ? (items[0] ?? "")
      : `${items.slice(0, -1).join(", ")} ${and} ${items.at(-1)}`;
}

/** Primeira letra em maiúscula: "red" → "Red". */
export function capitalizeEn(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
