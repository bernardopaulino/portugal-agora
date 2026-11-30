import { frameFromRect, type SectionBox } from "@/lib/scene/sections";
import type { Frame, SceneKey } from "@/lib/scene/shots";

/*
 * O que a cena lê da página a cada passo: as secções (data-scene), os
 * espaços para o mapa (data-scene-frame) e o cabeçalho fixo.
 */

/** Um espaço para o mapa, em fração da altura do ecrã. */
export function frameOf(el: Element | null): Frame | undefined {
  if (!el) return undefined;
  const r = el.getBoundingClientRect();
  return frameFromRect(r.top, r.height, innerHeight);
}

/** O espaço da página de um distrito (o primeiro da página). */
export const pageFrame = () => frameOf(document.querySelector("[data-scene-frame]"));

/** As secções da página, medidas agora, cada uma com o seu espaço para o mapa. */
export function readSections(): SectionBox[] {
  const out: SectionBox[] = [];
  for (const el of document.querySelectorAll<HTMLElement>("[data-scene]")) {
    const r = el.getBoundingClientRect();
    // Secções escondidas não contam (nem se mede o espaço delas).
    if (r.height === 0) continue;
    out.push({
      key: el.dataset.scene as SceneKey,
      top: r.top,
      bottom: r.bottom,
      height: r.height,
      frame: frameOf(el.querySelector("[data-scene-frame]")),
    });
  }
  return out;
}

/** Até onde desce o cabeçalho fixo, em px (0 sem cabeçalho). */
export const headerBottom = () =>
  document.querySelector("[data-site-header]")?.getBoundingClientRect().bottom ?? 0;
