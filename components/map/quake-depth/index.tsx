"use client";

import { Canvas } from "@react-three/fiber";
import { useId, useMemo, useRef, useState } from "react";
import type * as THREE from "three";

import { mapColors } from "@/components/status/severity";
import { getDistrict, type Region } from "@/data/districts";
import { boundsCenter, depthBoundsFor, localProjection } from "@/lib/geo/projection";
import { DEPTH_EXAGGERATION, depthGrid } from "@/lib/geo/scales";
import { useResolvedTheme } from "@/lib/hooks/external";
import { useI18n } from "@/lib/i18n/client";
import { FOV } from "@/lib/map/quake-depth-camera";
import {
  blockBottom,
  blockExtent,
  blockRadius,
  concelhoOutlines,
  deepestKm,
  districtOutlines,
  homeTarget,
  quakeMarks,
  quakesInBlock,
} from "@/lib/map/quake-depth-scene";
import { isSameSelection, type OnSelect, type Selection } from "@/lib/selection";
import type { EarthquakeEvent } from "@/lib/sources/types";

import { CameraControls } from "./camera-controls";
import { Crust } from "./crust";
import { DepthLabels } from "./depth-labels";
import { LabelAnchors } from "./label-anchors";
import { Marks } from "./marks";
import { palettes } from "./palette";
import { Rig, type RigApi } from "./rig";
import { SceneBoundary } from "./scene-boundary";
import { useMounted } from "./use-mounted";
import { useOrbitInput } from "./use-orbit-input";
import { useOutlines } from "./use-outlines";
import { useStructural } from "./use-structural";
import { useWheelZoom } from "./use-wheel-zoom";

/*
 * Vista "Profundidade" do mapa dos sismos: um bloco de crosta da região,
 * com o nível do mar como plano translúcido, os limites dos distritos por
 * cima e cada sismo à sua profundidade, por baixo do epicentro. Só desenha
 * quando algo muda (frameloop="demand"); a câmara só se move quando a
 * pessoa a move ou escolhe um sismo. Carregada só quando se escolhe 3D,
 * para o three nunca entrar nas outras páginas.
 */
