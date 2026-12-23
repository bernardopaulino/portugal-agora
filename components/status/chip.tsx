"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

import { cn } from "@/lib/utils";

function chipClass(on: boolean, className?: string) {
  return cn(
    "inline-flex min-h-11 items-center gap-2 rounded-full border px-3 font-display text-base font-medium tracking-[-0.01em] transition-colors sm:px-4",
    on
      ? "border-[color-mix(in_srgb,var(--accent)_55%,transparent)] bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] text-ink shadow-[0_0_24px_-8px_var(--glow)]"
      : "glass-button",
    className,
  );
}

/** Botão em pílula que se liga e desliga sozinho (os extras das notificações). */
export function Chip({
  pressed,
  onClick,
  children,
  disabled,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={pressed}
      onClick={onClick}
      className={chipClass(
        pressed,
        "disabled:cursor-not-allowed disabled:border-dashed disabled:text-ink-2",
      )}
    >
      {children}
    </button>
  );
}

/**
 * Uma escolha entre várias, em pílulas (mapa, histórico e notificações). É um
 * grupo de rádio a sério: uma só paragem do Tab, e as setas mudam a escolha.
 */
export function ChipGroup<T extends string>({
  label,
  showLabel = false,
  value,
  onChange,
  options,
  disabled,
}: {
  label: string;
  /** Mostra também a etiqueta, antes das pílulas. */
  showLabel?: boolean;
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: React.ReactNode; disabled?: boolean }[];
  disabled?: boolean;
}) {
  return (
    <RadioGroup<T>
      aria-label={label}
      value={value}
      onValueChange={(next) => onChange(next)}
      disabled={disabled}
      className="flex flex-wrap items-center gap-2"
    >
      {showLabel ? <span className="mr-1 text-base text-ink-2">{label}</span> : null}
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className={chipClass(
            option.value === value,
            "cursor-default select-none data-disabled:cursor-not-allowed data-disabled:border-dashed data-disabled:text-ink-2",
          )}
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
