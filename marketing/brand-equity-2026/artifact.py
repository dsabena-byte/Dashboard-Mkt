"""Genera la versión artifact (Slides) del deck Brand Equity Drean con estética Drean.
Datos: datos-bt-nov.json (mismos que build.js). Uso: python3 artifact.py <carpeta de salida>
Escribe <out>/project/deck.json, deck.css y slides/*.html con gráficos SVG."""
import html
import json
import os
import sys

D = json.load(open(os.path.join(os.path.dirname(__file__), "datos-bt-nov.json")))
OUT = sys.argv[1]
LOGO_W = "/_blob/d23821365bc3b63aa51e831e23d0e113"
LOGO_N = "/_blob/72ed415bb8852d9ecb60deab6daaac15"

W = D["olas"]
OLAS = ["Nov " + w[4:] for w in W]
CATS = [("lav", "Lavado"), ("ref", "Refrigeración"), ("coc", "Cocción")]
DIMS = [("tom", "Top of Mind"), ("som", "Share of Mind"), ("int", "Intención de compra"), ("poder", "Poder de marca")]
HELICE = [("sig", "Significativa"), ("dif", "Diferente"), ("sal", "Saliente")]
NAVY, TEAL, CIELO, GRIS, GRIS2, TINTA = "#0B1E6E", "#2348B8", "#A9BBEB", "#A9B0C8", "#D5D9E6", "#0B1E6E"  # identidad del deck Plan de Mkt 2026-2027
ORO, ORO2, NOCHE = "#B08D5E", "#D8C3A5", "#0f1e33"
VERDE, ROJO, AMBAR = "#1f6b45", "#a12d2d", "#B08D5E"
COMP = ["#A9B0C8", "#A9BBEB", "#5B6385", "#D5D9E6", "#2348B8", "#8B93B3"]


def f1(v):
    """Hasta 2 decimales (pedido del user): 33,56 · 18,1 · 34,0."""
    if v is None:
        return "—"
    from decimal import Decimal, ROUND_HALF_UP  # 17,075 → 17,08 (el float redondea para abajo)
    t = f"{Decimal(repr(round(v, 6))).quantize(Decimal('0.01'), ROUND_HALF_UP):,.2f}"
    t = t[:-1] if t.endswith("0") else t
    return t.replace(",", "X").replace(".", ",").replace("X", ".")


def f0(v):
    return "—" if v is None else f"{round(v):,}".replace(",", ".")


def fx(v):
    return f0(v) if v is not None and float(v).is_integer() else f1(v)


def sg(v, f=f1):
    return ("+" if v > 0 else "−" if v < 0 else "") + f(abs(v))


def sm(o):
    if not o or any(o.get(k) is None for k in ("tom", "som", "int", "poder")):
        return None
    return (o["tom"] + o["som"] + o["int"] + o["poder"]) / 4


def sm_serie(c, m="Drean"):
    return [sm(D[c][m].get(w)) for w in W]


def glob(fn):
    return [sum(D["pesos"][w][c] * fn(c, w) for c, _ in CATS) for w in W]


def sm_raw(o):
    return (o["tom"] + o["som"] + o["int"] + o["poder"]) / 4


GLOBAL = glob(lambda c, w: sm_raw(D[c]["Drean"][w]))  # con 2 decimales en pantalla: la variación coincide con lo que se ve
U, MU = D["uno"], D["muestra"]  # compradores del último año (columna "1 año" de Kantar)
LU, LUC = "Compradores 1 año", "Compr. 1 año"
UC = "#D3DDF5"  # compradores 1 año = lectura de tendencia, no evaluación: siempre en segundo plano


def smu(c, m="Drean"):
    return sm(U[c].get(m))


GU = sum(D["pesos"][W[3]][c] * sm_raw(U[c]["Drean"]) for c, _ in CATS)


def tono(d, u=0.5):
    return VERDE if d >= u else ROJO if d <= -u else AMBAR


def est(d, u=0.5):
    return "Mejora" if d >= u else "Baja" if d <= -u else "Estable"


E = html.escape


