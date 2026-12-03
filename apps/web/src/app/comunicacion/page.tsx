import { DashTabBar } from "@/components/diagnostico/dash-tabs";
import { PlanComunicacion, type Vista } from "@/components/comunicacion/plan-comunicacion";
import { anioPlan } from "@/components/pauta/plan-otros-dash";
import { getPlanComunicacion } from "@/lib/comunicacion-server";
import { getPlanAnual } from "@/lib/plan-medios-anual-server";
import { puedeEditarActual } from "@/lib/usuarios-server";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

const VISTAS: { key: Vista; label: string }[] = [
  { key: "gantt", label: "Plan anual" },
  { key: "calendario", label: "Calendario del mes" },
  { key: "produccion", label: "Producción de piezas" },
];

export default async function ComunicacionPage({ searchParams }: { searchParams?: { tab?: string } }) {
  const anio = anioPlan();
  const vista = (VISTAS.find((v) => v.key === searchParams?.tab)?.key ?? "gantt") as Vista;
  const [plan, medios, editor] = await Promise.all([getPlanComunicacion(), getPlanAnual(anio), puedeEditarActual("marketing")]);
  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">Plan de Comunicación {anio}</h2>
        <p className="text-sm text-muted-foreground">
          Lanzamientos, campañas y contenidos del año, con las piezas a producir para cada uno: canal, responsable, fechas, prioridad y
          estado. Al pie del plan anual, la inversión del Plan de Medios {anio} por mes.
        </p>
      </header>
      <DashTabBar items={VISTAS.map((v) => ({ ...v, href: `/comunicacion?tab=${v.key}` }))} active={vista} />
      {plan.error ? (
        <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{plan.error}</p>
      ) : (
        <PlanComunicacion
          vista={vista}
          anio={anio}
          acciones={plan.acciones}
          editor={editor}
          bgt={medios.config.bgt}
          offPct={medios.config.offPct}
          mediosPlan={medios.config.medios.map((m) => m.medio)}
        />
      )}
    </div>
  );
}
