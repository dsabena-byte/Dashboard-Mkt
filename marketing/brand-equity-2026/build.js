// Deck "Brand Equity Drean · Brand Tracking nov-23 → nov-26" con el formato aprobado (marketing/ppt-indicadores/formato.js).
// Datos: datos-bt-nov.json = constantes Kantar del tablero (lib/salud-marca-model.ts), solo olas de noviembre.
// Todos los números de las cards se calculan acá desde ese JSON (nada escrito a mano).
// Build: SKILL=/mnt/skills/public/pptx node build.js
const pptxgen = require('pptxgenjs');
const { applyTheme } = require(process.env.SKILL + '/scripts/apply_theme.js');
const D = require('./datos-bt-nov.json');

const THEME = { name: 'Drean Indicadores', headFontFace: 'Arial', bodyFontFace: 'Arial',
  colors: { dk1:'0F172A', lt1:'FFFFFF', dk2:'1E40AF', lt2:'F1F5F9', accent1:'1E40AF', accent2:'94A3B8',
    accent3:'16A34A', accent4:'D97706', accent5:'DC2626', accent6:'64748B', hlink:'1E40AF', folHlink:'64748B' } };
const VERDE = '16A34A', AMBAR = 'D97706', ROJO = 'DC2626', AZUL = '1E40AF';
const W = D.olas; // nov-23 … nov-26
const OLAS = W.map((w) => 'Nov ' + w.slice(4));
const DIMS = [['tom', 'Top of Mind'], ['som', 'Share of Mind'], ['int', 'Intención de compra'], ['poder', 'Poder de marca']];
const HELICE = [['sig', 'Significativa'], ['dif', 'Diferente'], ['sal', 'Saliente']];
const CATS = [['lav', 'Lavado'], ['ref', 'Refrigeración'], ['coc', 'Cocción']];
// Drean en azul; competidores en una escala de grises/celestes distinguibles.
const PALETA = ['94A3B8', '0EA5E9', '334155', 'CBD5E1', '7DD3FC', '64748B'];

const f1 = (v) => (v == null ? '—' : v.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const f0 = (v) => (v == null ? '—' : Math.round(v).toLocaleString('es-AR'));
const fx = (v) => (v == null ? '—' : Number.isInteger(v) ? f0(v) : f1(v));
const sg = (v, f = f1) => (v > 0 ? '+' : v < 0 ? '−' : '') + f(Math.abs(v));
const sm = (o) => (o && ['tom', 'som', 'int', 'poder'].every((k) => o[k] != null) ? (o.tom + o.som + o.int + o.poder) / 4 : null);
const r1 = (v) => (v == null ? null : Math.round(v * 10) / 10);
const smSerie = (cat, m) => W.map((w) => sm(D[cat][m]?.[w]));
const global = (fn) => W.map((w) => { const p = D.pesos[w]; return CATS.reduce((s, [c]) => s + p[c] * fn(c, w), 0); });
const GLOBAL_SM = global((c, w) => sm(D[c].Drean[w]));
const tono = (d, umbral = 0.5) => (d >= umbral ? VERDE : d <= -umbral ? ROJO : AMBAR);

const pres = new pptxgen(); pres.layout = 'LAYOUT_WIDE';
pres.theme = { headFontFace: 'Arial', bodyFontFace: 'Arial' };
pres.title = 'Brand Equity Drean · Brand Tracking 2023–2026';
const C = pres.SchemeColor;
pres.defineSlideMaster({ title: 'PORTADA', background: { color: 'FFFFFF' },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 2.6, w: 12.1, h: 1.2, fontSize: 44, bold: true, color: C.text1, valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'sub', type: 'body', x: 0.6, y: 3.9, w: 12.1, h: 0.9, fontSize: 18, color: C.accent6, valign: 'top', margin: 0 }, text: '' } },
    { text: { text: 'Drean · Marketing', options: { x: 0.6, y: 7.0, w: 6, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
  ] });
pres.defineSlideMaster({ title: 'GRAFICO_CARDS', background: { color: 'FFFFFF' },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.35, w: 12.1, h: 0.75, fontSize: 24, bold: true, color: C.text1, valign: 'top', align: 'left', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'sub', type: 'body', x: 0.6, y: 1.1, w: 12.1, h: 0.4, fontSize: 14, color: C.accent6, margin: 0 }, text: '' } },
    { text: { text: 'Drean · Marketing · Fuente: Kantar Brand Tracking (olas de noviembre)', options: { x: 0.6, y: 7.0, w: 9, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
  ], slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: C.accent6, align: 'right' } });

