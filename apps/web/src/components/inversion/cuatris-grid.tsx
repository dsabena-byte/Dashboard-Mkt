"use client";
import { useState, type ReactNode } from "react";

// Grilla de cuatrimestres + card del consolidado anual que se despliega a la derecha.
export function CuatrisGrid({ children, anual }: { children: ReactNode; anual: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className={`grid gap-4 ${abierto ? "lg:grid-cols-4" : "lg:grid-cols-[1fr_1fr_1fr_auto]"}`}>
      {children}
      {abierto ? (
        <div className="relative">
          <button type="button" onClick={() => setAbierto(false)} className="absolute -right-2 -top-2 z-10 rounded-full border bg-card px-1.5 text-xs text-muted-foreground hover:bg-muted" title="Ocultar consolidado anual">✕</button>
          {anual}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="flex items-center justify-center rounded-xl border bg-card px-2 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground shadow-sm hover:bg-muted lg:[writing-mode:vertical-rl]"
        >
          Consolidado anual ›
        </button>
      )}
    </div>
  );
}
