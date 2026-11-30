import { ArrowRight } from "lucide-react";
import type { RefObject } from "react";

import { mapFrames } from "@/data/map-shapes";
import { regionLabelPoint } from "@/lib/scene/world";
import { cn } from "@/lib/utils";

export interface PointedLabel {
  name: string;
  level: string;
  open: string;
}

/**
 * As etiquetas em HTML por cima da cena: os nomes das caixas das ilhas e a
 * do distrito apontado. Aqui só se dizem onde estão no viewBox (data-x,
 * data-y); a posição no ecrã e a opacidade acertam-se a cada passo
 * (step-labels).
 */
export function SceneLabels({
  root,
  regionLabels,
  pointed,
  anchor,
  pointedLabel,
  tapped,
  onOpen,
}: {
  root: RefObject<HTMLDivElement | null>;
  regionLabels: { acores: string; madeira: string };
  pointed: string | null;
  /** O ponto do distrito apontado, no viewBox. */
  anchor?: [number, number];
  pointedLabel?: PointedLabel;
  /** O distrito apontado foi tocado com o dedo: a etiqueta leva a ação "Abrir". */
  tapped: boolean;
  onOpen: (slug: string) => void;
}) {
  const tappedLabel = tapped && pointed !== null;
  return (
    <div ref={root} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {(["acores", "madeira"] as const).map((r) => {
        const [x, y] = regionLabelPoint(mapFrames[r]);
        return (
          <span
            key={r}
            data-x={x}
            data-y={y}
            className="absolute top-0 left-0 kicker whitespace-nowrap"
            style={{ translate: "0 -100%" }}
          >
            {regionLabels[r]}
          </span>
        );
      })}
      {anchor && pointedLabel ? (
        // Tocada com o dedo, a etiqueta também abre o distrito (o segundo toque no mapa faz o mesmo).
        <span
          key={pointed}
          data-x={anchor[0]}
          data-y={anchor[1]}
          data-slug={pointed ?? undefined}
          className={cn(
            "caption-in absolute top-0 left-0 flex flex-col rounded-xl px-3 py-1.5 whitespace-nowrap glass-strong",
            tappedLabel && "pointer-events-auto min-h-11 cursor-pointer",
          )}
          style={{ translate: "-50% -110%" }}
          onClick={tappedLabel ? () => onOpen(pointed) : undefined}
        >
          <span className="font-display text-base font-semibold text-ink">{pointedLabel.name}</span>
          <span className="kicker">{pointedLabel.level}</span>
          {tappedLabel ? (
            <span className="mt-1 inline-flex items-center gap-1 font-display text-sm font-semibold text-accent">
              {pointedLabel.open} <ArrowRight className="size-3.5" />
            </span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
