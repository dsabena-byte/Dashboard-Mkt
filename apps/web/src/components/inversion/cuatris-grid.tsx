"use client";
import { useState, type ReactNode } from "react";

// Cuatrimestres + botón a la derecha que cambia la vista al consolidado anual (solo esa card, ancha y legible).
export function CuatrisGrid({ children, anual }: { children: ReactNode; anual: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  if (abierto)
    return (
      <div className="space-y-2">
        <button type="button" onClick={() => setAbierto(false)} className="rounded-md border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground shadow-sm hover:bg-muted">
          ‹ Ver cuatrimestres
        </button>
        <div className="max-w-[21rem]">{anual}</div>
      </div>
    );
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1fr_auto]">
      {children}
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="flex items-center justify-center rounded-xl border bg-card px-2 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground shadow-sm hover:bg-muted lg:[writing-mode:vertical-rl]"
      >
        Consolidado anual ›
      </button>
    </div>
  );
}
