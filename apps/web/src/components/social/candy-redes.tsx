import { KpiCard } from "@/components/kpi-card";
import { IgOrganicSection } from "@/components/social/ig-organic-section";
import { getCandyRedes } from "@/lib/candy-redes";

const n = (v: number | null) => (v == null ? "—" : v.toLocaleString("es-AR"));

export async function CandyRedes({ range }: { range: { from: string; to: string } }) {
  const r = await getCandyRedes(range);
  if (!r.ok) {
    return (
      <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
        {r.motivo === "sin_acceso" ? (
          <>
            <p className="font-medium">Todavía no podemos leer las Páginas de Candy.</p>
            <p className="mt-1">
              El usuario del sistema que usa el tablero para leer Meta ve {r.paginasVistas ?? 0} Página(s) y ninguna es de Candy.
              En business.facebook.com → Configuración del negocio → Usuarios del sistema → elegí el usuario del tablero →
              «Asignar activos» → Páginas → Candy Argentina (y Paraguay) con acceso a contenido e estadísticas. Después recargá esta pestaña.
            </p>
          </>
        ) : r.motivo === "sin_token" ? (
          <p>Falta el token de Meta del tablero en este entorno.</p>
        ) : (
          <p>Meta devolvió un error: {r.detalle}</p>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-8">
      {r.cuentas.map((c) => (
        <section key={c.pagina} className="space-y-4">
          <h3 className="text-lg font-semibold">{c.pagina}{c.igUsuario ? ` · @${c.igUsuario}` : ""}</h3>
          {c.avisos.length > 0 && (
            <ul className="list-disc pl-5 text-xs text-muted-foreground">{c.avisos.map((a) => <li key={a}>{a}</li>)}</ul>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <KpiCard title="Seguidores Instagram" value={n(c.igSeguidores)} hint="Hoy" />
            <KpiCard title="Seguidores Facebook" value={n(c.fb.seguidores)} hint="Hoy" />
            <KpiCard title="Posteos Facebook" value={n(c.fb.posts)} hint="En el período" />
            <KpiCard title="Reacciones Facebook" value={n(c.fb.reacciones)} hint={`${n(c.fb.comentarios)} comentarios`} />
            <KpiCard title="Compartidos Facebook" value={n(c.fb.compartidos)} hint="En el período" />
          </div>
          {c.ig && <IgOrganicSection data={c.ig} cuenta={c.igUsuario ?? c.pagina} seguidores={c.igSeguidores} />}
        </section>
      ))}
    </div>
  );
}
