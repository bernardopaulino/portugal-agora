import type { RefObject } from "react";

import { useI18n } from "@/lib/i18n/client";

/**
 * Escala de profundidade: texto real por cima do canvas, não desenhado em
 * WebGL. Começa invisível; o LabelAnchors, dentro da cena, põe cada
 * etiqueta no sítio a cada fotograma.
 */
export function DepthLabels({
  grid,
  labels,
}: {
  grid: number[];
  labels: RefObject<(HTMLSpanElement | null)[]>;
}) {
  const { t } = useI18n();
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {grid.map((depth, i) => (
        <span
          key={depth}
          ref={(el) => {
            labels.current[i] = el;
          }}
          className="invisible absolute top-0 left-0 rounded-sm bg-surface px-1.5 text-sm whitespace-nowrap text-ink-2"
        >
          {depth === 0 ? t.view3d.seaLevel : t.view3d.km(depth)}
        </span>
      ))}
    </div>
  );
}
