"use client";

import { Search } from "lucide-react";
import { useState } from "react";

import { useI18n } from "@/lib/i18n/client";

type PlaceSearchDialog = (typeof import("./place-search-dialog"))["PlaceSearchDialog"];

/**
 * Botão da lupa no cabeçalho: procurar um sítio pelo nome (distrito, concelho,
 * freguesia ou localidade). O seletor ao lado só mostra os concelhos do
 * distrito que já está escolhido.
 *
 * A janela só se descarrega quando alguém a quer abrir. Sem next/dynamic: o
 * React segura 300 ms o que aparece por Suspense, e quem começasse logo a
 * escrever perdia as primeiras letras; e, sem rede, a falha do ficheiro
 * deitava abaixo a página em vez de só não abrir a pesquisa.
 */
export function PlaceSearch() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [Dialog, setDialog] = useState<PlaceSearchDialog | null>(null);

  const load = () =>
    import("./place-search-dialog").then(
      (m) => setDialog(() => m.PlaceSearchDialog),
      () => setOpen(false),
    );
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t.search.open}
        title={t.search.open}
        onPointerEnter={() => void load()}
        onFocus={() => void load()}
        onClick={() => {
          setOpen(true);
          void load();
        }}
        className="flex size-11 shrink-0 items-center justify-center rounded-full glass-button"
      >
        <Search aria-hidden className="size-5" />
      </button>
      {Dialog ? <Dialog open={open} onOpenChange={setOpen} /> : null}
    </>
  );
}
