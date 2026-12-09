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
NAVY, TEAL, CIELO, GRIS, GRIS2, TINTA = "#00064F", "#007297", "#7CC4DD", "#A9B0C8", "#D5D9E6", "#0B1240"
VERDE, ROJO, AMBAR = "#00A651", "#D62F3A", "#E8A200"
COMP = ["#A9B0C8", "#7CC4DD", "#5B6385", "#D5D9E6", "#007297", "#8B93B3"]


def f1(v):
    return "—" if v is None else f"{v:,.1f}".replace(",", "X").replace(".", ",").replace("X", ".")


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


GLOBAL = glob(lambda c, w: sm(D[c]["Drean"][w]))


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
            fs = 24 if bw >= 56 else 20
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
    pad_l, pad_b, pad_t, pad_r = 64, 56, 24, 260
    vals = [v for s in series for v in s["values"] if v is not None]
    vmax, vmin = -(-max(vals) * 1.1 // 5) * 5, 0  # tope redondo a múltiplo de 5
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
        pts = [(x(i), y(v)) for i, v in enumerate(s["values"]) if v is not None]
        dr = s["name"] == "Drean"
        sw = 7 if dr else 3
        out.append(f'<polyline points="{" ".join(f"{a:.1f},{b:.1f}" for a,b in pts)}" fill="none" stroke="{s["color"]}" stroke-width="{sw}" stroke-linejoin="round"/>')
        for a, b in pts:
            out.append(f'<circle cx="{a:.1f}" cy="{b:.1f}" r="{9 if dr else 6}" fill="{s["color"]}"/>')
        last = s["values"][-1]  # sin dato en la última ola: se dice, no se muestra un valor viejo
        ends.append([pts[-1][1], s, last])
    ends.sort(key=lambda e: e[0])  # etiquetas al final de cada línea sin encimarse
    for i in range(1, len(ends)):
        if ends[i][0] - ends[i - 1][0] < 30:
            ends[i][0] = ends[i - 1][0] + 30
    for yy, s, last in ends:
        dr = s["name"] == "Drean"
        out.append(f'<text x="{w-pad_r+24}" y="{yy+8:.1f}" font-size="24" font-weight="{700 if dr else 400}" fill="{NAVY if dr else "#4A5277"}">{E(s["name"])} · {f1(last) + "%" if last is not None else "s/d nov-26"}</text>')
    out.append("</svg>")
    return "".join(out)


# ---------- piezas de slide ----------
def card(col, estado, tit, txt):
    return (f'<div class="card" style="border-left-color:{col}"><p class="tag" style="color:{col}">{E(estado)}</p>'
            f'<h3>{E(tit)}</h3><p class="ct">{E(txt)}</p></div>')


def content(sid, eyebrow, title, sub, chart, cards, notes=""):
    return (f'<section id="{sid}" class="ct-slide">\n<p class="eyebrow">{E(eyebrow)}</p>\n<h2>{E(title)}</h2>\n'
            f'<p class="sub">{E(sub)}</p>\n<div class="body"><div class="chart">{chart}</div>\n<div class="cards">{"".join(cards)}</div></div>\n'
            f'<img class="logo-n" src="{LOGO_N}" alt="Drean">\n<p class="foot">Fuente: Kantar Brand Tracking · olas de noviembre 2023–2026</p>\n'
            + (f"<aside>{E(notes)}</aside>\n" if notes else "") + "</section>\n")


slides = []  # (id, html)

# Portada
slides.append(("cover", f'''<section id="cover" class="dark">
<img class="logo-w" src="{LOGO_W}" alt="Drean">
<p class="eyebrow-l">Brand Tracking · Kantar</p>
<h1>Brand Equity<br>Drean 2023–2026</h1>
<p class="lead">Evolución de la salud de marca en las olas de noviembre: Drean total, Lavado, Refrigeración y Cocción.</p>
<div class="kpi-row">
<div class="kpi"><p class="big">{f1(GLOBAL[3])}</p><p class="lbl">Salud de Marca Drean · nov-26</p></div>
<div class="kpi"><p class="big">{sg(GLOBAL[3]-GLOBAL[2])}</p><p class="lbl">vs nov-25</p></div>
<div class="kpi"><p class="big">{sg(GLOBAL[3]-GLOBAL[0])}</p><p class="lbl">vs nov-23</p></div>
</div>
</section>
'''))

# Cómo se mide
defs = [("Top of Mind", "% que nombra a la marca primero, sin ayuda."), ("Share of Mind", "% que nombra a la marca sin ayuda, en cualquier lugar."),
        ("Intención de compra", "% para el que la marca sería su primera opción."), ("Poder de marca", "Predisposición a elegir la marca (Kantar)."),
        ("Salud de Marca", "Promedio de los 4 indicadores, por categoría."), ("Drean total", "Lavado 62% · Refrigeración 35% · Cocción 3% (2025–26)."),
        ("Hélice", "Significativa · Diferente · Saliente. Índice: 100 = promedio de las marcas.")]
slides.append(("como", '<section id="como" class="light">\n<p class="eyebrow">Cómo leer</p>\n<h2>Cómo se mide la salud de marca</h2>\n<div class="defs">'
               + "".join(f'<div class="def"><h3>{E(a)}</h3><p>{E(b)}</p></div>' for a, b in defs)
               + f'</div>\n<p class="note">Solo olas de noviembre (anuales); las mediciones de mitad de año no se incluyen.</p>\n<img class="logo-n" src="{LOGO_N}" alt="Drean">\n</section>\n'))

# General 1
g = GLOBAL
cat_d = {c: sm_serie(c)[3] - sm_serie(c)[2] for c, _ in CATS}
slides.append(("general", content("general", "Drean total", f"La salud de marca de Drean se mantiene entre {f1(min(g))} y {f1(max(g))} desde 2023",
    "Salud de Marca Drean ponderada por categoría · puntos",
    svg_bars(OLAS, [{"name": "Salud de Marca", "values": g, "colors": [GRIS2, GRIS, GRIS, NAVY], "color": NAVY, "aria": "Salud de Marca Drean por ola"}], legend=False),
    [card(tono(g[3]-g[2]), est(g[3]-g[2]), f"{f1(g[3])} puntos en 2026", f"{sg(g[3]-g[2])} vs nov-25 y {sg(g[3]-g[0])} vs nov-23: estable, sin crecer."),
     card(VERDE, "Mejora", "Lavado sostiene el total", f"Pesa 62% y subió {sg(cat_d['lav'])} pts en el año."),
     card(ROJO, "Baja", "Refrigeración explica la caída", f"Bajó {sg(cat_d['ref'])} pts y vuelve al nivel de nov-23.")])))

# General 2
v = {c: sm_serie(c) for c, _ in CATS}
slides.append(("cats", content("cats", "Drean total", "Lavado lidera; Refrigeración retrocede y Cocción crece por tercer año",
    "Salud de Marca de Drean por categoría · puntos",
    svg_bars(OLAS, [{"name": l, "values": v[c], "color": col} for (c, l), col in zip(CATS, [NAVY, GRIS, TEAL])]),
    [card(tono(cat_d["lav"]), est(cat_d["lav"]), f"Lavado {f1(v['lav'][3])}", f"{sg(cat_d['lav'])} vs nov-25, pero {sg(v['lav'][3]-v['lav'][0])} vs nov-23."),
     card(tono(cat_d["ref"]), est(cat_d["ref"]), f"Refrigeración {f1(v['ref'][3])}", f"{sg(cat_d['ref'])} vs nov-25: pierde las subas de 2024 y 2025."),
     card(tono(cat_d["coc"]), est(cat_d["coc"]), f"Cocción {f1(v['coc'][3])}", f"De {f1(v['coc'][0])} en nov-23 a {f1(v['coc'][3])}: {sg(v['coc'][3]-v['coc'][0])} pts.")])))

# General 3: aporte
ap = [D["pesos"][W[3]][c] * v[c][3] - D["pesos"][W[2]][c] * v[c][2] for c, _ in CATS]
f2 = lambda x: f"{x:.2f}".replace(".", ",")
slides.append(("aporte", content("aporte", "Drean total", "Refrigeración explica la baja de 2026; Lavado la compensa en parte",
    "Aporte de cada categoría al cambio nov-25 → nov-26 · puntos ponderados",
    svg_bars([l for _, l in CATS], [{"name": "Aporte", "values": ap, "colors": [VERDE if a > 0.05 else ROJO if a < -0.05 else GRIS for a in ap], "color": NAVY, "aria": "Aporte por categoría"}], legend=False, fmt=lambda x: sg(x, f2)),
    [card(AMBAR, "Estable", f"Total {sg(sum(ap))} en el año", f"Lavado {sg(ap[0])}, Refrigeración {sg(ap[1])}, Cocción {sg(ap[2], f2)}."),
     card(ROJO, "Baja", "Refrigeración pesa 35%", f"Cada punto que pierde resta 0,35 al total: este año, {sg(ap[1])}."),
     card(TEAL, "Dato", "Cocción pesa poco", f"Con 3% del peso, su mejora suma {sg(ap[2], f2)} pts al total.")])))

# General 4: indicadores ponderados
gd = {k: glob(lambda c, w, k=k: D[c]["Drean"][w][k]) for k, _ in DIMS}
slides.append(("indic", content("indic", "Drean total", "La intención de compra crece; el Top of Mind no recupera el nivel de 2023",
    "Indicadores de Drean ponderados por categoría · %",
    svg_bars([l for _, l in DIMS], [{"name": o, "values": [gd[k][i] for k, _ in DIMS], "color": col} for i, (o, col) in enumerate(zip(OLAS, [GRIS2, GRIS, CIELO, NAVY]))]),
    [card(tono(gd["tom"][3]-gd["tom"][0]), est(gd["tom"][3]-gd["tom"][0]), f"Top of Mind {f1(gd['tom'][3])}%", f"{sg(gd['tom'][3]-gd['tom'][0])} pts vs nov-23 y {sg(gd['tom'][3]-gd['tom'][2])} vs nov-25."),
     card(tono(gd["int"][3]-gd["int"][0]), est(gd["int"][3]-gd["int"][0]), f"Intención {f1(gd['int'][3])}%", f"{sg(gd['int'][3]-gd['int'][0])} pts vs nov-23: el indicador que más mejoró."),
     card(tono(gd["poder"][3]-gd["poder"][2]), est(gd["poder"][3]-gd["poder"][2]), f"Poder {f1(gd['poder'][3])}%", f"{sg(gd['poder'][3]-gd['poder'][2])} vs nov-25 y {sg(gd['poder'][3]-gd['poder'][0])} vs nov-23.")])))

TIT = {
    "lav": ["Drean mejora en 2026, pero el Top of Mind sigue 12 pts debajo de 2023", "Drean lidera con amplia ventaja sobre Samsung",
            "Drean tiene el mayor Poder de marca; Philco es la que más crece", "Drean es la marca más saliente; Samsung, la más diferente"],
    "ref": ["Drean cae en todos los indicadores en 2026", "Drean queda 4º, detrás de Samsung, Gafa y Whirlpool",
            "El Poder de Drean vuelve al nivel de 2023", "Drean está en el promedio y no se diferencia"],
    "coc": ["Drean mejora la intención de compra y el Top of Mind", "Drean queda 4º de 5 marcas; Escorial y Whirlpool lideran",
            "Whirlpool lidera el Poder; Drean baja en 2026", "Drean en el promedio; Whirlpool, la más diferente"],
}

for c, label in CATS:
    tab, dr = D[c], D[c]["Drean"]
    marcas = list(tab)
    s = sm_serie(c)
    # Separador
    slides.append((f"{c}-sep", f'''<section id="{c}-sep" class="dark sep">
<img class="logo-w" src="{LOGO_W}" alt="Drean">
<p class="eyebrow-l">Categoría</p>
<h1>{E(label)}</h1>
<div class="kpi-row">
<div class="kpi"><p class="big">{f1(s[3])}</p><p class="lbl">Salud de Marca Drean · nov-26</p></div>
<div class="kpi"><p class="big">{sg(s[3]-s[2])}</p><p class="lbl">vs nov-25</p></div>
<div class="kpi"><p class="big">{sg(s[3]-s[0])}</p><p class="lbl">vs nov-23</p></div>
</div>
</section>
'''))
    d = lambda k: dr["nov-26"][k] - dr["nov-25"][k]
    d3 = lambda k: dr["nov-26"][k] - dr["nov-23"][k]
    kc = lambda k, l: card(tono(d(k), 1), est(d(k), 1), f"{l}: {fx(dr['nov-26'][k])}%", f"{sg(d(k), fx)} pts vs nov-25 ({sg(d3(k), fx)} vs nov-23).")
    slides.append((f"{c}-kpis", content(f"{c}-kpis", label, TIT[c][0], f"Drean · Top of Mind, Share of Mind, Intención y Poder · %",
        svg_bars([l for _, l in DIMS], [{"name": o, "values": [dr[W[i]][k] for k, _ in DIMS], "color": col} for i, (o, col) in enumerate(zip(OLAS, [GRIS2, GRIS, CIELO, NAVY]))], fmt=fx),
        [kc("tom", "Top of Mind"), kc("int", "Intención de compra"),
         card(tono(s[3]-s[2]), est(s[3]-s[2]), f"Salud de Marca {f1(s[3])}", f"Era {f1(s[2])} en nov-25 y {f1(s[0])} en nov-23.")],
        notes=" | ".join(f"{w}: TOM {dr[w]['tom']} · SOM {dr[w]['som']} · Int {dr[w]['int']} · Poder {dr[w]['poder']}" for w in W))))

    con = sorted([(m, sm(tab[m]["nov-26"]), sm(tab[m]["nov-25"])) for m in marcas if sm(tab[m]["nov-26"]) is not None], key=lambda r: -r[1])
    sin = [m for m in marcas if sm(tab[m]["nov-26"]) is None]
    pos = [m for m, _, _ in con].index("Drean")
    sube = max([r for r in con if r[2] is not None], key=lambda r: r[1] - r[2])
    c1 = card(VERDE, "Líder", f"Drean 1º de {len(con)}", f"{f1(con[pos][1])} pts, {sg(con[pos][1]-con[1][1])} sobre {con[1][0]}.") if pos == 0 else \
        card(ROJO, "Brecha", f"Drean {pos+1}º de {len(con)}", f"{f1(con[pos][1])} pts vs {f1(con[0][1])} de {con[0][0]} ({sg(con[pos][1]-con[0][1])}).")
    c2 = card(TEAL, "Competencia", f"{sube[0]} es la que más sube", f"{sg(sube[1]-sube[2])} pts en el año ({f1(sube[2])} → {f1(sube[1])}).") if sube[1] > sube[2] else \
        card(AMBAR, "Competencia", "Ninguna marca sube", f"La que menos cae es {sube[0]}: {sg(sube[1]-sube[2])} pts.")
    c3 = card(TEAL, "Cobertura", "Marcas medidas", f"{', '.join(sin)}: sin los 4 indicadores en nov-26." if sin else "Todas con los 4 indicadores en nov-26.")
    slides.append((f"{c}-comp", content(f"{c}-comp", label, TIT[c][1], "Salud de Marca por marca · Nov 2025 vs Nov 2026 · puntos",
        svg_bars([m for m, _, _ in con], [{"name": "Nov 25", "values": [r[2] for r in con], "color": GRIS2},
                                         {"name": "Nov 26", "values": [r[1] for r in con], "color": GRIS, "colors": [NAVY if m == "Drean" else GRIS for m, _, _ in con]}]),
        [c1, c2, c3])))

    conp = sorted([m for m in marcas if any(tab[m].get(w, {}) and tab[m][w].get("poder") is not None for w in W)], key=lambda m: -(tab[m]["nov-26"].get("poder") or 0))
    cols = {}
    ci = 0
    for m in conp:
        if m == "Drean":
            cols[m] = NAVY
        else:
            cols[m] = COMP[ci % len(COMP)]
            ci += 1
    ult = [m for m in conp if tab[m]["nov-26"].get("poder") is not None]
    rank = ult.index("Drean") + 1
    def base(m):
        return next(tab[m][w]["poder"] for w in W if tab[m].get(w) and tab[m][w].get("poder") is not None)
    delta = sorted([(m, tab[m]["nov-26"]["poder"] - base(m)) for m in ult], key=lambda r: -r[1])
    dp = dr["nov-26"]["poder"] - dr["nov-25"]["poder"]
    txt1 = f"{sg(dp)} vs nov-25; 2º {ult[1]} con {f1(tab[ult[1]]['nov-26']['poder'])}%." if rank == 1 else f"{sg(dp)} vs nov-25; líder: {ult[0]} {f1(tab[ult[0]]['nov-26']['poder'])}%."
    slides.append((f"{c}-poder", content(f"{c}-poder", label, TIT[c][2], "Poder de marca por marca · %",
        svg_lines(OLAS, [{"name": m, "values": [(tab[m].get(w) or {}).get("poder") for w in W], "color": cols[m]} for m in conp]),
        [card(VERDE if rank == 1 else AMBAR, "Drean", f"Drean {f1(dr['nov-26']['poder'])}% ({rank}º)", txt1),
         card(TEAL, "Desde 2023", f"{delta[0][0]} gana más", f"{sg(delta[0][1])} pts de Poder entre la primera ola medida y nov-26."),
         card(ROJO, "Desde 2023", f"{delta[-1][0]} pierde más", f"{sg(delta[-1][1])} pts de Poder en el mismo período.")])))

    conh = [m for m in marcas if tab[m]["nov-26"].get("sig") is not None]
    top = lambda k: max(conh, key=lambda m: tab[m]["nov-26"][k])
    h = lambda k: dr["nov-26"][k]
    hd = lambda k: dr["nov-26"][k] - dr["nov-25"][k]
    hc = lambda k, l: card(VERDE if h(k) >= 105 else ROJO if h(k) <= 95 else AMBAR, "Sobre el promedio" if h(k) >= 105 else "Bajo el promedio" if h(k) <= 95 else "En el promedio", f"{l} {f0(h(k))}",
                           f"{sg(hd(k), f0)} vs nov-25. Más alta: {top(k)} ({f0(tab[top(k)]['nov-26'][k])}).")
    slides.append((f"{c}-helice", content(f"{c}-helice", label, TIT[c][3], "Hélice de Kantar · Nov 2026 · índice (100 = promedio de las marcas)",
        svg_bars(conh, [{"name": l, "values": [tab[m]["nov-26"][k] for m in conh], "color": col} for (k, l), col in zip(HELICE, [NAVY, GRIS, CIELO])], fmt=f0),
        [hc("sig", "Significativa"), hc("dif", "Diferente"), hc("sal", "Saliente")])))

# Cierre
fin = [("Drean total", f"Salud de Marca {f1(GLOBAL[3])} (nov-23 {f1(GLOBAL[0])}): estable, sin crecimiento en 3 años.", AMBAR),
       ("Lavado", f"Líder con {f1(v['lav'][3])} pts. Recupera {sg(cat_d['lav'])} en 2026; el Top of Mind ({D['lav']['Drean']['nov-26']['tom']}%) sigue debajo de 2023 ({D['lav']['Drean']['nov-23']['tom']}%).", VERDE),
       ("Refrigeración", f"Cae a {f1(v['ref'][3])} ({sg(cat_d['ref'])}): baja en los 4 indicadores y explica la baja del total.", ROJO),
       ("Cocción", f"Sube por tercer año ({f1(v['coc'][0])} → {f1(v['coc'][3])}), pero sigue 4º y pesa 3% del total.", VERDE),
       ("Hélice", f"Drean es la marca más saliente en Lavado ({D['lav']['Drean']['nov-26']['sal']}); en Refrigeración y Cocción queda cerca del promedio en diferenciación.", TEAL)]
slides.append(("fin", '<section id="fin" class="dark">\n<img class="logo-w" src="' + LOGO_W + '" alt="Drean">\n<p class="eyebrow-l">Conclusiones</p>\n<h2 class="h2l">Qué dicen los datos</h2>\n<div class="fin">'
               + "".join(f'<div class="fin-row" style="border-left-color:{col}"><h3>{E(a)}</h3><p>{E(b)}</p></div>' for a, b, col in fin) + "</div>\n</section>\n"))

CSS = f"""
section {{ padding:96px 112px; font-family:'Inter', Arial, sans-serif; color:{TINTA}; }}
h1, h2, h3 {{ font-family:'Montserrat', Arial, sans-serif; margin:0; }}
section.dark {{ background:{NAVY}; color:#F4F6FB; }}
section.light, section.ct-slide {{ background:#F5F7FB; }}
.logo-w {{ position:absolute; left:112px; top:96px; width:240px; height:75px; object-fit:contain; }}
.logo-n {{ position:absolute; right:112px; top:88px; width:160px; height:50px; object-fit:contain; }}
.eyebrow-l {{ font-size:28px; letter-spacing:4px; text-transform:uppercase; color:{CIELO}; margin:250px 0 24px; font-weight:600; }}
.dark h1 {{ font-size:120px; line-height:1.0; font-weight:800; color:#FFFFFF; }}
.lead {{ font-size:32px; line-height:1.4; color:#C9D2EC; width:1200px; margin:32px 0 0; }}
.kpi-row {{ position:absolute; left:112px; bottom:96px; display:flex; gap:24px; }}
.kpi {{ background:#0B1466; border-radius:24px; padding:28px 40px; width:420px; }}
.kpi .big {{ font-family:'Montserrat', Arial, sans-serif; font-size:72px; font-weight:800; color:#FFFFFF; margin:0; }}
.kpi .lbl {{ font-size:24px; color:{CIELO}; margin:8px 0 0; }}
.sep h1 {{ font-size:140px; }}
.eyebrow {{ font-size:24px; letter-spacing:4px; text-transform:uppercase; color:{TEAL}; font-weight:700; margin:0 0 12px; }}
.ct-slide h2, .light h2 {{ font-size:48px; line-height:1.12; font-weight:800; color:{NAVY}; width:1500px; }}
.sub {{ font-size:24px; color:#5B6385; margin:14px 0 0; }}
.body {{ display:flex; gap:40px; margin-top:36px; }}
.chart {{ background:#FFFFFF; border-radius:24px; padding:28px 32px 16px; width:1124px; box-shadow:0 2px 12px rgba(0,6,79,.06); }}
.cards {{ display:flex; flex-direction:column; gap:20px; width:532px; }}
.card {{ background:#FFFFFF; border-radius:20px; border-left:10px solid {TEAL}; padding:20px 28px; box-shadow:0 2px 12px rgba(0,6,79,.06); }}
.card .tag {{ font-size:24px; font-weight:700; text-transform:uppercase; letter-spacing:2px; margin:0 0 4px; }}
.card h3 {{ font-size:32px; font-weight:800; color:{NAVY}; line-height:1.15; }}
.card .ct {{ font-size:24px; line-height:1.35; color:#3D4466; margin:8px 0 0; }}
.foot {{ position:absolute; left:112px; bottom:40px; font-size:24px; color:#8A91AE; margin:0; }}
.defs {{ display:grid; grid-template-columns:1fr 1fr; gap:24px; margin-top:48px; }}
.def {{ background:#FFFFFF; border-radius:20px; padding:24px 32px; border-left:10px solid {TEAL}; }}
.def h3 {{ font-size:32px; color:{NAVY}; font-weight:800; }}
.def p {{ font-size:24px; color:#3D4466; margin:8px 0 0; line-height:1.35; }}
.note {{ font-size:24px; color:#5B6385; margin:32px 0 0; }}
.h2l {{ font-size:72px; color:#FFFFFF; font-weight:800; }}
.fin {{ display:flex; flex-direction:column; gap:16px; margin-top:40px; }}
.fin-row {{ background:#0B1466; border-radius:20px; border-left:10px solid {TEAL}; padding:18px 32px; display:flex; gap:32px; align-items:center; }}
.fin-row h3 {{ font-size:32px; color:#FFFFFF; width:300px; flex:0 0 300px; }}
.fin-row p {{ font-size:26px; color:#DDE3F5; margin:0; line-height:1.35; }}
#fin .eyebrow-l {{ margin-top:180px; }}
"""

os.makedirs(os.path.join(OUT, "project/slides"), exist_ok=True)
for sid, h in slides:
    open(os.path.join(OUT, f"project/slides/{sid}.html"), "w").write(h)
open(os.path.join(OUT, "project/deck.css"), "w").write(CSS)
ids = [s for s, _ in slides]
deck = {"v": 5, "createdOnFiles": {"v": 1, "at": "2026-12-09T11:29:03Z"}, "lists": "css", "format": {"v": 1, "shared": ["project/deck.css"]},
        "title": "Brand Equity Drean 2023–2026", "order": ids, "cover": "cover",
        "sections": {"g": {"description": "Salud de Marca Drean total", "start": "cover"}, "lav": {"description": "Lavado", "start": "lav-sep"},
                     "ref": {"description": "Refrigeración", "start": "ref-sep"}, "coc": {"description": "Cocción", "start": "coc-sep"},
                     "fin": {"description": "Conclusiones", "start": "fin"}},
        "faces": {"montserrat": {"family": "Montserrat", "href": "https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&display=swap"},
                  "inter": {"family": "Inter", "href": "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"}},
        "designSystems": []}
json.dump(deck, open(os.path.join(OUT, "project/deck.json"), "w"), ensure_ascii=False)
print(len(ids), ids)