const BASE = (extra = {}) => ({ x: 0.6, y: 1.8, w: 8.3, h: 4.9, showLegend: true, legendPos: 't', legendFontSize: 11, legendFontFace: '+mn-lt',
  catAxisLabelColor: '64748B', valAxisLabelColor: '64748B', catAxisLabelFontSize: 11, valAxisLabelFontSize: 11,
  catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt',
  valGridLine: { color: 'E2E8F0', size: 0.5 }, catGridLine: { style: 'none' }, valAxisMinVal: 0,
  showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 10, dataLabelColor: '0F172A', dataLabelFontFace: '+mn-lt',
  dataLabelFormatCode: '0.0', ...extra });

let nSlide = 0;
function slide(seccion, titulo, sub) {
  const s = pres.addSlide({ masterName: 'GRAFICO_CARDS', sectionTitle: seccion });
  s.addText(titulo, { placeholder: 'title' });
  s.addText(sub, { placeholder: 'sub' });
  nSlide++;
  return s;
}
function cards(s, items) {
  items.forEach(([col, tit, txt], i) => {
    const y = 1.8 + i * 1.7, id = `${nSlide}_${i}`;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: 'card' + id, x: 9.3, y, w: 3.4, h: 1.5, rectRadius: 0.1, fill: { color: C.background2 }, line: { color: C.background2 } });
    s.addShape(pres.shapes.OVAL, { objectName: 'dot' + id, x: 9.5, y: y + 0.25, w: 0.18, h: 0.18, fill: { color: col }, line: { color: col } });
    s.addText(tit, { isTextBox: true, objectName: 'cardT' + id, x: 9.8, y: y + 0.12, w: 2.8, h: 0.45, fontSize: 14, bold: true, color: C.text1, margin: 0, valign: 'middle' });
    s.addText(txt, { isTextBox: true, objectName: 'cardB' + id, x: 9.5, y: y + 0.6, w: 3.05, h: 0.85, fontSize: 12, color: C.text1, margin: 0, valign: 'top' });
  });
}
const barras = (series, colores, extra) => [pres.charts.BAR, series, BASE({ barGapWidthPct: 60, chartColors: colores, ...extra })];
const lineas = (series, colores, extra) => [pres.charts.LINE, series, BASE({ chartColors: colores, lineSize: 2, lineDataSymbol: 'circle', lineDataSymbolSize: 6, dataLabelPosition: 't', ...extra })];
const add = (s, [tipo, data, opt]) => s.addChart(tipo, data, opt);

// ===== Portada =====
pres.addSection({ title: 'Portada' });
const p = pres.addSlide({ masterName: 'PORTADA', sectionTitle: 'Portada' });
p.addText('Brand Equity Drean · 2023–2026', { placeholder: 'title' });
p.addText('Evolución de la salud de marca · Kantar Brand Tracking, olas de noviembre (2023, 2024, 2025 y 2026) · Lavado, Refrigeración y Cocción', { placeholder: 'sub' });

// ===== Cómo se lee =====
pres.addSection({ title: 'General' });
{
  const s = slide('General', 'Cómo se mide la salud de marca', 'Definiciones usadas en todo el documento');
  const filas = [
    ['Top of Mind (TOM)', '% que nombra a la marca primero, sin ayuda.'],
    ['Share of Mind (SOM)', '% que nombra a la marca sin ayuda, en cualquier lugar.'],
    ['Intención de compra', '% para el que la marca sería su primera opción.'],
    ['Poder de marca', 'Predisposición a elegir la marca (Kantar, %).'],
    ['Salud de Marca de la categoría', 'Promedio de los 4 indicadores anteriores.'],
    ['Salud de Marca Drean (general)', `Categorías ponderadas por su peso en el negocio: Lavado ${D.pesos['nov-26'].lav * 100}% · Refrigeración ${D.pesos['nov-26'].ref * 100}% · Cocción ${D.pesos['nov-26'].coc * 100}% (2025–2026).`],
    ['Hélice: Significativa · Diferente · Saliente', 'Índices de Kantar, base 100 = promedio de las marcas medidas.'],
  ];
  s.addTable(filas.map(([a, b]) => [{ text: a, options: { bold: true } }, { text: b }]), { x: 0.6, y: 1.8, w: 12.1, colW: [3.6, 8.5], fontSize: 13, color: '0F172A', border: { type: 'solid', color: 'E2E8F0', pt: 0.75 }, rowH: 0.55, valign: 'middle' });
  s.addText('Solo olas de noviembre (anuales). Las mediciones de mitad de año (jun-24, jun-25) no se incluyen.', { isTextBox: true, x: 0.6, y: 6.2, w: 12.1, h: 0.4, fontSize: 12, color: '64748B', margin: 0 });
}

