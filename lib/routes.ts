import { getConcelho } from "@/data/concelhos";
import { getDistrict } from "@/data/districts";
import { IN_DISTRICT, NATIONAL } from "@/lib/known-pages";
import type { TopicId } from "@/lib/state/topics";

/**
 * Separa um caminho (sem idioma) no distrito, no concelho e no tema:
 * "/lisboa/avisos" → { district: "lisboa", topic: "/avisos" };
 * "/lisboa/sintra" → { district: "lisboa", concelho: "sintra", topic: "" };
 * "/avisos" → { district: undefined, topic: "/avisos" }; "/lisboa" → topic "".
 */
export function splitDistrictPath(path: string): {
  district?: string;
  concelho?: string;
  topic: string;
} {
  const [, first = "", second, ...rest] = path.split("/");
  if (first && getDistrict(first)) {
    if (second && !rest.length && getConcelho(first, second)) {
      return { district: first, concelho: second, topic: "" };
    }
    const parts = [second, ...rest].filter((p) => p !== undefined);
    return { district: first, topic: parts.length ? `/${parts.join("/")}` : "" };
  }
  return { topic: path === "/" ? "" : path };
}

/**
 * Se um caminho (sem idioma) é uma página que existe. As regras de
 * lib/page-rules.ts (no next.config) mandam os outros para a página 404, sempre a mesma: com o Cache Components não há
 * `dynamicParams = false`, e cada endereço desconhecido (/wp-login.php,
 * /lisboa/xyz…) era gerado a pedido e guardado como ISR, uma "ISR write"
 * por cada endereço que um bot inventasse.
 */
export function isKnownPage(path: string): boolean {
  const clean = path === "/" ? "" : path;
  if (NATIONAL.has(clean)) return true;
  const { district, concelho, topic } = splitDistrictPath(clean || "/");
  if (!district) return false;
  if (concelho) return true;
  return IN_DISTRICT.has(topic);
}

/** Página de cada linha do boletim nacional (o ar fica na página do risco). */
export const topicPage: Record<TopicId, string> = {
  avisos: "/avisos",
  incendios: "/incendios",
  sismos: "/sismos",
  risco: "/risco",
  ar: "/risco",
};
