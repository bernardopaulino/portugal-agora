"use client";

import { catchError, type ErrorInfo } from "next/error";
import { useEffect } from "react";

import { reportClientError } from "@/lib/errors/client-error";
import { supportsWebGL2 } from "@/lib/hooks/webgl";
import { useI18n } from "@/lib/i18n/client";

/**
 * Se o mapa falhar, fica uma explicação no lugar dele e o resto da página
 * continua: as listas têm a mesma informação. Sem WebGL 2 não há nada a
 * tentar de novo nem a registar; os outros erros sim.
 */
function MapDown(_props: object, { error, reset }: ErrorInfo) {
  const { t } = useI18n();
  const webgl = supportsWebGL2();
  useEffect(() => {
    if (webgl) reportClientError(error);
  }, [webgl, error]);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-surface-2 p-6 text-center">
      <p className="max-w-[45ch] text-base">{webgl ? t.map.failed : t.map.noWebgl}</p>
      {webgl ? (
        <button
          type="button"
          onClick={reset}
          className="min-h-11 rounded-full glass-button px-5 font-display font-medium"
        >
          {t.error.retry}
        </button>
      ) : null}
    </div>
  );
}

export const MapBoundary = catchError(MapDown);