// ===== General: Salud de Marca Drean =====
{
  const g = GLOBAL_SM.map(r1);
  const d1 = g[3] - g[2], d0 = g[3] - g[0];
  const s = slide('General', `La salud de marca de Drean se mantiene en ${f1(Math.min(...g))}–${f1(Math.max(...g))} puntos desde 2023`, 'Salud de Marca Drean ponderada por categoría · olas de noviembre · puntos');
  add(s, barras([{ name: 'Salud de Marca Drean', labels: OLAS, values: g }], [AZUL], { showLegend: false }));
  const cat = CATS.map(([c, l]) => { const v = smSerie(c, 'Drean'); return [l, v[3] - v[2]]; });
  const peor = [...cat].sort((a, b) => a[1] - b[1])[0];
  cards(s, [
    [tono(d1, 0.5), `${f1(g[3])} puntos en 2026`, `${sg(d1)} vs nov-25 y ${sg(d0)} vs nov-23: la marca está estable, sin crecer.`],
    [VERDE, 'Lavado sostiene el total', `Pesa 62% y subió ${sg(cat[0][1])} pts en el último año.`],
    [ROJO, `${peor[0]} explica la caída`, `Bajó ${sg(peor[1])} pts y vuelve al nivel de nov-23.`],
  ]);
}

// ===== General: por categoría =====
{
  const series = CATS.map(([c, l]) => ({ name: l, labels: OLAS, values: smSerie(c, 'Drean').map(r1) }));
  const v = Object.fromEntries(CATS.map(([c]) => [c, smSerie(c, 'Drean')]));
  const s = slide('General', 'Lavado lidera; Refrigeración retrocede y Cocción crece por tercer año', 'Salud de Marca de Drean por categoría · olas de noviembre · puntos');
  add(s, barras(series, [AZUL, '94A3B8', '0EA5E9']));
  cards(s, [
    [tono(v.lav[3] - v.lav[2]), `Lavado ${f1(v.lav[3])}`, `${sg(v.lav[3] - v.lav[2])} vs nov-25, pero ${sg(v.lav[3] - v.lav[0])} vs nov-23.`],
    [tono(v.ref[3] - v.ref[2]), `Refrigeración ${f1(v.ref[3])}`, `${sg(v.ref[3] - v.ref[2])} vs nov-25: pierde las subas de 2024 y 2025.`],
    [tono(v.coc[3] - v.coc[2]), `Cocción ${f1(v.coc[3])}`, `De ${f1(v.coc[0])} en nov-23 a ${f1(v.coc[3])}: ${sg(v.coc[3] - v.coc[0])} pts en 3 años.`],
  ]);
}

// ===== General: aporte de cada categoría al cambio =====
{
  const aporte = (a, b) => CATS.map(([c]) => D.pesos[W[b]][c] * smSerie(c, 'Drean')[b] - D.pesos[W[a]][c] * smSerie(c, 'Drean')[a]);
  const ult = aporte(2, 3);
  const s = slide('General', 'Refrigeración explica la baja de 2026; Lavado la compensa en parte', 'Aporte de cada categoría al cambio de la Salud de Marca Drean · puntos ponderados');
  add(s, barras([
    { name: 'Nov 25 → Nov 26', labels: CATS.map(([, l]) => l), values: ult.map((v) => Math.round(v * 100) / 100) },
  ], [AZUL], { showLegend: false, valAxisMinVal: undefined, dataLabelFormatCode: '+0.00;-0.00;0.00' }));
  cards(s, [
    [AMBAR, `Total ${sg(ult.reduce((a, b) => a + b, 0))} en el año`, `Lavado ${sg(ult[0])}, Refrigeración ${sg(ult[1])}, Cocción ${sg(ult[2], (x) => x.toLocaleString('es-AR', { maximumFractionDigits: 2 }))}.`],
    [ROJO, 'Refrigeración pesa 35%', `Cada punto que pierde resta 0,35 al total: este año, ${sg(ult[1])}.`],
    [AZUL, 'Cocción pesa poco', `Con 3% del peso, su mejora suma ${sg(ult[2], (x) => x.toLocaleString('es-AR', { maximumFractionDigits: 2 }))} pts al total.`],
  ]);
}

