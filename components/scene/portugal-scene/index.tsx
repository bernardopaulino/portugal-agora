"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";

import { useResolvedTheme } from "@/lib/hooks/external";
import { prefersReducedMotion } from "@/lib/hooks/webgl";
import { FOV } from "@/lib/scene/shots";
import type { MapLevel } from "@/lib/state/levels";
import type { SceneFire, SceneQuake } from "@/lib/state/markers";

import { buildDistricts } from "./build-districts";
import { Scene } from "./scene";
import { SceneLabels, type PointedLabel } from "./scene-labels";

export type { SceneKey } from "@/lib/scene/shots";

/*
 * A cena da página inicial: Portugal em relevo, sozinho no escuro, com a
 * cor e a altura de cada distrito a repetir o nível de aviso. É fixa
 * atrás da página; cada secção (marcada com data-scene) tem uma posição
 * de câmara, e a câmara viaja entre elas conforme o scroll, com um leve
 * paralaxe ao rato. Na secção do risco, os distritos mudam para a cor e a
 * altura do risco de incêndio. Só desenha quando algo muda; nada se move
 * sozinho depois da entrada. Com "reduzir movimento", a câmara fica na
 * vista geral e as mudanças são imediatas.
 *
 * Em ecrãs estreitos os painéis ocupam a largura toda; por isso cada
 * secção tem por cima do painel um espaço vazio (marcado com
 * data-scene-frame) e a câmara enquadra o assunto nesse espaço: a
 * distância é a que o faz caber lá e o alvo vai para o centro dele.
 *
 * As contas (vistas, pesos das secções, relevo, etiquetas) estão em
 * lib/scene; aqui ficam o Canvas, as peças da cena e o passo de cada imagem.
 */
export default function PortugalScene({
  levels,
  risk,
  fires,
  quakes,
  focus,
  pointed,
  onPoint,
  onOpen,
  onReady,
  onFailed,
  regionLabels,
  pointedLabel,
}: {
  levels: Record<string, MapLevel>;
  /** Classe de risco de incêndio mais alta de hoje em cada distrito (0 sem dados). */
  risk: Record<string, number>;
  fires: SceneFire[];
  quakes: SceneQuake[];
  /** Página de um distrito: a câmara vai até ele e os outros ficam esbatidos. */
  focus?: string;
  pointed: string | null;
  onPoint: (slug: string | null) => void;
  onOpen: (slug: string) => void;
  onReady: () => void;
  onFailed: () => void;
  regionLabels: { acores: string; madeira: string };
  /**
   * Nome e nível do distrito apontado, para a etiqueta que flutua sobre ele;
   * "open" é o texto da ação que aparece quando foi apontado com o dedo.
   */
  pointedLabel?: PointedLabel;
}) {
  const theme = useResolvedTheme();
  const labels = useRef<HTMLDivElement>(null);
  const [reduced] = useState(() => prefersReducedMotion());
  const [hovering, setHovering] = useState(false);
  // O distrito apontado foi tocado com o dedo: a etiqueta leva a ação "Abrir".
  const [tapped, setTapped] = useState(false);
  const districts = useMemo(() => buildDistricts(), []);
  useEffect(() => () => districts.forEach((d) => d.geometry.dispose()), [districts]);
  const anchor = pointed ? districts.find((d) => d.slug === pointed)?.anchor : undefined;

  return (
    <div className="absolute inset-0" style={{ cursor: hovering ? "pointer" : undefined }}>
      <Canvas
        frameloop="demand"
        flat
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ fov: FOV, near: 10, far: 9000, position: [0, -2000, 2000] }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", () => onFailed());
        }}
        // Um toque fora do país esquece o distrito tocado.
        onPointerMissed={() => {
          if (!tapped) return;
          setTapped(false);
          onPoint(null);
        }}
        aria-hidden
      >
        <Scene
          districts={districts}
          levels={levels}
          risk={risk}
          fires={fires}
          quakes={quakes}
          focus={focus}
          pointed={pointed}
          theme={theme}
          reduced={reduced}
          onHover={(slug) => {
            setHovering(slug !== null);
            setTapped(false);
            onPoint(slug);
          }}
          // Com o dedo, o primeiro toque mostra o distrito e o segundo abre-o.
          onTap={(slug) => {
            if (tapped && pointed === slug) return onOpen(slug);
            setTapped(true);
            onPoint(slug);
          }}
          onOpen={onOpen}
          onReady={onReady}
          labels={labels}
        />
      </Canvas>
      <SceneLabels
        root={labels}
        regionLabels={regionLabels}
        pointed={pointed}
        anchor={anchor}
        pointedLabel={pointedLabel}
        tapped={tapped}
        onOpen={onOpen}
      />
    </div>
  );
}