# ---------- gráficos SVG ----------
def svg_bars(cats, series, w=1060, h=600, fmt=f1, legend=True, zero_line=False):
    pad_l, pad_b, pad_t = 64, 56, 64 if legend else 24
    vals = [v for s in series for v in s["values"] if v is not None]
    vmax = max(vals + [0]) * 1.15 or 1
    vmin = min(vals + [0]) * 1.25
    ih, iw = h - pad_t - pad_b, w - pad_l - 16
    y = lambda v: pad_t + ih * (vmax - v) / (vmax - vmin)
    out = [f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-label="{E(series[0].get("aria", "gráfico"))}">']
    for i in range(5):  # grilla
        v = vmin + (vmax - vmin) * i / 4
        out.append(f'<line x1="{pad_l}" x2="{w-16}" y1="{y(v):.1f}" y2="{y(v):.1f}" stroke="#E3E6EF" stroke-width="1"/>')
    out.append(f'<line x1="{pad_l}" x2="{w-16}" y1="{y(0):.1f}" y2="{y(0):.1f}" stroke="#9AA1BD" stroke-width="1.5"/>')
    gw = iw / len(cats)
    n = len(series)
    bw = min(gw * 0.78 / n, 120)
    for ci, cat in enumerate(cats):
        x0 = pad_l + ci * gw + (gw - bw * n - 6 * (n - 1)) / 2
        for si, s in enumerate(series):
            v = s["values"][ci]
            if v is None:
                continue
            x = x0 + si * (bw + 6)
            top, bot = (y(v), y(0)) if v >= 0 else (y(0), y(v))
            col = s["colors"][ci] if "colors" in s else s["color"]
            out.append(f'<rect x="{x:.1f}" y="{top:.1f}" width="{bw:.1f}" height="{max(bot-top,1):.1f}" rx="6" fill="{col}"/>')
            ly = top - 12 if v >= 0 else bot + 30
            fs = 24 if bw >= 56 else 20 if bw >= 40 else 15
            out.append(f'<text x="{x+bw/2:.1f}" y="{ly:.1f}" text-anchor="middle" font-size="{fs}" font-weight="700" fill="{TINTA}">{E(fmt(v))}</text>')
        out.append(f'<text x="{pad_l+ci*gw+gw/2:.1f}" y="{h-16}" text-anchor="middle" font-size="24" fill="#4A5277">{E(cat)}</text>')
    if legend and n > 1:
        lx = pad_l
        for s in series:
            out.append(f'<rect x="{lx}" y="8" width="22" height="22" rx="5" fill="{s["color"]}"/><text x="{lx+30}" y="27" font-size="24" fill="#4A5277">{E(s["name"])}</text>')
            lx += 44 + len(s["name"]) * 13
    out.append("</svg>")
    return "".join(out)


def svg_lines(labels, series, w=1060, h=600):
    pad_l, pad_b, pad_t, pad_r = 64, 56, 24, 330
    vals = [v for s in series for v in s["values"] if v is not None]
    step = -(-max(vals) * 1.1 // 4)  # 4 tramos enteros
    vmax, vmin = step * 4, 0
    ih, iw = h - pad_t - pad_b, w - pad_l - pad_r
    y = lambda v: pad_t + ih * (vmax - v) / (vmax - vmin)
    x = lambda i: pad_l + 30 + i * (iw - 60) / (len(labels) - 1)
    out = [f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-label="Poder de marca por marca">']
    for i in range(5):
        v = vmax * i / 4
        out.append(f'<line x1="{pad_l}" x2="{w-pad_r}" y1="{y(v):.1f}" y2="{y(v):.1f}" stroke="#E3E6EF"/><text x="{pad_l-12}" y="{y(v)+8:.1f}" text-anchor="end" font-size="20" fill="#8A91AE">{round(v)}</text>')
    for i, l in enumerate(labels):
        out.append(f'<text x="{x(i):.1f}" y="{h-16}" text-anchor="middle" font-size="24" fill="#4A5277">{E(l)}</text>')
    ends = []
    for s in series:
        dr = s["name"] == "Drean"
        sw = 7 if dr else 3
        vs = s["values"]
        pts = [(x(i), y(v)) for i, v in enumerate(vs[:4]) if v is not None]
        out.append(f'<polyline points="{" ".join(f"{a:.1f},{b:.1f}" for a,b in pts)}" fill="none" stroke="{s["color"]}" stroke-width="{sw}" stroke-linejoin="round"/>')
        for a, b in pts:
            out.append(f'<circle cx="{a:.1f}" cy="{b:.1f}" r="{9 if dr else 6}" fill="{s["color"]}"/>')
        if len(vs) > 4 and vs[4] is not None and vs[3] is not None:  # compradores 1 año: tramo punteado, punto hueco
            ux, uy = x(4), y(vs[4])
            out.append(f'<line x1="{x(3):.1f}" y1="{y(vs[3]):.1f}" x2="{ux:.1f}" y2="{uy:.1f}" stroke="{s["color"]}" stroke-width="{sw-1}" stroke-dasharray="10 8"/>')
            out.append(f'<circle cx="{ux:.1f}" cy="{uy:.1f}" r="{10 if dr else 7}" fill="#FFFFFF" stroke="{s["color"]}" stroke-width="4"/>')
        last = vs[3]  # sin dato en la última ola: se dice, no se muestra un valor viejo
        ends.append([y(vs[4]) if len(vs) > 4 and vs[4] is not None else pts[-1][1], s, last, vs[4] if len(vs) > 4 else None])
    ends.sort(key=lambda e: e[0])  # etiquetas al final de cada línea sin encimarse
    for i in range(1, len(ends)):
        if ends[i][0] - ends[i - 1][0] < 30:
            ends[i][0] = ends[i - 1][0] + 30
    for yy, s, last, u in ends:
        dr = s["name"] == "Drean"
        txt = f1(last) if last is not None else "s/d"
        out.append(f'<text x="{w-pad_r+24}" y="{yy+8:.1f}" font-size="22" font-weight="{700 if dr else 400}" fill="{NAVY if dr else "#4A5277"}">{E(s["name"])} · {txt}'
                   + (f' <tspan fill="{TEAL}" font-weight="700">→ {f1(u)}</tspan>' if u is not None else "") + '</text>')
    out.append("</svg>")
    return "".join(out)


# ---------- piezas de slide ----------
def card(col, estado, tit, txt):
    return (f'<div class="card" style="border-left-color:{col}"><p class="tag" style="color:{col}">{E(estado)}</p>'
            f'<h3>{E(tit)}</h3><p class="ct">{E(txt)}</p></div>')


def tile(lbl, big, uno, delta, col):
    """Indicador jerarquizado: nombre chico, valor nov-26 grande, compradores 1 año en teal y variación."""
    return (f'<div class="tile" style="border-left-color:{col}"><p class="tl">{E(lbl)}</p><div class="trow"><p class="tb">{E(big)}</p>'
            f'<p class="tu"><span>{E(uno)}</span>{LUC}</p></div><p class="td">{E(delta)}</p></div>')


def content(sid, eyebrow, title, sub, chart, cards, notes=""):
    return (f'<section id="{sid}" class="ct-slide">\n<p class="eyebrow">{E(eyebrow)}</p>\n<h2>{E(title)}</h2>\n'
            f'<p class="sub">{E(sub)}</p>\n<div class="body"><div class="chart">{chart}</div>\n<div class="cards">{"".join(cards) if isinstance(cards, list) else cards}</div></div>\n'
            f'<img class="logo-n" src="{LOGO_N}" alt="Drean">\n<p class="foot">Fuente: Kantar Brand Tracking nov-24, nov-25 y nov-26 · último año: compradores de los últimos 12 meses, nov-26</p>\n'
            + (f"<aside>{E(notes)}</aside>\n" if notes else "") + "</section>\n")


slides = []  # (id, html)
GOB = float(D["objetivo_2026"]["total"])  # único objetivo: el general de marca (no hay objetivos por categoría)
S25, S26 = W[2], W[3]
L3 = ["Nov 25", "Nov 26", LUC]  # lecturas por categoría (sin objetivo propio)
C3 = [GRIS, NAVY, UC]


def svg_stack(cats, segs, totals, w=1060, h=600, plain=None):
    """Barras apiladas: cada tramo = aporte de una categoría (peso × salud) y el total arriba."""
    pad_l, pad_b, pad_t = 24, 56, 64
    vmax = max(totals) * 1.12
    ih, iw = h - pad_t - pad_b, w - pad_l - 16
    sc = lambda v: ih * v / vmax
    out = [f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-label="Aporte de cada categoría a la Salud de Marca">']
    gw = iw / len(cats)
    bw = min(gw * 0.6, 170)
    base_y = pad_t + ih
    for ci, cat in enumerate(cats):
        x = pad_l + ci * gw + (gw - bw) / 2
        yy = base_y
        if plain and ci in plain:  # objetivo: solo total, sin apertura por categoría
            hh = sc(totals[ci])
            yy -= hh
            out.append(f'<rect x="{x:.1f}" y="{yy:.1f}" width="{bw:.1f}" height="{hh:.1f}" fill="{plain[ci]}"/>')
            out.append(f'<text x="{x+bw/2:.1f}" y="{yy-14:.1f}" text-anchor="middle" font-size="32" font-weight="800" fill="{TINTA}">{E(f1(totals[ci]))}</text>')
            out.append(f'<text x="{pad_l+ci*gw+gw/2:.1f}" y="{h-16}" text-anchor="middle" font-size="24" fill="#4A5277">{E(cat)}</text>')
            continue
        for s in segs:
            v = s["values"][ci]
            hh = sc(v)
            yy -= hh
            out.append(f'<rect x="{x:.1f}" y="{yy:.1f}" width="{bw:.1f}" height="{hh:.1f}" fill="{s["color"]}" stroke="#FFFFFF" stroke-width="2"/>')
            if hh >= 30:
                out.append(f'<text x="{x+bw/2:.1f}" y="{yy+hh/2+9:.1f}" text-anchor="middle" font-size="24" font-weight="700" fill="{s.get("ink", "#FFFFFF")}">{E(f1(v))}</text>')
            else:
                out.append(f'<text x="{x+bw+10:.1f}" y="{yy+hh/2+8:.1f}" font-size="20" font-weight="700" fill="#4A5277">{E(f1(v))}</text>')
        out.append(f'<text x="{x+bw/2:.1f}" y="{yy-14:.1f}" text-anchor="middle" font-size="32" font-weight="800" fill="{TINTA}">{E(f1(totals[ci]))}</text>')
        out.append(f'<text x="{pad_l+ci*gw+gw/2:.1f}" y="{h-16}" text-anchor="middle" font-size="24" fill="#4A5277">{E(cat)}</text>')
    lx = pad_l
    for s in segs:
        out.append(f'<rect x="{lx}" y="8" width="22" height="22" rx="5" fill="{s["color"]}"/><text x="{lx+30}" y="27" font-size="24" fill="#4A5277">{E(s["name"])}</text>')
        lx += 60 + len(s["name"]) * 13
    out.append("</svg>")
    return "".join(out)


# Portada
slides.append(("cover", f'''<section id="cover" class="dark">
<img class="logo-w" src="{LOGO_W}" alt="Drean">
<p class="eyebrow-l">Brand Tracking · Kantar · Noviembre 2026</p>
<h1>Resultado<br>Brand Tracking 2026</h1>
<p class="lead">Salud de marca de Drean: total, Lavado, Refrigeración y Cocción.</p>
</section>
'''))



# Metodología (slide 2): muestra, indicadores, cálculo por categoría y general
muu = MU["uno"]
mod = {c: MU["total"] - muu[c] for c, _ in CATS}
grupo_html = lambda tit, sub, vals: (f'<div class="mg"><p class="mgt">{tit}</p><p class="mgs">{sub}</p>'
                                     f'<div class="mgn">{"".join(f"<div><b>{vals[c]}</b><span>{l}</span></div>" for c, l in [("lav", "Lavado"), ("ref", "Refri"), ("coc", "Cocción")])}</div></div>')
pw = D["pesos"][S26]
IND4 = [("Top of Mind", "La primera marca que se nombra, sin ayuda."),
        ("Share of Mind", "La marca se nombra sin ayuda, en cualquier orden."),
        ("Intención de compra", "Es la primera opción para la próxima compra."),
        ("Poder de marca", "Predisposición a elegirla: cuán significativa, diferente y saliente es.")]
CATL = [("lav", "Lavado"), ("ref", "Refrigeración"), ("coc", "Cocción")]
slides.append(("metodo", f"""<section id="metodo" class="light">
<p class="eyebrow">Metodología · Kantar Brand Tracking</p>
<h2>Cómo se mide la Salud de Marca</h2>
<div class="m2">
<div class="m2c"><p class="m2n">1</p><h3>La muestra</h3>
<p class="m2lead"><b>{MU["total"]}</b> compradores por categoría en cada ola, en dos grupos:</p>
<table class="m2t"><thead><tr><th></th>{"".join(f"<th>{l}</th>" for _, l in CATL)}</tr></thead><tbody>
<tr><th><i style="background:{NAVY}"></i>Compraron en los últimos 12 meses</th>{"".join(f"<td>{muu[c]}</td>" for c, _ in CATL)}</tr>
<tr><th><i style="background:{CIELO}"></i>Compraron hace 13 a 24 meses</th>{"".join(f"<td>{mod[c]}</td>" for c, _ in CATL)}</tr>
</tbody></table>
<p class="m2ft">Las diferencias se consideran significativas con 95% de confianza.</p></div>
<div class="m2c"><p class="m2n">2</p><h3>Los 4 indicadores</h3>
<p class="m2lead">La Salud de Marca resume cuatro indicadores:</p>
<ul class="m2ul">{"".join(f"<li><b>{a}</b><span>{b}</span></li>" for a, b in IND4)}</ul></div>
<div class="m2c"><p class="m2n">3</p><h3>El cálculo</h3>
<p class="m2k">En cada categoría</p>
<div class="m2box"><p class="m2eq"><b>Salud de Marca</b> = promedio de los 4 indicadores</p>
<p class="m2sm">(Top of Mind + Share of Mind + Intención + Poder) ÷ 4</p></div>
<p class="m2k">Drean total</p>
<div class="m2box"><p class="m2eq">Suma de las 3 categorías, cada una con su peso</p>
{"".join(f'<div class="m2w"><span>Salud de Marca {l}</span><em>×</em><b>{round(pw[c]*100)}%</b></div>' for c, l in CATL)}
</div></div>
</div>
<div class="m2band"><span class="m2bl">Salud de Marca Drean</span><span class="m2be">=</span>{' <span class="m2bp">+</span> '.join(f'<span class="m2bt">SM {l} <em>× {round(pw[c]*100)}%</em></span>' for c, l in CATL)}</div>
<img class="logo-n" src="{LOGO_N}" alt="Drean">
<p class="foot">Fuente: Kantar Brand Tracking · Argentina Scorecard 2026 · pesos de cada categoría 2026</p>
</section>
"""))

# Drean total: barras apiladas con el aporte de cada categoría
v = {c: sm_serie(c) for c, _ in CATS}
vu = {c: smu(c) for c, _ in CATS}
# Resultado general: mismo diseño que la slide "Evolución Salud de Marca" del deck Plan de Mkt 2026-2027
ICON = {
    "lav": '<svg viewBox="0 0 48 48" width="44" height="44" aria-label="Lavarropas" fill="none" stroke="#0B1E6E" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="5" width="30" height="38" rx="4"/><line x1="9" y1="13" x2="39" y2="13"/><circle cx="15" cy="9" r="1.2"/><circle cx="20" cy="9" r="1.2"/><circle cx="24" cy="28" r="9"/><path d="M18.5 29c2-2 4 2 6 0s4-2 5 0"/></svg>',
    "ref": '<svg viewBox="0 0 48 48" width="44" height="44" aria-label="Heladera" fill="none" stroke="#0B1E6E" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="3" width="24" height="42" rx="3.5"/><line x1="12" y1="19" x2="36" y2="19"/><line x1="16" y1="9" x2="16" y2="14"/><line x1="16" y1="24" x2="16" y2="31"/></svg>',
    "coc": '<svg viewBox="0 0 48 48" width="44" height="44" aria-label="Cocina" fill="none" stroke="#0B1E6E" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="7" width="32" height="36" rx="3.5"/><circle cx="16" cy="13" r="2.4"/><circle cx="24" cy="13" r="2.4"/><circle cx="32" cy="13" r="2.4"/><line x1="8" y1="19" x2="40" y2="19"/><rect x="13" y="24" width="22" height="14" rx="2"/><line x1="17" y1="28" x2="31" y2="28"/></svg>',
}
pc = lambda x: f"{x:.1f}".replace(".", ",") + "%"
OLAS3 = [("2024", W[1]), ("2025", W[2]), ("2026", W[3])]
cells = ['<div class="ax0"></div>']
for i, (yl, w) in enumerate(OLAS3):
    c0 = 3 + i * 5
    cells.append(f'<div class="axy" style="grid-column:{c0} / {c0+4};grid-row:1"><p>{yl}</p></div>')
    for j, h in enumerate(["Lavado", "Refri", "Cocción", "Salud de marca"]):
        cells.append(f'<div class="axh{" axsm" if j == 3 else ""}" style="grid-column:{c0+j};grid-row:2"><p>{h}</p></div>')
cells.append('<div class="axh axk" style="grid-column:1;grid-row:2"><p>KPI</p></div>')
filas = [(k, l) for k, l in [("tom", "Top of mind"), ("som", "Share of mind"), ("int", "Intención de compra"), ("poder", "Poder de marca")]] + [("salud", "Salud de marca")]
for r, (k, l) in enumerate(filas):
    row = 3 + r
    cells.append(f'<div class="axc axk{" axr" if k == "salud" else ""}" style="grid-column:1;grid-row:{row}"><p>{l}</p></div>')
    for i, (yl, w) in enumerate(OLAS3):
        for j, (c, _) in enumerate(CATS):
            val = sm_raw(D[c]["Drean"][w]) if k == "salud" else D[c]["Drean"][w][k]
            cl = ""
            if i > 0:  # color vs el año anterior (2024 sin color: no se compara contra 2023)
                pw = OLAS3[i - 1][1]
                pv = sm_raw(D[c]["Drean"][pw]) if k == "salud" else D[c]["Drean"][pw][k]
                cl = " up" if round(val, 2) > round(pv, 2) else " dn" if round(val, 2) < round(pv, 2) else ""
            txt = f1(val) + "%" if k == "salud" else pc(val)
            cells.append(f'<div class="axc{" axr" if k == "salud" else ""}{cl}" style="grid-column:{3+i*5+j};grid-row:{row}"><p>{txt}</p></div>')
for i, (yl, w) in enumerate(OLAS3):
    cells.append(f'<div class="axt" style="grid-column:{3+i*5+3};grid-row:3 / 8"><p>{f1(GLOBAL[W.index(w)])}%</p></div>')
cells.append('<div class="axy ax26" style="grid-column:18;grid-row:1"><p>2026</p></div><div class="axh axsm" style="grid-column:18;grid-row:2"><p>Objetivo</p></div>'
             f'<div class="axt ax26t" style="grid-column:18;grid-row:3 / 8"><p>{f0(GOB)}%</p></div>')
pesos_html = "".join('<table class="btw"><tr>' + "".join(f'<td style="width:100px;text-align:center">{pc(D["pesos"][w][c]*100)}</td>' for c, _ in CATS)
                     + '<td style="width:112px;text-align:center">100%</td></tr></table>' for _, w in OLAS3)
VD, RJ = "#1f6b45", "#a12d2d"
def bnum(x, f=lambda z: f1(z)):
    return f'<b style="color:{VD if x > 0 else RJ if x < 0 else TINTA}">{sg(x, f)}</b>'
tk = (f'<div class="tk3w tkt"><div class="tk3 tot"><p class="tk3-h">Salud de Marca Drean 2026</p>'
      f'<p class="tkbig">{f1(GLOBAL[3])}</p>'
      f'<p class="tkd"><span>vs 2025</span>{bnum(GLOBAL[3]-GLOBAL[2])}</p><p class="tkd"><span>vs objetivo {f0(GOB)}</span>{bnum(GLOBAL[3]-GOB)}</p></div></div>')
for c, l in CATS:
    a, b = D[c]["Drean"][S25], D[c]["Drean"][S26]
    ds = sm_raw(b) - sm_raw(a)
    partes = " · ".join(f'{n} {bnum(b[k]-a[k])}' for k, n in [("tom", "TOM"), ("som", "SOM"), ("int", "Intención"), ("poder", "Poder")])
    tk += (f'<div class="tk3w">{ICON[c]}<div class="tk3 {"up" if ds > 0 else "dn"}"><p class="tk3-h">{l}</p>'
           f'<p class="tkm">{bnum(ds)} <span>pts vs 2025</span></p><p class="tks">{partes}</p></div></div>')
slides.append(("resultado", f'''<section id="resultado" class="s bts">
<p class="kick">RESULTADO · BRAND TRACKING NOVIEMBRE 2026</p><h2 class="t">Evolución <i>Salud de Marca</i></h2>
<div class="axg axbt bt2">{"".join(cells)}</div>
<div class="btwr"><p class="btwl" style="width:240px">Peso x categoría</p>{pesos_html}</div>
<div class="row tkrow" style="gap:22px;margin-top:16px;align-items:flex-end">{tk}</div>
<img class="logo-n" src="{LOGO_N}" alt="Drean">
<p class="pn">2</p>
</section>
'''))



# ---------- serie 2024 · 2025 · 2026 · último año ----------
YRS = [W[1], W[2], W[3]]
L4 = ["2024", "2025", "2026", "Últ. año"]
C4 = [GRIS2, GRIS, NAVY, ORO2]  # último año: color propio para distinguirlo, sin competir con 2026


def val(c, m, w, k):
    o = (U[c].get(m) if w == "uno" else (D[c].get(m) or {}).get(w)) or {}
    if k == "salud":
        return sm_raw(o) if o and all(o.get(x) is not None for x in ("tom", "som", "int", "poder")) else None
    return o.get(k)


def serie(c, m, k):
    return [val(c, m, w, k) for w in YRS + ["uno"]]


def fk(k, x):
    return "—" if x is None else (f1(x) if k in ("salud", "poder") else fx(x))


def evo(tit, vals, k="salud", obj=None, col=None, big=False, compact=False):
    """Card: 2026 grande + desvíos (vs 2025, vs objetivo) + historia 2024 · 2025 · último año en una línea."""
    v24, v25, v26, vu = vals
    d25 = v26 - v25 if v26 is not None and v25 is not None else None
    col = col or (tono(d25, 0.005) if d25 is not None else GRIS)
    ds = []
    if d25 is not None:
        ds.append(f'<p class="evd"><span>vs 2025</span><b style="color:{tono(d25, 0.005)}">{sg(d25, lambda z: fk(k, z))}</b></p>')
    if obj is not None and v26 is not None:
        ds.append(f'<p class="evd"><span>vs objetivo {f0(obj)}</span><b style="color:{tono(v26 - obj, 0.005)}">{sg(v26 - obj)}</b></p>')
    hist = " · ".join(f"{lb} <b>{fk(k, x)}</b>" for lb, x in [("2024", v24), ("2025", v25), ("Últ. año", vu)])
    return (f'<div class="ev{" big" if big else ""}{" cp" if compact else ""}" style="border-left-color:{col}"><p class="evt">{E(tit)}</p>'
            f'<div class="evm"><p class="evv"><span>2026</span>{fk(k, v26)}</p><div class="evds">{"".join(ds)}</div></div>'
            f'<p class="evh">{hist}</p></div>')


# Salud de Marca por categorías (2026 y último año) + total
def calc_tabla():
    head = "".join(f'<th colspan="2" class="cg">{E(l)}</th>' for _, l in CATS)
    sub = '<th></th>' + '<th>2026</th><th class="u">Últ. año</th>' * 3
    rows = ""
    for k, l in DIMS + [("salud", "Salud de Marca")]:
        rows += f'<tr class="{"agg" if k == "salud" else ""}"><th>{E(l)}</th>' + "".join(
            f'<td>{fk(k, val(c, "Drean", W[3], k))}</td><td class="u">{fk(k, val(c, "Drean", "uno", k))}</td>' for c, _ in CATS) + "</tr>"
    return f'<table class="cal"><thead><tr><th></th>{head}</tr><tr class="sb">{sub}</tr></thead><tbody>{rows}</tbody></table>'


# Drean total: aporte de cada categoría (2024 · 2025 · 2026)
lect = {"2024": W[1], "2025": W[2], "2026": W[3]}
segs = [{"name": l, "color": col, "ink": ink, "values": [D["pesos"][w][c] * sm_raw(D[c]["Drean"][w]) for w in lect.values()]}
        for (c, l), col, ink in zip(CATS, [NAVY, CIELO, ORO], ["#FFFFFF", NAVY, NAVY])]
tot = [GLOBAL[1], GLOBAL[2], GLOBAL[3]]
apo = {c: [D["pesos"][w][c] * sm_raw(D[c]["Drean"][w]) for w in YRS] + [D["pesos"][W[3]][c] * sm_raw(U[c]["Drean"])] for c, _ in CATS}
def apt_html():
    """Tabla legible: puntos que aporta cada categoría (Salud de Marca × peso) y cambio vs 2025."""
    def fila(nombre, vals, cls="", col=None):
        d = vals[2] - vals[1]
        sw = f'<i style="background:{col}"></i>' if col else ""
        return (f'<tr class="{cls}"><th>{sw}{E(nombre)}</th>' + "".join(f"<td>{f1(x)}</td>" for x in vals)
                + f'<td class="dv" style="color:{tono(d, 0.005)}">{sg(d)}</td></tr>')
    rows = "".join(fila(l, apo[c][:3], col=col) for (c, l), col in zip(CATS, [NAVY, CIELO, ORO]))
    rows += fila("Drean total", tot, "tt")
    mx = min(CATS, key=lambda t: apo[t[0]][2] - apo[t[0]][1])
    mn = max(CATS, key=lambda t: apo[t[0]][2] - apo[t[0]][1])
    return (f'<p class="aph">Puntos que aporta cada categoría</p>'
            f'<table class="apt"><thead><tr><th></th><th>2024</th><th>2025</th><th>2026</th><th>vs 2025</th></tr></thead><tbody>{rows}</tbody></table>'
            f'<div class="apo"><span>Objetivo 2026</span><b>{f0(GOB)}</b><span>Desvío</span><b style="color:{tono(GLOBAL[3]-GOB, 0.005)}">{sg(GLOBAL[3]-GOB)}</b></div>'
            f'<p class="apn">{E(mx[1])} explica la baja: {sg(apo[mx[0]][2]-apo[mx[0]][1])} puntos. {E(mn[1])} suma {sg(apo[mn[0]][2]-apo[mn[0]][1])}.</p>')


slides.append(("general", content("general", "Drean total", "Aporte de cada categoría a la Salud de Marca",
    "Salud de Marca Drean · cada tramo = Salud de Marca de la categoría × su peso · puntos",
    svg_stack(list(lect), segs, tot),
    apt_html())))

# Ventaja entre compradores del último año, Drean vs competencia
def gap(c):
    r = [(m, smu(c, m) - sm(D[c][m][S26])) for m in D[c] if smu(c, m) is not None and sm(D[c][m][S26]) is not None]
    return sorted(r, key=lambda t: -t[1])
gaps = {c: gap(c) for c, _ in CATS}
gd_dr = [dict(gaps[c])["Drean"] for c, _ in CATS]
gd_cp = [sum(x for m, x in gaps[c] if m != "Drean") / (len(gaps[c]) - 1) for c, _ in CATS]
slides.append(("ventaja", content("ventaja", "Tendencia", "Compradores del último año: Drean frente a la competencia",
    "Salud de Marca: compradores del último año menos muestra total, 2026 · puntos",
    svg_bars([l for _, l in CATS], [{"name": "Drean", "values": gd_dr, "color": NAVY}, {"name": "Promedio competencia", "values": gd_cp, "color": GRIS}], fmt=sg),
    [card(tono(gd_dr[i] - gd_cp[i]), l, f"Drean {sg(gd_dr[i])} · competencia {sg(gd_cp[i])}",
          {"lav": f"La que más mejora después de Drean: {[m for m, _ in gaps['lav'] if m != 'Drean'][0]}.",
           "ref": "Sin diferencia frente al total de la muestra.",
           "coc": "La mayor diferencia del estudio; Top of Mind 13% vs 6%, significativa."}[c]) for i, (c, l) in enumerate(CATS)])))

for c, label in CATS:
    tab, dr = D[c], D[c]["Drean"]
    marcas = list(tab)
    s = sm_serie(c)
    slides.append((f"{c}-sep", f'''<section id="{c}-sep" class="dark sep">
<img class="logo-w" src="{LOGO_W}" alt="Drean">
<p class="eyebrow-l">Categoría</p>
<h1>{E(label)}</h1>
</section>
'''))
    # 1 · Salud de Marca y sus componentes
    slides.append((f"{c}-kpis", content(f"{c}-kpis", label, f"{label} · Salud de Marca y sus componentes",
        "Drean · Top of Mind, Share of Mind, Intención de compra y Poder de marca · %",
        svg_bars([l for _, l in DIMS], [{"name": n, "values": [serie(c, "Drean", k)[i] for k, _ in DIMS], "color": col} for i, (n, col) in enumerate(zip(L4, C4))], fmt=fx),
        evo("Salud de Marca", serie(c, "Drean", "salud"), col=NAVY, big=True) + "".join(evo(l, serie(c, "Drean", k), k=k, compact=True) for k, l in DIMS))))

    # 2 · Salud de Marca por marca
    con = sorted([m for m in marcas if val(c, m, S26, "salud") is not None], key=lambda m: -val(c, m, S26, "salud"))
    lider = con[0] if con[0] != "Drean" else con[1]
    sube = max([m for m in con if m not in ("Drean", lider) and val(c, m, S25, "salud") is not None], key=lambda m: val(c, m, S26, "salud") - val(c, m, S25, "salud"))
    rs = "mayor suba vs 2025" if val(c, sube, S26, "salud") > val(c, sube, S25, "salud") else "la que menos cae vs 2025"
    pos = con.index("Drean") + 1
    slides.append((f"{c}-comp", content(f"{c}-comp", label, f"{label} · Salud de Marca por marca",
        f"Salud de Marca por marca, ordenadas por 2026 · Drean {pos}º de {len(con)} · puntos",
        svg_bars(con, [{"name": n, "values": [serie(c, m, "salud")[i] for m in con], "color": col,
                        **({"colors": [NAVY if m == "Drean" else "#5B6385" for m in con]} if n == "2026" else {})}
                       for i, (n, col) in enumerate(zip(L4, C4))]),
        [evo(f"Drean · {pos}º", serie(c, "Drean", "salud"), col=NAVY),
         evo(f"{lider} · {'1º' if con[0] == lider else '2º'}", serie(c, lider, "salud"), col=GRIS),
         evo(f"{sube} · {rs}", serie(c, sube, "salud"), col=GRIS)])))

    # 3 · Poder de marca por marca
    conp = sorted([m for m in marcas if val(c, m, S26, "poder") is not None], key=lambda m: -val(c, m, S26, "poder"))
    rp = conp.index("Drean") + 1
    lp = conp[0] if conp[0] != "Drean" else conp[1]
    sp = max([m for m in conp if m not in ("Drean", lp) and val(c, m, S25, "poder") is not None], key=lambda m: val(c, m, S26, "poder") - val(c, m, S25, "poder"))
    rsp = "mayor suba vs 2025" if val(c, sp, S26, "poder") > val(c, sp, S25, "poder") else "la que menos cae vs 2025"
    slides.append((f"{c}-poder", content(f"{c}-poder", label, f"{label} · Poder de marca por marca",
        f"Poder de marca por marca, ordenadas por 2026 · Drean {rp}º de {len(conp)} · %",
        svg_bars(conp, [{"name": n, "values": [serie(c, m, "poder")[i] for m in conp], "color": col,
                         **({"colors": [NAVY if m == "Drean" else "#5B6385" for m in conp]} if n == "2026" else {})}
                        for i, (n, col) in enumerate(zip(L4, C4))]),
        [evo(f"Drean · {rp}º", serie(c, "Drean", "poder"), k="poder", col=NAVY),
         evo(f"{lp} · {'1º' if conp[0] == lp else '2º'}", serie(c, lp, "poder"), k="poder", col=GRIS),
         evo(f"{sp} · {rsp}", serie(c, sp, "poder"), k="poder", col=GRIS)])))

    # 4 · Componentes del Poder de marca
    conh = sorted([m for m in marcas if val(c, m, S26, "sig") is not None], key=lambda m: -val(c, m, S26, "poder") if val(c, m, S26, "poder") else 0)
    hp = MU["helice_pesos"][c]
    def celda(x, cl=""):
        if x is None:
            return f'<td class="{cl}">—</td>'
        bg = "#DFF3E8" if x >= 105 else "#FBE3E5" if x <= 95 else "transparent"
        return f'<td class="{cl}" style="background:{bg}">{f0(x)}</td>'
    filas = "".join(f'<tr class="{"dr" if m == "Drean" else ""}"><th>{E(m)}</th>'
                    + "".join("".join(celda(x, cl) for x, cl in zip(serie(c, m, k), ["", "", "cur", "u"])) for k, _ in HELICE) + "</tr>" for m in conh)
    tabla = (f'<table class="hx hx4"><thead><tr><th></th>' + "".join(f'<th colspan="4" class="cg">{E(l)}<small>peso {hp[k]}%</small></th>' for k, l in HELICE)
             + '</tr><tr class="sb"><th></th>' + "".join(f'<th>{h}</th>' for h in ["24", "25", "26", "Ú.a."]) * 3 + f"</tr></thead><tbody>{filas}</tbody></table>"
             + '<p class="hxn"><span style="background:#DFF3E8"></span>105 o más: sobre el promedio de las marcas <span style="background:#FBE3E5"></span>95 o menos: debajo</p>')
    slides.append((f"{c}-helice", content(f"{c}-helice", label, f"{label} · Componentes del Poder de marca",
        "Significativa, Diferente y Saliente · índice (100 = promedio de las marcas)",
        tabla, "".join(evo(f"Drean · {l}", serie(c, "Drean", k), k="sig", col=NAVY) for k, l in HELICE))))

# Cierre
vu = {c: smu(c) for c, _ in CATS}
fin = [("Drean total", f"{f1(GLOBAL[2])} → {f1(GLOBAL[3])} ({sg(GLOBAL[3]-GLOBAL[2])}), {sg(GLOBAL[3]-GOB)} frente al objetivo de {f0(GOB)}.", AMBAR),
       ("Lavado", f"Sube en los 4 componentes y lidera la categoría.", VERDE),
       ("Refrigeración", f"Cae en los 4 componentes y explica la baja del total.", ROJO),
       ("Cocción", f"Mejora por la intención de compra; sigue 4º entre las marcas.", VERDE),
       ("Poder de marca", f"Drean lidera en Lavado; en Refrigeración y Cocción queda 5º.", TEAL),
       ("Tendencia", f"Los compradores del último año valoran mejor a Drean en Lavado y Cocción ({f1(GU)} en el total).", GRIS)]
slides.append(("fin", '<section id="fin" class="dark">\n<img class="logo-w" src="' + LOGO_W + '" alt="Drean">\n<p class="eyebrow-l">Conclusiones</p>\n<h2 class="h2l">Qué dicen los datos</h2>\n<div class="fin">'
               + "".join(f'<div class="fin-row" style="border-left-color:{col}"><h3>{E(a)}</h3><p>{E(b)}</p></div>' for a, b, col in fin) + "</div>\n</section>\n"))

CSS = f"""
.aph {{ font-size:18px; letter-spacing:2px; text-transform:uppercase; color:{ORO}; font-weight:700; margin:0 0 10px; }}
.apt {{ border-collapse:collapse; width:100%; font-size:24px; color:#3D4466; }}
.apt th, .apt td {{ padding:14px 6px; text-align:center; border-bottom:1px solid #DDE1EC; }}
.apt thead th {{ font-size:17px; color:#8A91AE; font-weight:600; border-bottom:2px solid {NAVY}; }}
.apt tbody th {{ text-align:left; font-weight:600; color:{NAVY}; white-space:nowrap; }}
.apt tbody th i {{ display:inline-block; width:14px; height:14px; border-radius:3px; margin-right:10px; }}
.apt td:nth-child(4) {{ font-weight:800; color:{NAVY}; }}
.apt td.dv {{ font-weight:800; }}
.apt tr.tt th, .apt tr.tt td {{ background:{NOCHE}; color:#fff; font-size:27px; border-bottom:none; }}
.apt tr.tt td:nth-child(4) {{ font-family:Fraunces, Georgia, serif; font-size:34px; color:#fff; }}
.apt tr.tt td.dv {{ color:#F2A7A7 !important; }}
.apo {{ display:flex; align-items:baseline; gap:14px; background:#F3F5FA; border-radius:12px; padding:12px 16px; margin-top:14px; font-size:20px; color:#5B6385; }}
.apo b {{ font-size:28px; color:{NAVY}; margin-right:22px; }}
.apn {{ font-size:20px; color:#3D4466; margin:14px 0 0; line-height:1.4; }}
.ev {{ background:#F3F5FA; border-radius:16px; border-left:8px solid {TEAL}; padding:14px 22px; }}
.ev .evt {{ font-size:18px; font-weight:700; text-transform:uppercase; letter-spacing:1.5px; color:#5B6385; margin:0; }}
.ev .evm {{ display:flex; align-items:center; gap:22px; margin:4px 0 6px; }}
.ev .evv {{ font-family:Fraunces, Georgia, serif; font-size:52px; color:{NAVY}; margin:0; line-height:1; display:flex; align-items:baseline; gap:10px; }}
.ev .evv span {{ font-family:Inter, Arial, sans-serif; font-size:16px; color:#8A91AE; font-weight:600; }}
.ev .evds {{ flex:1; }}
.ev .evd {{ display:flex; justify-content:space-between; align-items:baseline; font-size:19px; color:#5B6385; margin:0; padding:3px 0; }}
.ev .evd + .evd {{ border-top:1px solid #DDE1EC; }}
.ev .evd b {{ font-size:26px; font-weight:800; }}
.ev .evh {{ font-size:18px; color:#5B6385; margin:0; padding-top:6px; border-top:1px solid #DDE1EC; }}
.ev .evh b {{ color:#3D4466; font-weight:700; }}
.ev.big {{ background:{NOCHE}; }}
.ev.big .evt {{ color:{ORO2}; }}
.ev.big .evv {{ color:#fff; font-size:60px; }}
.ev.big .evv span, .ev.big .evd, .ev.big .evh {{ color:#9AA6C4; }}
.ev.big .evh, .ev.big .evd + .evd {{ border-top-color:#2B3B58; }}
.ev.big .evh b {{ color:#C9D2EC; }}
.ev.big .evd b[style*="a12d2d"] {{ color:#F2A7A7 !important; }}
.ev.big .evd b[style*="1f6b45"] {{ color:#8FD6AE !important; }}
.ev.cp {{ padding:8px 20px; }}
.ev.cp .evm {{ margin:0; }}
.ev.cp .evv {{ font-size:36px; }}
.ev.cp .evv span {{ display:none; }}
.ev.cp .evt {{ font-size:15px; }}
.ev.cp .evh {{ font-size:16px; padding-top:4px; }}
.cards:has(.ev) {{ gap:12px; }}
.m2band {{ margin-top:28px; background:{NOCHE}; border-radius:22px; padding:26px 36px; display:flex; align-items:center; gap:18px; color:#fff; font-size:27px; white-space:nowrap; }}
.m2bl {{ font-family:Fraunces, Georgia, serif; font-size:32px; }}
.m2be, .m2bp {{ color:#9AA6C4; }}
.m2bt {{ font-weight:600; }}
.m2bt em {{ font-style:normal; color:{ORO2}; font-weight:800; margin-left:6px; }}
.m2 {{ display:grid; grid-template-columns:1fr 1fr 1fr; gap:28px; margin-top:36px; }}
.m2c {{ background:#F3F5FA; border-radius:22px; padding:28px 32px; position:relative; }}
.m2n {{ position:absolute; top:26px; right:30px; margin:0; font-family:Fraunces, Georgia, serif; font-size:44px; color:{ORO2}; line-height:1; }}
.m2c h3 {{ font-size:28px; color:{NAVY}; font-weight:700; margin:0 0 16px; padding-bottom:14px; border-bottom:2px solid {ORO}; }}
.m2lead {{ font-size:20px; color:#3D4466; margin:0 0 14px; line-height:1.4; }}
.m2lead b {{ font-family:Fraunces, Georgia, serif; font-size:30px; color:{NAVY}; font-weight:400; }}
.m2t {{ border-collapse:collapse; width:100%; font-size:17px; }}
.m2t th, .m2t td {{ padding:10px 4px; border-bottom:1px solid #DDE1EC; text-align:center; }}
.m2t thead th {{ font-size:15px; color:#8A91AE; font-weight:600; }}
.m2t tbody th {{ text-align:left; font-weight:600; color:#3D4466; font-size:17px; line-height:1.3; }}
.m2t tbody th i {{ display:inline-block; width:12px; height:12px; border-radius:3px; margin-right:8px; }}
.m2t td {{ font-family:Fraunces, Georgia, serif; font-size:26px; color:{NAVY}; }}
.m2ft {{ font-size:17px; color:#5B6385; margin:18px 0 0; }}
.m2ul {{ list-style:none; margin:0; padding:0; }}
.m2ul li {{ position:relative; padding:0 0 14px 30px; margin-bottom:14px; border-bottom:1px solid #DDE1EC; }}
.m2ul li:last-child {{ border-bottom:none; margin-bottom:0; padding-bottom:0; }}
.m2ul li::before {{ content:""; position:absolute; left:2px; top:8px; width:12px; height:12px; border-radius:50%; background:{TEAL}; }}
.m2ul b {{ display:block; font-size:21px; color:{NAVY}; }}
.m2ul span {{ display:block; font-size:18px; color:#3D4466; line-height:1.35; margin-top:2px; }}
.m2k {{ font-size:15px; letter-spacing:2px; text-transform:uppercase; color:{ORO}; font-weight:700; margin:0 0 8px; }}
.m2k + .m2box {{ margin-bottom:20px; }}
.m2box {{ background:#FFFFFF; border-radius:14px; padding:14px 18px; }}
.m2eq {{ font-size:19px; color:#3D4466; margin:0 0 6px; line-height:1.35; }}
.m2eq b {{ color:{NAVY}; }}
.m2sm {{ font-size:16px; color:#5B6385; margin:0; }}
.m2w {{ display:flex; align-items:center; padding:8px 0; border-top:1px solid #E3E6EF; font-size:19px; color:{NAVY}; font-weight:600; }}
.m2w span {{ flex:1; }}
.m2w em {{ font-style:normal; color:#9AA1BD; margin-right:12px; }}
.m2w b {{ background:{NAVY}; color:#fff; border-radius:999px; padding:3px 14px; font-size:19px; min-width:44px; text-align:center; }}

.ctb, .cal, .hx4 {{ border-collapse:collapse; width:100%; font-size:21px; color:#3D4466; }}
.ctb th, .ctb td, .cal th, .cal td {{ text-align:center; padding:7px 6px; border-bottom:1px solid #DDE1EC; }}
.ctb th:first-child, .cal th:first-child {{ text-align:left; font-weight:600; }}
.ctb thead th, .cal thead th {{ font-size:16px; color:#8A91AE; font-weight:600; border-bottom:2px solid {NAVY}; }}
.ctb td.cur, .cal td:not(.u) {{ color:{NAVY}; font-weight:700; }}
.ctb td.u, .cal td.u, .cal th.u {{ color:#9AA1BD; }}
.ctb td.dv {{ font-weight:700; }}
.calc2 {{ display:flex; gap:40px; align-items:center; margin-top:44px; }}
.cal {{ width:1330px; font-size:26px; }}
.cal th, .cal td {{ padding:14px 8px; }}
.cal thead th.cg {{ font-size:24px; color:{NAVY}; font-weight:800; text-transform:none; border-left:24px solid #fff; }}
.cal tr.sb th {{ border-bottom:2px solid {NAVY}; }}
.cal td:nth-child(2n), .cal tr.sb th:nth-child(2n) {{ border-left:24px solid #fff; }}
.cal tr.agg th, .cal tr.agg td {{ background:#E7ECF8; font-size:30px; border-top:2px solid {NAVY}; border-bottom:none; }}
.cal tr.agg th {{ color:{NAVY}; font-weight:800; }}
.cal tr.agg td:not(.u) {{ font-family:Fraunces, Georgia, serif; font-weight:800; font-size:36px; }}
.hx4 {{ font-size:19px; }}
.hx4 th, .hx4 td {{ text-align:center; padding:6px 4px; border-bottom:1px solid #E3E6EF; }}
.hx4 th:first-child {{ text-align:left; }}
.hx4 thead th {{ font-size:15px; color:#8A91AE; }}
.hx4 thead th.cg {{ font-size:19px; color:{NAVY}; font-weight:800; border-bottom:2px solid {NAVY}; }}
.hx4 thead th.cg small {{ display:block; font-size:14px; color:#8A91AE; font-weight:400; }}
.hx4 td:nth-child(4n+2) {{ border-left:2px solid #C5CBDB; }}
.hx4 td.cur {{ font-weight:700; color:{NAVY}; }}
.hx4 td.u {{ color:#9AA1BD; }}
.hx4 tr.dr th, .hx4 tr.dr td {{ font-weight:800; }}

section {{ padding:96px 112px; font-family:'Inter', Arial, sans-serif; color:{TINTA}; }}
h1, h2 {{ font-family:Fraunces, Georgia, serif; font-weight:400 !important; margin:0; }}
h3 {{ font-family:Inter, Arial, sans-serif; margin:0; }}
section.dark {{ background:{NOCHE}; color:#f4f1ec; }}
section.light, section.ct-slide {{ background:#FFFFFF; }}
.logo-w {{ position:absolute; left:112px; top:96px; width:240px; height:75px; object-fit:contain; }}
.logo-n {{ position:absolute; right:112px; top:88px; width:160px; height:50px; object-fit:contain; }}
.eyebrow-l {{ font-size:28px; letter-spacing:4px; text-transform:uppercase; color:{ORO2}; margin:250px 0 24px; font-weight:600; }}
.dark h1 {{ font-size:120px; line-height:1.02; color:#f4f1ec; }}
.lead {{ font-size:32px; line-height:1.4; color:#C9D2EC; width:1200px; margin:32px 0 0; }}
.kpi-row {{ position:absolute; left:112px; bottom:96px; display:flex; gap:24px; }}
.kpi {{ background:#14263f; border-radius:24px; padding:28px 40px; width:420px; }}
.kpi .big {{ font-family:Fraunces, Georgia, serif; font-size:72px; font-weight:800; color:#FFFFFF; margin:0; }}
.kpi .lbl {{ font-size:24px; color:{ORO2}; margin:8px 0 0; }}
.sep h1 {{ font-size:140px; }}
.eyebrow {{ font-size:24px; letter-spacing:4px; text-transform:uppercase; color:{ORO}; font-weight:600; margin:0 0 12px; }}
.ct-slide h2, .light h2 {{ font-size:60px; line-height:1.08; color:{NAVY}; width:1500px; }}
.sub {{ font-size:24px; color:#5B6385; margin:14px 0 0; }}
.body {{ display:flex; gap:40px; margin-top:36px; }}
.chart {{ background:#F3F5FA; border-radius:24px; padding:28px 32px 16px; width:1124px;  }}
.cards {{ display:flex; flex-direction:column; gap:20px; width:532px; }}
.card {{ background:#F3F5FA; border-radius:20px; border-left:10px solid {TEAL}; padding:20px 28px;  }}
.card .tag {{ font-size:24px; font-weight:700; text-transform:uppercase; letter-spacing:2px; margin:0 0 4px; }}
.card h3 {{ font-size:32px; font-weight:800; color:{NAVY}; line-height:1.15; }}
.card .ct {{ font-size:24px; line-height:1.35; color:#3D4466; margin:8px 0 0; }}
.foot {{ position:absolute; left:112px; bottom:40px; font-size:24px; color:#8A91AE; margin:0; }}
.defs {{ display:grid; grid-template-columns:1fr 1fr; gap:24px; margin-top:48px; }}
.def {{ background:#F3F5FA; border-radius:20px; padding:24px 32px; border-left:10px solid {TEAL}; }}
.def h3 {{ font-size:32px; color:{NAVY}; font-weight:800; }}
.def p {{ font-size:24px; color:#3D4466; margin:8px 0 0; line-height:1.35; }}
.note {{ font-size:24px; color:#5B6385; margin:32px 0 0; }}
.h2l {{ font-size:80px; color:#f4f1ec; }}
.fin {{ display:flex; flex-direction:column; gap:16px; margin-top:40px; }}
.fin-row {{ background:#14263f; border-radius:20px; border-left:10px solid {TEAL}; padding:18px 32px; display:flex; gap:32px; align-items:center; }}
.fin-row h3 {{ font-size:30px; color:#f4f1ec; width:300px; flex:0 0 300px; }}
.fin-row p {{ font-size:26px; color:#DDE3F5; margin:0; line-height:1.35; }}
#fin .eyebrow-l {{ margin-top:150px; }}
#cover .eyebrow-l {{ margin-top:190px; }}
#cover h1 {{ font-size:104px; }}
.kpi {{ width:360px; padding:24px 32px; }}
.kpi.ku {{ background:{TEAL}; }}
.kpi.ku .lbl {{ color:#E3F4FA; }}
.tile {{ background:#F3F5FA; border-radius:18px; border-left:10px solid {TEAL}; padding:8px 24px;  }}
.tile .tl {{ font-size:20px; font-weight:700; text-transform:uppercase; letter-spacing:2px; color:#5B6385; margin:0; }}
.tile .trow {{ display:flex; align-items:baseline; gap:20px; }}
.tile .tb {{ font-family:Fraunces, Georgia, serif; font-size:44px; font-weight:800; color:{NAVY}; margin:0; line-height:1.05; }}
.tile .tu {{ font-size:18px; color:#8A91AE; margin:0; font-weight:400; }}
.tile .tu span {{ font-weight:700; margin-right:6px; }}
.tile .td {{ font-size:22px; color:#3D4466; margin:2px 0 0; }}
.cards:has(.tile) {{ gap:12px; }}
.calc {{ display:flex; gap:20px; align-items:center; margin-top:36px; }}
.cc {{ background:#F3F5FA; border-radius:22px; padding:20px 22px; width:420px;  }}
.cc h3 {{ font-size:30px; color:{NAVY}; font-weight:800; margin-bottom:8px; }}
.ci {{ display:flex; align-items:baseline; font-size:21px; white-space:nowrap; color:#3D4466; padding:5px 0; border-bottom:1px solid #EEF0F6; }}
.ci span {{ flex:1; }}
.ci b {{ width:76px; text-align:right; color:{NAVY}; font-size:26px; }}
.ci em {{ width:80px; text-align:right; color:#8A91AE; font-style:normal; font-weight:700; font-size:24px; }}
.ci.cs em {{ font-size:28px; font-family:Fraunces, Georgia, serif; }}
.ci i {{ width:80px; text-align:right; color:#9AA1BD; font-style:normal; font-weight:400; font-size:20px; }}
.ci.ch b, .ci.ch i {{ font-size:18px; text-transform:uppercase; letter-spacing:1px; }}
.cop {{ font-size:20px; color:#8A91AE; text-align:center; margin:8px 0 2px; letter-spacing:1px; text-transform:uppercase; }}
.ci.cs {{ margin-top:10px; border:0; background:#F0F3FA; border-radius:12px; padding:8px 10px; font-weight:700; }}
.ci.cs b, .ci.cs i {{ font-size:24px; width:92px; font-family:Fraunces, Georgia, serif; }}
.cw {{ margin-top:10px; text-align:center; background:{NAVY}; color:#FFFFFF; border-radius:999px; font-size:24px; font-weight:700; padding:6px 0; }}
.ceq {{ font-family:Fraunces, Georgia, serif; font-size:80px; font-weight:800; color:{NAVY}; }}
.ctot {{ background:{NOCHE}; border-radius:24px; padding:28px 28px; width:330px; color:#FFFFFF; }}
.ctot .tl {{ font-size:22px; letter-spacing:2px; text-transform:uppercase; color:{ORO2}; margin:0; font-weight:700; }}
.ctot .tb {{ white-space:nowrap; font-family:Fraunces, Georgia, serif; font-size:84px; font-weight:800; margin:4px 0; line-height:1; }}
.ctot .tu2 {{ font-size:20px; color:#AEB6D6; margin:0; }}
.ctot .tu2 span {{ font-weight:700; margin-right:6px; }}
.ctot .cn {{ font-size:20px; color:#C9D2EC; margin:18px 0 0; line-height:1.35; }}
.defs4 {{ display:grid; grid-template-columns:repeat(4, 1fr); gap:20px; margin-top:28px; }}
.defs4 .def {{ padding:16px 22px; }}
.defs4 .def h3 {{ font-size:24px; }}
.defs4 .def p {{ font-size:21px; }}
.mu {{ display:flex; gap:28px; align-items:stretch; margin-top:40px; }}
.mbox {{ background:#F3F5FA; border-radius:24px; padding:28px 36px; width:640px;  border-top:10px solid {GRIS}; }}
.mbox.hi {{ width:900px; border-top-color:{UC}; }}
.mbox .tl {{ font-size:22px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:#5B6385; margin:0; }}
.mbox .tb {{ font-family:Fraunces, Georgia, serif; font-size:96px; font-weight:800; color:{NAVY}; margin:4px 0 0; line-height:1; }}
.mbox.hi .tb {{ color:#7A82A3; font-size:72px; }}
.mbox .mt {{ font-size:24px; color:#3D4466; line-height:1.38; margin:10px 0 0; }}
.mbox .mm {{ display:inline-block; margin:16px 0 0; background:#F0F3FA; border-radius:999px; padding:6px 18px; font-size:22px; color:{NAVY}; font-weight:700; }}
.mnums {{ display:flex; gap:48px; }}
.mnums .mt {{ margin:0; font-weight:700; color:#5B6385; }}
.marrow {{ font-family:Fraunces, Georgia, serif; font-size:72px; color:{TEAL}; align-self:center; font-weight:800; }}
.mnote {{ display:grid; grid-template-columns:repeat(3, 1fr); gap:24px; margin-top:28px; }}
.mnote div {{ background:#F3F5FA; border-radius:20px; padding:18px 26px; border-left:10px solid {GRIS}; }}
.mnote h3 {{ font-size:26px; color:{NAVY}; font-weight:800; }}
.mnote p {{ font-size:22px; color:#3D4466; margin:6px 0 0; line-height:1.35; }}
table.hx {{ width:100%; border-collapse:separate; border-spacing:0 6px; font-size:26px; color:#3D4466; }}
.hx th {{ font-weight:700; color:{NAVY}; text-align:center; font-size:24px; }}
.hx thead th small {{ display:block; font-size:18px; color:#8A91AE; font-weight:600; }}
.hx tr.sb th {{ font-size:18px; text-transform:uppercase; letter-spacing:1px; color:#5B6385; }}
.hx tr.sb th.u {{ color:#9AA1BD; }}
.hx tbody th {{ text-align:left; padding:10px 14px; font-size:26px; }}
.hx td {{ text-align:center; padding:10px 0; border-top:1px solid #EEF0F6; border-bottom:1px solid #EEF0F6; }}
.hx td:nth-child(odd) {{ color:#8A91AE; font-weight:400; font-size:22px; }}
.hx tr.dr th, .hx tr.dr td {{ font-weight:800; }}
.hx tr.dr th {{ color:#FFFFFF; background:{NAVY}; border-radius:10px 0 0 10px; }}
.rt {{ width:100%; border-collapse:separate; border-spacing:0; margin-top:28px; font-size:22px; }}
.rt th, .rt td {{ padding:7px 8px; text-align:center; }}
.rt td.dim {{ color:#9AA1BD; }}
.rt .gt {{ background:{NAVY}; color:#FFFFFF; font-family:Fraunces, Georgia, serif; font-size:26px; border-radius:12px 12px 0 0; border-left:6px solid #F5F7FB; }}
.rt .gt.gob {{ background:#8A6A3D; }}
.rt .gt.gu {{ background:#C9CEDD; color:{NAVY}; font-size:20px; }}
.rt tr.sh th {{ font-size:17px; color:#5B6385; background:#E6EAF4; border-left:1px solid #F5F7FB; }}
.rt th.kl {{ text-align:left; color:{NAVY}; font-size:21px; padding-left:4px; width:210px; background:transparent; }}
.rt td {{ color:#3D4466; border-bottom:1px solid #E3E6EF; background:#FFFFFF; }}
.rt td.tot {{ background:#DCE3F7; font-family:Fraunces, Georgia, serif; font-size:40px; font-weight:800; color:{NAVY}; border-right:6px solid #F5F7FB; }}
.rt td.tot.gob {{ background:#F3EBDD; color:#8A6A3D; }}
.rt td.tot.gu {{ background:#F0F2F7; color:#7A82A3; font-size:28px; }}
.rt tr.rs th, .rt tr.rs td:not(.tot) {{ font-weight:800; background:#EEF1F8; }}
.rt tr.pw td {{ font-size:18px; background:#F0F3FA; border:1px solid #D5D9E6; }}
.rt tr.pw th {{ font-size:18px; }}
.rn {{ font-size:20px; color:#5B6385; margin:12px 0 0; }}
.rcs {{ display:grid; grid-template-columns:repeat(3, 1fr); gap:24px; margin-top:22px; }}
.rc {{ background:#F3F5FA; border-radius:16px; border-top:6px solid {TEAL}; padding:14px 22px;  }}
.rc h3 {{ font-size:26px; color:{NAVY}; font-weight:800; }}
.rc p {{ font-size:21px; color:#3D4466; margin:6px 0 0; line-height:1.35; }}
.hxn {{ font-size:20px; color:#5B6385; margin:12px 0 0; }}
.hxn span {{ display:inline-block; width:22px; height:22px; border-radius:5px; vertical-align:-4px; margin:0 8px 0 20px; border:1px solid #D5D9E6; }}

/* Slide "resultado" = diseño de "Evolución Salud de Marca" del deck Plan de Mkt 2026-2027 */
section.bts {{ background:#FFFFFF; color:#0B1E6E; padding:100px 128px 120px; display:flex; flex-direction:column; gap:30px; }}
.bts .kick {{ font-size:24px; letter-spacing:4px; font-weight:600; color:#B08D5E; margin:0; }}
.bts .t {{ font-family:Fraunces, Georgia, serif; font-size:68px; font-weight:400; line-height:1.06; color:#0B1E6E; margin:0; }}
.bts .t i {{ color:#2348B8; }}
.bts p {{ margin:0; }}
.bts .axg {{ display:grid; width:1664px; }}
.bts .axbt {{ grid-template-columns:240px 16px 100px 100px 100px 112px 16px 100px 100px 100px 112px 16px 100px 100px 100px 112px 16px 124px; }}
.bts .axy {{ background:#0B1E6E; border-radius:12px 12px 0 0; padding:8px; }}
.bts .axy p {{ font-size:26px; font-weight:700; color:#fff; text-align:center; }}
.bts .ax26 {{ background:#8A6A3C; }}
.bts .axh {{ background:#E9EEF8; padding:10px 4px; }}
.bts .axh p {{ color:#0B1E6E; font-size:16px; font-weight:700; text-align:center; }}
.bts .axh.axsm {{ background:#D3DDF5; }}
.bts .axh.axk {{ background:none; }}
.bts .axh.axk p {{ color:#4A5568; text-align:left; padding-left:10px; }}
.bts .axc {{ padding:11px 4px; border-bottom:1px solid #E1E5EE; }}
.bts .axc p {{ font-size:19px; color:#0B1E6E; text-align:center; font-variant-numeric:tabular-nums; }}
.bts .axc.axk p {{ text-align:left; font-weight:600; padding-left:10px; white-space:nowrap; font-size:20px; }}
.bts .axc.axr {{ background:#F3F5FA; }}
.bts .axc.axr p {{ font-weight:700; color:#0B1E6E; }}
.bts .axc.up p {{ color:#1f6b45; }}
.bts .axc.dn p {{ color:#a12d2d; }}
.bts .axc.axr.up p, .bts .axc.axr.dn p {{ font-weight:700; }}
.bts .axt {{ background:#D3DDF5; display:flex; align-items:center; justify-content:center; }}
.bts .axt p {{ font-family:Fraunces, Georgia, serif; font-size:30px; letter-spacing:-0.5px; color:#0B1E6E; }}
.bts .ax26t {{ background:#F3ECE1; }}
.bts .ax26t p {{ color:#8A6A3C; }}
.bts .btwr {{ display:flex; align-items:center; gap:16px; width:1664px; margin-top:-16px; }}
.bts .btwl {{ flex:none; box-sizing:border-box; padding-right:8px; text-align:right; font-size:20px; font-weight:700; color:#0B1E6E; white-space:nowrap; }}
.bts .btw {{ width:412px; flex:none; font-size:20px; font-weight:600; color:#0B1E6E; font-variant-numeric:tabular-nums; border-collapse:collapse; }}
.bts .btw tr {{ background:#E9EEF8; }}
.bts .btw td {{ padding:8px 4px; }}
.bts .row {{ display:flex; }}
.bts .tkt {{ flex:1.15; }}
.bts .tk3.tot {{ background:{NOCHE}; border-top-color:{ORO}; padding:14px 22px; }}
.bts .tk3.tot .tk3-h {{ color:{ORO2}; font-size:19px; text-transform:uppercase; letter-spacing:2px; }}
.bts .tk3.tot p.tkbig {{ font-family:Fraunces, Georgia, serif; font-size:56px; color:#fff; line-height:1; margin:2px 0 4px; }}
.bts .tk3.tot p.tkd {{ display:flex; justify-content:space-between; font-size:22px; color:#C9D2EC; border-top:1px solid #2B3B58; padding-top:6px; margin:0; }}
.bts .tk3.tot p.tkd b {{ color:#fff !important; }}
.bts .tk3.tot p.tkd b[style*="a12d2d"] {{ color:#F2A7A7 !important; }}
.bts .tk3 p.tkm {{ font-size:34px; font-weight:700; margin:0; }}
.bts .tk3 p.tkm span {{ font-size:20px; font-weight:400; color:#5B6385; }}
.bts .tk3 p.tks {{ font-size:18px; color:#4A5568; margin:0; }}
.bts .tk3w {{ flex:1; display:flex; flex-direction:column; gap:6px; }}
.bts .tk3 {{ background:#F3F5FA; border-radius:14px; padding:12px 18px; border-top:5px solid #C9A97E; display:flex; flex-direction:column; gap:6px; }}
.bts .tk3.up {{ border-top-color:#1f6b45; }}
.bts .tk3.dn {{ border-top-color:#a12d2d; }}
.bts .tk3 .tk3-h {{ font-size:24px; font-weight:700; color:#0B1E6E; }}
.bts .tk3 p {{ font-size:24px; line-height:1.35; color:#4A5568; }}
.bts .pn {{ position:absolute; right:128px; bottom:36px; font-size:24px; color:#6B7280; }}
.bts .logo-n {{ right:128px; }}

.mt3 {{ display:grid; grid-template-columns:1fr 1.15fr 1fr; gap:28px; margin-top:32px; }}
.mcol {{ background:#F3F5FA; border-radius:22px; padding:26px 30px;  border-top:5px solid {ORO}; }}
.mcol h3 {{ font-size:30px; color:{NAVY}; font-weight:800; margin-bottom:12px; }}
.mbig {{ font-family:Fraunces, Georgia, serif; font-size:88px; font-weight:800; color:{NAVY}; margin:0; line-height:1; }}
.msub {{ font-size:22px; color:#3D4466; margin:6px 0 10px; line-height:1.35; }}
.mcol ul {{ margin:0; padding-left:24px; }}
.mcol li {{ font-size:20px; color:#3D4466; line-height:1.38; margin-bottom:8px; }}
.mcol dl {{ margin:0; }}
.mcol dt {{ font-size:22px; font-weight:800; color:{NAVY}; margin-top:10px; }}
.mcol dd {{ font-size:20px; color:#3D4466; margin:2px 0 0; line-height:1.35; }}
.mnote2 {{ font-size:18px; color:#8A91AE; margin:14px 0 0; }}
.mlbl {{ font-size:18px; letter-spacing:2px; text-transform:uppercase; color:{ORO}; font-weight:700; margin:14px 0 4px; }}
.mf {{ font-size:22px; font-weight:700; color:{NAVY}; background:#F0F3FA; border-radius:12px; padding:10px 14px; margin:0; line-height:1.35; }}
.mpz {{ width:100%; border-collapse:collapse; margin-top:10px; font-size:20px; color:{NAVY}; }}
.mpz th {{ font-size:16px; text-transform:uppercase; letter-spacing:1px; color:#5B6385; text-align:center; padding:6px; border-bottom:2px solid #D5D9E6; }}
.mpz td {{ text-align:center; padding:6px; border-bottom:1px solid #EEF0F6; font-variant-numeric:tabular-nums; }}
.mpz td:first-child, .mpz th:first-child {{ text-align:left; font-weight:700; }}

.mg {{ background:#FFFFFF; border-radius:12px; padding:12px 16px; margin-top:12px; border-left:5px solid {NAVY}; }}
.mg + .mg {{ border-left-color:{CIELO}; }}
.mgt {{ font-size:22px; font-weight:800; color:{NAVY}; margin:0; }}
.mgs {{ font-size:18px; color:#5B6385; margin:2px 0 8px; }}
.mgn {{ display:flex; gap:28px; }}
.mgn b {{ font-family:Fraunces, Georgia, serif; font-size:34px; font-weight:400; color:{NAVY}; display:block; line-height:1; }}
.mgn span {{ font-size:16px; color:#5B6385; }}
.mft {{ font-size:18px; color:#5B6385; margin:14px 0 0; }}
.mobj {{ font-family:Fraunces, Georgia, serif; font-size:72px; color:{ORO}; margin:4px 0 0; line-height:1; }}
.mcol dt {{ font-size:24px !important; margin-top:18px !important; }}
.mcol dd {{ font-size:22px !important; }}
"""

os.makedirs(os.path.join(OUT, "project/slides"), exist_ok=True)
for sid, h in slides:
    open(os.path.join(OUT, f"project/slides/{sid}.html"), "w").write(h)
open(os.path.join(OUT, "project/deck.css"), "w").write(CSS)
ids = [s for s, _ in slides]
ids.remove("metodo"); ids.insert(1, "metodo")  # cómo se mide, enseguida de la portada
ids.remove("resultado"); ids.insert(2, "resultado")
ids.remove("ventaja"); ids.insert(ids.index("fin"), "ventaja")  # la tendencia va al final, no compite con el resultado
deck = {"v": 5, "createdOnFiles": {"v": 1, "at": "2026-12-09T11:29:03Z"}, "lists": "css", "format": {"v": 1, "shared": ["project/deck.css"]},
        "title": "Resultado Brand Tracking 2026", "order": ids, "cover": "cover",
        "sections": {"g": {"description": "Resultado Brand Tracking 2026", "start": "cover"}, "m": {"description": "Metodología", "start": "metodo"},
                     "t": {"description": "Drean total", "start": "general"}, "lav": {"description": "Lavado", "start": "lav-sep"},
                     "ref": {"description": "Refrigeración", "start": "ref-sep"}, "coc": {"description": "Cocción", "start": "coc-sep"}, "ten": {"description": "Tendencia", "start": "ventaja"},
                     "fin": {"description": "Conclusiones", "start": "fin"}},
        "faces": {"fraunces": {"family": "Fraunces", "href": "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700&display=swap"}, "inter": {"family": "Inter", "href": "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"}},
        "designSystems": []}
json.dump(deck, open(os.path.join(OUT, "project/deck.json"), "w"), ensure_ascii=False)
print(len(ids), ids)