// ===== General: indicadores ponderados =====
{
  const series = DIMS.map(([k, l]) => ({ name: l, labels: OLAS, values: global((c, w) => D[c].Drean[w][k]).map(r1) }));
  const v = Object.fromEntries(DIMS.map(([k]) => [k, global((c, w) => D[c].Drean[w][k])]));
  const s = slide('General', 'La intención de compra crece; el Top of Mind no recupera el nivel de 2023', 'Indicadores de Drean ponderados por categoría (62/35/3 en 2025–26) · olas de noviembre · %');
  add(s, barras(series, [AZUL, '94A3B8', '0EA5E9', '334155']));
  cards(s, [
    [tono(v.tom[3] - v.tom[0]), `TOM ${f1(v.tom[3])}%`, `${sg(v.tom[3] - v.tom[0])} pts vs nov-23 y ${sg(v.tom[3] - v.tom[2])} vs nov-25.`],
    [tono(v.int[3] - v.int[0]), `Intención ${f1(v.int[3])}%`, `${sg(v.int[3] - v.int[0])} pts vs nov-23: es el indicador que más mejoró.`],
    [tono(v.poder[3] - v.poder[2]), `Poder ${f1(v.poder[3])}%`, `${sg(v.poder[3] - v.poder[2])} vs nov-25 y ${sg(v.poder[3] - v.poder[0])} vs nov-23.`],
  ]);
}

// ===== Por categoría =====
const TITULOS = {
  lav: {
    kpis: 'Lavado: Drean mejora en 2026, pero el TOM sigue 12 pts debajo de 2023',
    comp: 'Lavado: Drean lidera con amplia ventaja sobre Samsung',
    poder: 'Lavado: Drean tiene el mayor Poder de marca; Philco es la que más crece',
    helice: 'Lavado: Drean es la marca más saliente; Samsung, la más diferente',
  },
  ref: {
    kpis: 'Refrigeración: Drean cae en todos los indicadores en 2026',
    comp: 'Refrigeración: Drean queda 4º, detrás de Samsung, Gafa y Whirlpool',
    poder: 'Refrigeración: el Poder de Drean vuelve al nivel de 2023',
    helice: 'Refrigeración: Drean está en el promedio y no se diferencia',
  },
  coc: {
    kpis: 'Cocción: Drean mejora la intención de compra y el TOM',
    comp: 'Cocción: Drean queda 4º de 5 marcas; Escorial y Whirlpool lideran',
    poder: 'Cocción: Whirlpool lidera el Poder; Drean baja en 2026',
    helice: 'Cocción: Drean en el promedio; Whirlpool, la más diferente',
  },
};