export default function QuakeDepth({
  quakes,
  region,
  focus,
  selection,
  onSelect,
  onClear,
  generatedAt,
  onFailed,
}: {
  /** Os sismos da página (num distrito, só os dele). */
  quakes: EarthquakeEvent[];
  region: Region;
  /** Distrito da página: o seu contorno fica mais forte. */
  focus?: string;
  selection: Selection | null;
  onSelect: OnSelect;
  onClear: () => void;
  generatedAt: string;
  /** O WebGL falhou ou perdeu o contexto: o mapa 2D volta. */
  onFailed: () => void;
}) {
  const { t } = useI18n();
  const theme = useResolvedTheme();
  const palette = palettes[theme];
  const hintId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const rig = useRef<RigApi | null>(null);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const [hovering, setHovering] = useState(false);
  const mounted = useMounted();
  const { districts, concelhos } = useOutlines(focus);
  const hint = useWheelZoom(wrap, rig);
  const { onPointerDown, onKeyDown } = useOrbitInput(rig);

  // Numa página de distrito, o bloco é o do distrito, não o da região inteira.
  const bounds = depthBoundsFor(region, focus);
  const projection = useMemo(
    () => localProjection(boundsCenter(bounds), DEPTH_EXAGGERATION),
    [bounds],
  );
  const { halfW, halfD, kmPerPx } = useMemo(
    () => blockExtent(projection, bounds),
    [projection, bounds],
  );

  const shown = quakesInBlock(quakes, region, bounds);
  const deepest = deepestKm(shown);
  const grid = useStructural(depthGrid(deepest ?? 0));
  const { bottom, radius } = useMemo(() => {
    const bottom = blockBottom(grid);
    return { bottom, radius: blockRadius(halfW, halfD, bottom) };
  }, [grid, halfW, halfD]);
  const home = useMemo(() => homeTarget(bottom), [bottom]);

  // Recalculados a cada render; a cena só os vê mudar quando o conteúdo muda.
  const marks = useStructural(
    quakeMarks(shown, {
      projection,
      kmPerPx,
      now: Date.parse(generatedAt),
      colors: mapColors[theme],
    }),
  );
  const selectedId = selection?.type === "event" ? selection.id : null;
  const focusPoint = useStructural(marks.find((m) => m.id === selectedId)?.position ?? null);

  const [districtLines, focusLines] = useMemo(
    () => districtOutlines(districts, region, focus, projection, halfW, halfD),
    [districts, region, focus, projection, halfW, halfD],
  );
  const concelhoLines = useMemo(
    () => concelhoOutlines(concelhos, focus, projection, halfW, halfD),
    [concelhos, focus, projection, halfW, halfD],
  );

  // O contexto WebGL perdeu-se (driver, memória): volta ao mapa 2D. Ao
  // desmontar, o R3F força a perda do contexto; isso não conta como falha.
  const onCreated = ({ gl }: { gl: THREE.WebGLRenderer }) => {
    gl.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      setTimeout(() => {
        if (mounted.current) onFailed();
      }, 0);
    });
  };

  const pick = (id: string) => {
    const q = shown.find((x) => x.id === id);
    if (!q?.coordinates) return;
    const next: Selection = { type: "event", id, coordinates: q.coordinates, region };
    if (isSameSelection(selection, next)) onClear();
    else onSelect(next);
  };

  // Para os testes: quanto dura a viagem da câmara e se já chegou.
  const onMove = (duration: number) => {
    if (!wrap.current) return;
    wrap.current.dataset.cameraDuration = String(duration);
    wrap.current.dataset.cameraArrived = "false";
  };
  const onArrive = () => {
    if (wrap.current) wrap.current.dataset.cameraArrived = "true";
  };

  const focusDistrict = focus ? getDistrict(focus) : undefined;
  const label = t.view3d.depthAria(
    focusDistrict ? t.districtName(focusDistrict) : t.map.regions[region],
    shown.length,
    deepest === null ? null : Math.round(deepest),
  );

  return (
    <div className="relative h-full w-full">
      <div
        ref={wrap}
        role="img"
        aria-label={label}
        aria-describedby={hintId}
        tabIndex={0}
        data-testid="quake-depth"
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        className="h-full w-full touch-pan-y select-none focus-visible:-outline-offset-4"
        style={{ cursor: hovering ? "pointer" : "grab" }}
      >
        <SceneBoundary onError={onFailed}>
          <Canvas
            frameloop="demand"
            flat
            dpr={[1, 2]}
            gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
            camera={{ fov: FOV, near: 1, far: 100_000, position: [0, 600, 600] }}
            onCreated={onCreated}
          >
            <ambientLight intensity={2.2} />
            <directionalLight position={[-radius, radius * 2, radius]} intensity={1.4} />
            <Rig
              entryKey={`${region}|${focus ?? ""}`}
              apiRef={rig}
              home={home}
              radius={radius}
              focusPoint={focusPoint}
              onMove={onMove}
              onArrive={onArrive}
            />
            <LabelAnchors labels={labels} depths={grid} halfW={halfW} halfD={halfD} />
            <Crust
              halfW={halfW}
              halfD={halfD}
              grid={grid}
              bottom={bottom}
              districtLines={districtLines}
              focusLines={focusLines}
              concelhoLines={concelhoLines}
              palette={palette}
            />
            <Marks
              marks={marks}
              selectedId={selectedId}
              hitRadius={kmPerPx * 14}
              ink={palette.ink}
              accent={palette.accent}
              onPick={pick}
              onHover={setHovering}
            />
          </Canvas>
        </SceneBoundary>
      </div>
      <p id={hintId} className="sr-only">
        {t.view3d.keysHint}
      </p>
      <DepthLabels grid={grid} labels={labels} />
      <CameraControls rig={rig} />
      {hint ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink/60 p-6 text-center font-display text-lg font-semibold text-bg">
          {hint}
        </div>
      ) : null}
    </div>
  );
}
