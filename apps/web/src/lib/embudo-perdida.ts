// % que se pierde en cada etapa del embudo, contra la etapa anterior más cercana que sea mayor o igual.
// (Las reproducciones superan al alcance —son vistas, no personas—, así que se comparan con las impresiones.)
export function perdidaEtapa(valores: number[], i: number): { pct: number; ref: number } | null {
  const v = valores[i];
  if (i <= 0 || v == null) return null;
  for (let j = i - 1; j >= 0; j--) {
    const r = valores[j]!;
    if (r > 0 && r >= v) return { pct: 1 - v / r, ref: j };
  }
  return null;
}
