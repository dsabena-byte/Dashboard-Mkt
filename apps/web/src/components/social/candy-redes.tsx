import { FbOrganicSection } from "@/components/social/fb-organic-section";
import { IgOrganicSection } from "@/components/social/ig-organic-section";
import { getCandyRedes } from "@/lib/candy-redes";


export async function CandyRedes({ range, pais }: { range: { from: string; to: string }; pais: "ar" | "py" }) {
  const r = await getCandyRedes(range, pais);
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
          {c.ig && <IgOrganicSection data={c.ig} cuenta={c.igUsuario ?? c.pagina} seguidores={c.igSeguidores} />}
          <FbOrganicSection data={c.fb} pagina={c.pagina} />
        </section>
      ))}
    </div>
  );
}
