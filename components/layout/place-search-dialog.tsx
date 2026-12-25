"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { Dialog } from "@base-ui/react/dialog";
import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import useSWR from "swr";

import { useI18n } from "@/lib/i18n/client";
import { MAX_RESULTS, searchPlaces, type Localities, type Place } from "@/lib/search/places";

import { startNavigationFeedback } from "./navigation-progress";

const fetchLocalities = async (url: string): Promise<Localities> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};

/**
 * A janela da pesquisa: um campo e a lista de sítios que vai correspondendo. O
 * primeiro fica logo escolhido, por isso basta escrever e carregar em Enter; as
 * setas mudam de resultado e o Esc fecha.
 *
 * Os concelhos e distritos já vêm com o código. As freguesias e localidades
 * são um ficheiro à parte (~70 KB), pedido ao abrir: enquanto não chega, ou se
 * falhar, a pesquisa funciona com os concelhos.
 */
export function PlaceSearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, path } = useI18n();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const { data: localities, error } = useSWR(
    open ? "/geo/localidades.json" : null,
    fetchLocalities,
    { revalidateOnFocus: false, revalidateIfStale: false, keepPreviousData: true },
  );
  const results = searchPlaces(query, t, localities);
  const none = localities ? t.search.none : error ? t.search.noneYet : t.search.loading;
  const many = results.length > MAX_RESULTS ? t.search.many(results.length) : null;

  const change = (next: boolean) => {
    onOpenChange(next);
    if (!next) setQuery("");
  };
  const go = (place: Place) => {
    const href = path(`/${place.path}`);
    change(false);
    startNavigationFeedback(href);
    router.push(href);
  };

  return (
    <Dialog.Root open={open} onOpenChange={change}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-[color-mix(in_srgb,var(--bg)_70%,transparent)]" />
        {/* No topo do ecrã, e não ao centro: no telemóvel o teclado tapa a metade de baixo. */}
        <Dialog.Popup
          initialFocus={input}
          className="fixed inset-x-3 top-3 z-50 mx-auto flex max-h-[calc(100dvh-1.5rem)] max-w-xl flex-col gap-3 rounded-2xl border border-glass-line bg-bg p-4 text-ink shadow-2xl sm:top-24 sm:max-h-[calc(100dvh-8rem)] sm:p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <Dialog.Title className="font-display text-xl font-semibold tracking-[-0.02em]">
              {t.search.title}
            </Dialog.Title>
            <Dialog.Close
              aria-label={t.search.close}
              className="flex size-11 shrink-0 items-center justify-center rounded-full glass-button"
            >
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>
          <Autocomplete.Root
            inline
            open
            mode="none"
            autoHighlight="always"
            items={results}
            filter={null}
            value={query}
            onValueChange={(value, details) => {
              // Escolher um resultado muda de página; o texto do campo só muda ao escrever.
              if (details.reason !== "item-press") setQuery(value);
            }}
            itemToStringValue={(place: Place) => place.name}
          >
            <label className="relative flex items-center">
              <span className="sr-only">{t.search.label}</span>
              <Search
                aria-hidden
                className="pointer-events-none absolute left-4 size-5 text-ink-2"
              />
              <Autocomplete.Input
                ref={input}
                type="text"
                enterKeyHint="go"
                autoCapitalize="words"
                autoCorrect="off"
                spellCheck={false}
                placeholder={t.search.placeholder}
                className="h-12 w-full rounded-full border border-line bg-surface-2 pr-4 pl-12 text-lg text-ink placeholder:text-ink-2"
              />
            </label>
            <Autocomplete.Status className="text-base text-ink-2">
              {query.trim() === "" ? t.search.hint : results.length === 0 ? none : many}
            </Autocomplete.Status>
            <Autocomplete.List
              aria-label={t.search.results}
              className="flex min-h-0 flex-col gap-1 overflow-y-auto overscroll-contain data-empty:hidden"
            >
              {(place: Place) => (
                <Autocomplete.Item
                  key={place.path}
                  value={place}
                  onClick={() => go(place)}
                  className="flex min-h-12 cursor-pointer items-baseline justify-between gap-3 rounded-xl px-4 py-2.5 select-none data-highlighted:bg-ink/10 data-highlighted:outline-2 data-highlighted:-outline-offset-2 data-highlighted:outline-accent"
                >
                  <span className="min-w-0 text-lg leading-tight font-semibold">{place.name}</span>
                  <span className="shrink-0 text-right text-sm text-ink-2">{place.detail}</span>
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Root>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