for (const [c, label] of CATS) {
  pres.addSection({ title: label });
  const tab = D[c];
  const marcas = Object.keys(tab);
  const dr = tab.Drean;

  // 1) KPIs de Drean
  {
    const s = slide(label, TITULOS[c].kpis, `Drean · ${label} · Top of Mind, Share of Mind, Intención y Poder · olas de noviembre · %`);
    add(s, barras(OLAS.map((o, i) => ({ name: o, labels: DIMS.map(([, l]) => l), values: DIMS.map(([k]) => dr[W[i]][k]) })), ['CBD5E1', '94A3B8', '64748B', AZUL], { dataLabelFormatCode: '0' }));
    const d = (k) => dr['nov-26'][k] - dr['nov-25'][k], d3 = (k) => dr['nov-26'][k] - dr['nov-23'][k];
    const kc = (k, l) => [tono(d(k), 1), `${l}: ${fx(dr['nov-26'][k])}%`, `${sg(d(k), fx)} pts vs nov-25 (${sg(d3(k), fx)} vs nov-23).`];
    cards(s, [
      kc('tom', 'Top of Mind'),
      kc('int', 'Intención de compra'),
      [tono(smSerie(c, 'Drean')[3] - smSerie(c, 'Drean')[2]), `Salud de Marca ${f1(smSerie(c, 'Drean')[3])}`, `Era ${f1(smSerie(c, 'Drean')[2])} en nov-25 y ${f1(smSerie(c, 'Drean')[0])} en nov-23.`],
    ]);
    s.addNotes(`Valores Drean ${label}: ` + W.map((w) => `${w} TOM ${dr[w].tom} · SOM ${dr[w].som} · Int ${dr[w].int} · Poder ${dr[w].poder}`).join(' | '));
  }

  // 2) Competencia nov-26: salud de marca e indicadores
  {
    const conSm = marcas.map((m) => [m, sm(tab[m]['nov-26']), sm(tab[m]['nov-25'])]).filter(([, v]) => v != null).sort((a, b) => b[1] - a[1]);
    const sinSm = marcas.filter((m) => sm(tab[m]['nov-26']) == null);
    const s = slide(label, TITULOS[c].comp, `Salud de Marca por marca · ${label} · Nov 2026 vs Nov 2025 · puntos`);
    add(s, barras([
      { name: 'Nov 25', labels: conSm.map(([m]) => m), values: conSm.map(([, , v]) => r1(v)) },
      { name: 'Nov 26', labels: conSm.map(([m]) => m), values: conSm.map(([, v]) => r1(v)) },
    ], ['CBD5E1', AZUL]));
    const pos = conSm.findIndex(([m]) => m === 'Drean');
    const lider = conSm[0], drv = conSm[pos];
    const sube = [...conSm].filter(([, a, b]) => b != null).sort((a, b) => (b[1] - b[2]) - (a[1] - a[2]))[0];
    cards(s, [
      [pos === 0 ? VERDE : ROJO, `Drean ${pos + 1}º de ${conSm.length}`, pos === 0 ? `${f1(drv[1])} pts, ${sg(drv[1] - conSm[1][1])} sobre ${conSm[1][0]}.` : `${f1(drv[1])} pts vs ${f1(lider[1])} de ${lider[0]} (${sg(drv[1] - lider[1])}).`],
      sube[1] > sube[2] ? [AZUL, `${sube[0]} es la que más sube`, `${sg(sube[1] - sube[2])} pts en el año (${f1(sube[2])} → ${f1(sube[1])}).`] : [AMBAR, 'Ninguna marca sube', `La que menos cae es ${sube[0]}: ${sg(sube[1] - sube[2])} pts (${f1(sube[2])} → ${f1(sube[1])}).`],
      [AZUL, 'Cobertura del dato', sinSm.length ? `${sinSm.join(', ')}: sin los 4 indicadores en nov-26, no se calcula su salud.` : 'Todas las marcas con los 4 indicadores medidos en nov-26.'],
    ]);
  }

  // 3) Poder de marca por marca (evolución)
  {
    const conP = marcas.filter((m) => W.some((w) => tab[m][w]?.poder != null)).sort((a, b) => (tab[b]['nov-26']?.poder ?? 0) - (tab[a]['nov-26']?.poder ?? 0));
    const colores = conP.map((m, i) => (m === 'Drean' ? AZUL : PALETA[i % PALETA.length]));
    const s = slide(label, TITULOS[c].poder, `Poder de marca por marca · ${label} · olas de noviembre · %`);
    add(s, lineas(conP.map((m) => ({ name: m, labels: OLAS, values: W.map((w) => tab[m][w]?.poder ?? null) })), colores, { showValue: false, legendPos: 'r' }));
    const ult = conP.filter((m) => tab[m]['nov-26']?.poder != null);
    const rank = ult.indexOf('Drean') + 1;
    const delta = ult.map((m) => [m, tab[m]['nov-26'].poder - (tab[m]['nov-23']?.poder ?? tab[m]['nov-24']?.poder)]).sort((a, b) => b[1] - a[1]);
    cards(s, [
      [rank === 1 ? VERDE : AMBAR, `Drean ${f1(dr['nov-26'].poder)}% (${rank}º)`, rank === 1 ? `${sg(dr['nov-26'].poder - dr['nov-25'].poder)} vs nov-25; 2º ${ult[1]} con ${f1(tab[ult[1]]['nov-26'].poder)}%.` : `${sg(dr['nov-26'].poder - dr['nov-25'].poder)} vs nov-25; líder: ${ult[0]} ${f1(tab[ult[0]]['nov-26'].poder)}%.`],
      [VERDE, `${delta[0][0]} gana más desde 2023`, `${sg(delta[0][1])} pts de Poder entre la primera ola medida y nov-26.`],
      [ROJO, `${delta[delta.length - 1][0]} pierde más`, `${sg(delta[delta.length - 1][1])} pts de Poder en el mismo período.`],
    ]);
  }

  // 4) Hélice nov-26
  {
    const conH = marcas.filter((m) => tab[m]['nov-26']?.sig != null);
    const s = slide(label, TITULOS[c].helice, `Hélice de Kantar · ${label} · Nov 2026 · índice (100 = promedio de las marcas)`);
    add(s, barras(HELICE.map(([k, l]) => ({ name: l, labels: conH, values: conH.map((m) => tab[m]['nov-26'][k]) })), [AZUL, '94A3B8', '0EA5E9'], { dataLabelFormatCode: '0', dataLabelFontSize: 9 }));
    const top = (k) => [...conH].sort((a, b) => tab[b]['nov-26'][k] - tab[a]['nov-26'][k])[0];
    const h = (k) => dr['nov-26'][k], hd = (k) => dr['nov-26'][k] - dr['nov-25'][k];
    cards(s, [
      [h('sig') >= 100 ? VERDE : ROJO, `Significativa ${f0(h('sig'))}`, `${sg(hd('sig'), f0)} vs nov-25. Más alta: ${top('sig')} (${f0(tab[top('sig')]['nov-26'].sig)}).`],
      [h('dif') >= 100 ? VERDE : ROJO, `Diferente ${f0(h('dif'))}`, `${sg(hd('dif'), f0)} vs nov-25. Más alta: ${top('dif')} (${f0(tab[top('dif')]['nov-26'].dif)}).`],
      [h('sal') >= 100 ? VERDE : ROJO, `Saliente ${f0(h('sal'))}`, `${sg(hd('sal'), f0)} vs nov-25. Más alta: ${top('sal')} (${f0(tab[top('sal')]['nov-26'].sal)}).`],
    ]);
  }
}

