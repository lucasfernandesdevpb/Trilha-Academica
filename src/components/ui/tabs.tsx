"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TabItem {
  readonly id: string;
  readonly label: string;
  readonly content: ReactNode;
  /** Título impresso antes do conteúdo (todas as abas saem na impressão). `false` se o conteúdo já tem o seu. */
  readonly printTitle?: false;
}

/**
 * Abas acessíveis (padrão WAI-ARIA): ← → Home End movem o foco e ativam a aba.
 * Painéis inativos ficam montados porém ocultos (preservam filtros e medidas).
 */
export function Tabs({
  items,
  label,
  value,
  onValueChange,
}: {
  items: readonly TabItem[];
  label: string;
  /** Modo controlado (opcional): aba ativa e aviso de troca. */
  value?: string;
  onValueChange?: (id: string) => void;
}) {
  const [internal, setInternal] = useState(items[0]?.id ?? "");
  const active = value ?? internal;
  const setActive = (id: string) => {
    if (value === undefined) setInternal(id);
    onValueChange?.(id);
  };
  const baseId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next: Record<string, number> = {
      ArrowRight: (index + 1) % items.length,
      ArrowLeft: (index - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1,
    };
    const target = next[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setActive(items[target]!.id);
    refs.current[target]?.focus();
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Celular: grade de 2 colunas (todas as abas visíveis, sem rolagem); a partir de sm: sublinhado. */}
      <div
        role="tablist"
        aria-label={label}
        className="print:hidden grid grid-cols-2 gap-2 sm:flex sm:gap-1 sm:overflow-x-auto sm:border-b sm:border-border"
      >
        {items.map((item, i) => {
          const selected = item.id === active;
          return (
            <button
              key={item.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              id={`${baseId}-tab-${item.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(item.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "min-h-11 shrink-0 rounded-md border px-3 text-[0.95rem] font-semibold transition-colors",
                "sm:-mb-px sm:rounded-none sm:border-0 sm:border-b-2 sm:bg-transparent sm:px-4",
                selected
                  ? "border-primary bg-primary-soft text-primary sm:border-primary"
                  : "border-border text-text-muted hover:text-text sm:border-transparent",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          id={`${baseId}-panel-${item.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={item.id !== active}
          tabIndex={0}
          className="rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          {/* Na impressão todas as abas saem em sequência: o nome da aba vira o título da seção. */}
          {item.printTitle === false ? null : (
            <p className="mb-4 hidden border-b border-border pb-2 text-xl font-bold text-text print:block" aria-hidden>
              {item.label}
            </p>
          )}
          {item.content}
        </div>
      ))}
    </div>
  );
}