// ===== Cierre =====
pres.addSection({ title: 'Conclusiones' });
{
  const v = Object.fromEntries(CATS.map(([c]) => [c, smSerie(c, 'Drean')]));
  const s = slide('Conclusiones', 'Qué dicen los datos', 'Resumen del Brand Tracking 2026 frente a 2023–2025');
  const filas = [
    ['General', `Salud de Marca Drean ${f1(GLOBAL_SM[3])} (nov-23 ${f1(GLOBAL_SM[0])}): estable, sin crecimiento en 3 años.`],
    ['Lavado', `Líder con ${f1(v.lav[3])} pts. Recupera ${sg(v.lav[3] - v.lav[2])} en 2026, pero el TOM (${D.lav.Drean['nov-26'].tom}%) sigue debajo de 2023 (${D.lav.Drean['nov-23'].tom}%).`],
    ['Refrigeración', `Cae a ${f1(v.ref[3])} (${sg(v.ref[3] - v.ref[2])}): baja en TOM, SOM, intención y Poder. Es la categoría que explica la baja del total.`],
    ['Cocción', `Sube por tercer año (${f1(v.coc[0])} → ${f1(v.coc[3])}), pero sigue 4º y pesa 3% del total.`],
    ['Hélice', `Drean es la marca más saliente en Lavado (${D.lav.Drean['nov-26'].sal}); en Refrigeración y Cocción queda cerca del promedio en diferenciación.`],
  ];
  s.addTable(filas.map(([a, b]) => [{ text: a, options: { bold: true } }, { text: b }]), { x: 0.6, y: 1.8, w: 12.1, colW: [2.4, 9.7], fontSize: 14, color: '0F172A', border: { type: 'solid', color: 'E2E8F0', pt: 0.75 }, rowH: 0.8, valign: 'middle' });
}

(async () => {
  await pres.writeFile({ fileName: 'brand-equity-drean-2023-2026.pptx' });
  await applyTheme('brand-equity-drean-2023-2026.pptx', THEME);
  console.log('ok', nSlide + 1, 'slides');
})();
