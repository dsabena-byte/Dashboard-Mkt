"""Genera la versión artifact (Slides) del deck Brand Equity Drean con estética Drean.
Datos: datos-bt-nov.json (mismos que build.js). Uso: python3 artifact.py <carpeta de salida>
Escribe <out>/project/deck.json, deck.css y slides/*.html con gráficos SVG."""
import html
import json, re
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
    """2 decimales fijos (Salud de Marca y puntos): 33,56 · 1,00."""
    if v is None:
        return "—"
    from decimal import Decimal, ROUND_HALF_UP  # 17,075 → 17,08 (el float redondea para abajo)
    t = f"{Decimal(repr(round(v, 6))).quantize(Decimal('0.01'), ROUND_HALF_UP):,.2f}"
    return t.replace(",", "X").replace(".", ",").replace("X", ".")


def f0(v):
    return "—" if v is None else f"{round(v):,}".replace(",", ".")


def fx(v):
    if v is None:
        return "—"
    from decimal import Decimal, ROUND_HALF_UP
    t = f"{Decimal(repr(round(v, 6))).quantize(Decimal('0.1'), ROUND_HALF_UP):,.1f}"
    return t.replace(",", "X").replace(".", ",").replace("X", ".")  # 1 decimal fijo (indicadores en %): 2 → 2,0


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


def flecha(d, f=f1):
    """▲ / ▼ y el valor sin signo (el color lo pone la clase pos/neg)."""
    return ("▲ " if d > 0.005 else "▼ " if d < -0.005 else "= ") + f(abs(d))


def fl_html(d, txt, cls, color=None):
    """Flecha chica y valor en dos <p> alineados (el editor no deja tamaños distintos dentro de una línea)."""
    a = "▲" if d > 0.005 else "▼" if d < -0.005 else "="
    st = f' style="color:{color}"' if color else ""
    return f'<div class="fl"><p class="fla {cls}"{st}>{a}</p><p class="{cls}"{st}>{txt}</p></div>'


def tono(d, u=0.5):
    return VERDE if d >= u else ROJO if d <= -u else AMBAR


def est(d, u=0.5):
    return "Mejora" if d >= u else "Baja" if d <= -u else "Estable"


E = html.escape


# ---------- gráficos SVG ----------
def svg_bars(cats, series, w=1060, h=600, fmt=f1, legend=True, zero_line=False):
    multi = len(series) > 1
    pad_l, pad_b, pad_t = 64, (84 if multi else 56), 24  # con varias series, la referencia va debajo de cada barra
    vals = [v for s in series for v in s["values"] if v is not None]
    con_delta = any(s.get("delta") for s in series)
    if con_delta:
        pad_b += 34  # la referencia de las pastillas va debajo del gráfico
    vmax = max(vals + [0]) * 1.15 or 1
    vmin = min(vals + [0]) * 1.7  # espacio para la etiqueta de las barras negativas
    ih, iw = h - pad_t - pad_b, w - pad_l - 16
    y = lambda v: pad_t + ih * (vmax - v) / (vmax - vmin)
    out = [f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-label="{E(series[0].get("aria", "gráfico"))}">']
    if con_delta:  # referencia de las pastillas de desvío, al pie
        out.append(f'<rect x="{pad_l}" y="{h-28}" width="120" height="24" rx="12" fill="#DFF3E8"/><text x="{pad_l+60}" y="{h-11}" text-anchor="middle" font-size="15" font-weight="800" fill="{VERDE}">▲▼ vs 2025</text>'
                   f'<text x="{pad_l+134}" y="{h-11}" font-size="15" fill="#5B6385">dentro de la barra: desvío de 2026 y del último año contra 2025, en puntos</text>')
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
            fm = fmt[ci] if isinstance(fmt, list) else fmt
            out.append(f'<text x="{x+bw/2:.1f}" y="{ly:.1f}" text-anchor="middle" font-size="{fs}" font-weight="700" fill="{TINTA}">{E(fm(v))}</text>')
            if s.get("delta") and s["delta"][ci] is not None:  # desvío vs 2025 sobre la barra
                d = s["delta"][ci]
                up = d > 0.005
                fill, ink = ("#DFF3E8", VERDE) if up else ("#FBE3E5", ROJO) if d < -0.005 else ("#F3ECE1", AMBAR)
                py = (top + bot) / 2 - 11 if bot - top >= 34 else ly - fs - 26  # en el medio de la barra si entra
                out.append(f'<rect x="{x-3:.1f}" y="{py:.1f}" width="{bw+6:.1f}" height="22" rx="11" fill="{fill}"/>')
                out.append(f'<text x="{x+bw/2:.1f}" y="{py+16:.1f}" text-anchor="middle" font-size="{14 if bw >= 40 else 11}" font-weight="800" fill="{ink}">{"▲" if up else "▼" if d < -0.005 else "="}{E((f1 if fm is sg else fm)(abs(d)))}</text>')
            if multi:
                out.append(f'<text x="{x+bw/2:.1f}" y="{h-pad_b+22:.1f}" text-anchor="middle" font-size="12" fill="#8A91AE">{E(s.get("short", s["name"]))}</text>')
        cfs = 24 if gw >= 230 else 19
        cw = ' font-weight="800" fill="#0B1E6E"' if cat == "Salud de Marca" else ' fill="#4A5277"'
        out.append(f'<text x="{pad_l+ci*gw+gw/2:.1f}" y="{h-pad_b+56 if con_delta else h-16}" text-anchor="middle" font-size="{cfs}"{cw}>{E(cat)}</text>')
    if False:
        lx = pad_l
        for s in series:
            out.append(f'<rect x="{lx}" y="8" width="22" height="22" rx="5" fill="{s["color"]}"/><text x="{lx+30}" y="27" font-size="24" fill="#4A5277">{E(s["name"])}</text>')
            lx += 44 + len(s["name"]) * 13
    out.append("</svg>")
    return "".join(out)


PAL_M = ["#B08D5E", "#3E86C4", "#6E9B57", "#A8577D", "#C4704B", "#7A6FB5", "#5BA8A0"]


def color_marca(m, marcas_cat):
    """Drean siempre navy; las demás con un color fijo por marca dentro de la categoría."""
    if m == "Drean":
        return NAVY
    otras = sorted(x for x in marcas_cat if x != "Drean")
    return PAL_M[otras.index(m) % len(PAL_M)]


def svg_mini(titulo, series, fmt, w=520, h=290):
    """Evolución de un indicador por marca: 2024 → 2025 → 2026 y tramo punteado al último año."""
    pad_l, pad_r, pad_t, pad_b = 44, 22, 44, 30
    vals = [v for s in series for v in s["values"] if v is not None]
    lo, hi = min(vals), max(vals)
    span = max(hi - lo, 1)
    lo, hi = max(0, lo - span * 0.12), hi + span * 0.12
    ih, iw = h - pad_t - pad_b, w - pad_l - pad_r
    y = lambda v: pad_t + ih * (hi - v) / (hi - lo)
    x = lambda i: pad_l + 14 + i * (iw - 28) / 3
    out = [f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-label="{E(titulo)}">',
           f'<text x="0" y="22" font-size="19" font-weight="700" fill="{NAVY}">{E(titulo)}</text>']
    for i in range(4):
        v = lo + (hi - lo) * i / 3
        out.append(f'<line x1="{pad_l}" x2="{w-pad_r}" y1="{y(v):.1f}" y2="{y(v):.1f}" stroke="#E3E6EF"/>'
                   f'<text x="{pad_l-8}" y="{y(v)+6:.1f}" text-anchor="end" font-size="13" fill="#8A91AE">{round(v)}</text>')
    for i, l in enumerate(["2024", "2025", "2026", "Ú. año"]):
        out.append(f'<text x="{x(i):.1f}" y="{h-8}" text-anchor="middle" font-size="14" fill="#5B6385">{l}</text>')
    ends = []
    for s in sorted(series, key=lambda s: s["name"] == "Drean"):  # Drean arriba de todo
        dr = s["name"] == "Drean"
        vs, col, sw = s["values"], s["color"], 5 if dr else 2.5
        pts = [(x(i), y(v)) for i, v in enumerate(vs[:3]) if v is not None]
        if len(pts) > 1:
            out.append(f'<polyline points="{" ".join(f"{a:.1f},{b:.1f}" for a, b in pts)}" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linejoin="round" opacity="{1 if dr else 0.9}"/>')
        for a, b in pts:
            out.append(f'<circle cx="{a:.1f}" cy="{b:.1f}" r="{6 if dr else 4}" fill="{col}"/>')
        if vs[3] is not None and vs[2] is not None:
            out.append(f'<line x1="{x(2):.1f}" y1="{y(vs[2]):.1f}" x2="{x(3):.1f}" y2="{y(vs[3]):.1f}" stroke="{col}" stroke-width="{sw-0.5}" stroke-dasharray="7 6"/>'
                       f'<circle cx="{x(3):.1f}" cy="{y(vs[3]):.1f}" r="{6 if dr else 4.5}" fill="#FFFFFF" stroke="{col}" stroke-width="3"/>')
        if vs[2] is not None:
            ends.append([y(vs[2]), dr, col, vs[2]])
        if dr:  # Drean: todos sus valores arriba de cada punto (el de 2026 va con las etiquetas de abajo)
            for i in (0, 1, 3):
                if vs[i] is not None:
                    out.append(f'<text x="{x(i):.1f}" y="{y(vs[i])-13:.1f}" text-anchor="middle" font-size="15" font-weight="800" fill="{col}"'
                               f' stroke="#F3F5FA" stroke-width="4" paint-order="stroke">{E(fmt(vs[i]))}</text>')
    # cada valor junto a SU punto: Drean siempre; el resto solo si no se pisa con uno ya puesto (nunca se desplaza)
    ends.sort(key=lambda e: (not e[1], e[0]))
    puestos = []
    for e in ends:
        if e[1]:
            e = [e[0] - 18, *e[1:]]  # Drean: arriba del punto
        if e[1]:  # solo Drean lleva valores; el resto de las marcas, sin números
            puestos.append(e)
    for yy, dr, col, v in puestos:  # Drean centrado arriba de su punto; el resto a la izquierda del suyo (halo para leerse sobre las líneas)
        out.append(f'<text x="{x(2) - (0 if dr else 10):.1f}" y="{yy+5:.1f}" text-anchor="{"middle" if dr else "end"}" font-size="{15 if dr else 13}" font-weight="{800 if dr else 600}" fill="{col}"'
                   f' stroke="#F3F5FA" stroke-width="4" paint-order="stroke">{E(fmt(v))}</text>')
    out.append("</svg>")
    return "".join(out)


def leyenda_marcas(con, marcas_cat):
    return ('<div class="lgm">' + "".join(f'<p style="color:{color_marca(m, marcas_cat)}">● <b>{E(m)}</b></p>' for m in con)
            + '<p class="lgu">— — punteado: último año</p></div>')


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


def content(sid, eyebrow, title, sub, chart, cards, notes="", concl="", body_cls=""):
    return (f'<section id="{sid}" class="ct-slide">\n<p class="eyebrow">{E(eyebrow)}</p>\n<h2>{E(title)}</h2>\n'
            f'<p class="sub">{E(sub)}</p>\n<div class="body{" " + body_cls if body_cls else ""}"><div class="chart">{chart}</div>\n<div class="cards">{"".join(cards) if isinstance(cards, list) else cards}</div></div>\n'
            + (f'<div class="concl"><p class="cl">Conclusión</p><p class="ct2">{E(concl)}</p></div>\n' if concl else "")
            + f'<img class="logo-n" src="{LOGO_N}" alt="Drean">\n<p class="foot">Fuente: Kantar Brand Tracking nov-24, nov-25 y nov-26 · último año: compradores de los últimos 12 meses, nov-26</p>\n'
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
<p class="m2lead"><b>{MU["total"]} compradores</b> por categoría en cada ola, en dos grupos:</p>
<div class="gt m2g"><p class="gh gl">Compraron</p>{"".join(f'<p class="gh">{l}</p>' for _, l in [("lav", "Lavado"), ("ref", "Refri"), ("coc", "Cocción")])}
<p class="gc gl">U12 meses</p>{"".join(f'<p class="gc">{muu[c]}</p>' for c, _ in CATL)}
<p class="gc gl">U13 a U24 meses</p>{"".join(f'<p class="gc">{mod[c]}</p>' for c, _ in CATL)}
<p class="gc gl gs">Total</p>{"".join(f'<p class="gc gs">{MU["total"]}</p>' for c, _ in CATL)}</div>
<p class="m2ft">Las diferencias se consideran significativas con 95% de confianza.</p></div>
<div class="m2c"><p class="m2n">2</p><h3>Salud de Marca</h3>
<p class="m2lead">La Salud de Marca está compuesta por 4 indicadores:</p>
<ul class="m2ul">{"".join(f"<li><b>{a}:</b> {b[0].lower() + b[1:]}</li>" for a, b in IND4)}</ul></div>
<div class="m2c"><p class="m2n">3</p><h3>Cómo se calcula la SM</h3>
<p class="m2k">En cada categoría</p>
<div class="m2box"><p class="m2eq"><b>Salud de Marca = promedio de los 4 indicadores</b></p>
<p class="m2sm">(Top of Mind + Share of Mind + Intención + Poder) ÷ 4</p></div>
<p class="m2k">Drean total</p>
<div class="m2box"><p class="m2eq">Suma de las 3 categorías, cada una con su peso</p>
{"".join(f'<div class="m2w"><p class="m2wl">Salud de Marca {l}</p><p class="m2wp">× {round(pw[c]*100)}%</p></div>' for c, l in CATL)}
</div></div>
</div>
<div class="m2band"><p class="m2bl">Salud de Marca Drean</p><p class="m2be">=</p>{'<p class="m2be">+</p>'.join(f'<p class="m2bt">SM {l} <span style="color:{ORO2}">× {round(pw[c]*100)}%</span></p>' for c, l in CATL)}</div>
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
    cells.append(f'<p class="axy" style="grid-column:{c0} / {c0+4};grid-row:1">{yl}</p>')
    for j, h in enumerate(["Lavado", "Refri", "Cocción", "Salud de marca"]):
        cells.append(f'<p class="axh{" axsm" if j == 3 else ""}" style="grid-column:{c0+j};grid-row:2">{h}</p>')
cells.append('<p class="axh axk" style="grid-column:1;grid-row:2">KPI</p>')
filas = [(k, l) for k, l in [("tom", "Top of mind"), ("som", "Share of mind"), ("int", "Intención de compra"), ("poder", "Poder de marca")]] + [("salud", "Salud de marca")]
for r, (k, l) in enumerate(filas):
    row = 3 + r
    cells.append(f'<p class="axc axk{" axr" if k == "salud" else ""}" style="grid-column:1;grid-row:{row}">{l}</p>')
    for i, (yl, w) in enumerate(OLAS3):
        for j, (c, _) in enumerate(CATS):
            val = sm_raw(D[c]["Drean"][w]) if k == "salud" else D[c]["Drean"][w][k]
            cl = ""
            if i == len(OLAS3) - 1:  # solo 2026 lleva color, vs 2025 (regla: nunca otra comparación)
                pw = OLAS3[i - 1][1]
                pv = sm_raw(D[c]["Drean"][pw]) if k == "salud" else D[c]["Drean"][pw][k]
                cl = " up" if round(val, 2) > round(pv, 2) else " dn" if round(val, 2) < round(pv, 2) else ""
            txt = f1(val) + "%" if k == "salud" else pc(val)
            cells.append(f'<p class="axc{" axr" if k == "salud" else ""}{cl}" style="grid-column:{3+i*5+j};grid-row:{row}">{txt}</p>')
for i, (yl, w) in enumerate(OLAS3):
    cells.append(f'<div class="axt" style="grid-column:{3+i*5+3};grid-row:3 / 8"><p>{f1(GLOBAL[W.index(w)])}%</p></div>')
cells.append('<p class="axy ax26" style="grid-column:18;grid-row:1">2026</p><p class="axh axsm" style="grid-column:18;grid-row:2">Objetivo</p>'
             f'<div class="axt ax26t" style="grid-column:18;grid-row:3 / 8"><p>{f1(GOB)}%</p></div>')
cells.append('<p class="axc axk axw" style="grid-column:1;grid-row:8">Peso por categoría</p>')
for i, (_, w) in enumerate(OLAS3):
    for j, (c, _) in enumerate(CATS):
        cells.append(f'<p class="axc axw" style="grid-column:{3+i*5+j};grid-row:8">{pc(D["pesos"][w][c]*100)}</p>')
    cells.append(f'<p class="axc axw" style="grid-column:{3+i*5+3};grid-row:8">100%</p>')
pesos_html = "".join('<table class="btw"><tr>' + "".join(f'<td style="width:100px;text-align:center">{pc(D["pesos"][w][c]*100)}</td>' for c, _ in CATS)
                     + '<td style="width:112px;text-align:center">100%</td></tr></table>' for _, w in OLAS3)
VD, RJ = "#1f6b45", "#a12d2d"
def bnum(x, f=lambda z: f1(z)):
    return f'<b style="color:{VD if x > 0 else RJ if x < 0 else TINTA}">{flecha(x, f)}</b>'
tk = (f'<div class="tk3w tkt"><div class="tk3 tot"><p class="tk3-h">Salud de Marca Drean 2026</p>'
      f'<p class="tkbig">{f1(GLOBAL[3])}</p>'
      f'<div class="tkd"><p>vs 2025</p>{fl_html(GLOBAL[3]-GLOBAL[2], f1(abs(GLOBAL[3]-GLOBAL[2])), "tkv " + ("neg" if GLOBAL[3] < GLOBAL[2] else "pos"))}</div>'
      f'<div class="tkd"><p>vs objetivo {f1(GOB)}</p>{fl_html(GLOBAL[3]-GOB, f1(abs(GLOBAL[3]-GOB)), "tkv " + ("neg" if GLOBAL[3] < GOB else "pos"))}</div></div></div>')
for c, l in CATS:
    a, b = D[c]["Drean"][S25], D[c]["Drean"][S26]
    ds = sm_raw(b) - sm_raw(a)
    partes = " · ".join(f'{n} {bnum(b[k]-a[k], fx)}' for k, n in [("tom", "TOM"), ("som", "SOM"), ("int", "Intención"), ("poder", "Poder")])
    tk += (f'<div class="tk3w">{ICON[c]}<div class="tk3 {"up" if ds > 0 else "dn"}"><p class="tk3-h">{l}</p>'
           f'<div class="tkm">{fl_html(ds, f1(abs(ds)), "tkn", VD if ds > 0 else RJ)}<p class="tkl">Salud de Marca vs 2025</p></div><p class="tks">Por indicador: {partes}</p></div></div>')
slides.append(("resultado", f'''<section id="resultado" class="s bts">
<p class="eyebrow">Resultado general</p><h2 class="t">Evolución Salud de Marca</h2>
<div class="axg axbt bt2">{"".join(cells)}</div>
<div class="row tkrow" style="gap:22px;margin-top:16px;align-items:flex-end">{tk}</div>
<img class="logo-n" src="{LOGO_N}" alt="Drean">
<p class="foot">Fuente: Kantar Brand Tracking nov-24, nov-25 y nov-26 · objetivo 2026 de marca</p>
</section>
'''))



# ---------- serie 2024 · 2025 · 2026 · último año ----------
YRS = [W[1], W[2], W[3]]
L4 = ["2024", "2025", "2026", "Últ. año"]
L4S = {"Últ. año": "Ú. año"}
C4 = [GRIS2, GRIS, NAVY, ORO2]  # último año: color propio para distinguirlo, sin competir con 2026


def val(c, m, w, k):
    o = (U[c].get(m) if w == "uno" else (D[c].get(m) or {}).get(w)) or {}
    if k == "salud":
        return sm_raw(o) if o and all(o.get(x) is not None for x in ("tom", "som", "int", "poder")) else None
    return o.get(k)


def serie(c, m, k):
    return [val(c, m, w, k) for w in YRS + ["uno"]]


def fk(k, x):
    return "—" if x is None else (f1(x) if k == "salud" else fx(x))


def evo(tit, vals, k="salud", obj=None, col=None, big=False, compact=False, du=False):
    """Card: 2026 · desvío vs 2025 (· vs objetivo) · último año, cada dato con su rótulo arriba."""
    v24, v25, v26, vu = vals
    d25 = v26 - v25 if v26 is not None and v25 is not None else None
    col = col or (tono(d25, 0.005) if d25 is not None else GRIS)
    cls = lambda d: "neg" if d < -0.005 else "pos" if d > 0.005 else ""
    cols = [("2026", f'<p class="evn">{fk(k, v26)}</p>')]
    if d25 is not None:
        cols.append(("vs 2025", fl_html(d25, fk(k, abs(d25)), "evx " + cls(d25))))
    if obj is not None and v26 is not None:
        cols.append((f"vs objetivo {f0(obj)}", fl_html(v26 - obj, f1(abs(v26 - obj)), "evx " + cls(v26 - obj))))
    cols.append(("Últ. año", f'<p class="evu">{fk(k, vu)}</p>'))
    if du and vu is not None and v25 is not None:  # último año vs 2025 (nunca vs 2026)
        cols.append(("Últ. año<br>vs 2025", fl_html(vu - v25, fk(k, abs(vu - v25)), "evx " + cls(vu - v25))))
    celdas = "".join(f'<div class="evc"><p class="evl{' w2' if '<br>' in lb else ''}">{lb}</p>{v}</div>' for lb, v in cols)
    return (f'<div class="ev{" big" if big else ""}{" cp" if compact else ""}" style="border-left-color:{col}"><p class="evt">{E(tit)}</p>'
            f'<div class="evr3 evr{len(cols)}">{celdas}</div></div>')


def marcas_html(c, con, k, concl=""):
    """Cómo le fue a cada marca del gráfico: 2026 · vs 2025 · último año."""
    filas = ""
    for i, m in enumerate(con):
        v25, v26, vu = val(c, m, S25, k), val(c, m, S26, k), val(c, m, "uno", k)
        d = v26 - v25 if v25 is not None and v26 is not None else None
        cl = " gs" if m == "Drean" else ""
        sgk = lambda x: ("+" if x > 0 else "−") + fk(k, abs(x))
        dv = "—" if d is None else (sgk(d) if abs(d) > 0.005 else "= 0,0")
        du = vu - v25 if vu is not None and v25 is not None else None
        dvu = "—" if du is None else (sgk(du) if abs(du) > 0.005 else "= 0,0")
        col = lambda x: AMBAR if x is None or abs(x) <= 0.005 else tono(x, 0.005)
        filas += (f'<p class="gc gl{cl}">{i+1}º {E(m)}</p><p class="gc g26{cl}">{fk(k, v26)}</p>'
                  f'<p class="gc gd{cl}" style="color:{col(d)}">{dv}</p>'
                  f'<p class="gc gu{cl}">{fk(k, vu)}</p>'
                  f'<p class="gc gd{cl}" style="color:{col(du)}">{dvu}</p>')
    return (f'<div class="mkc"><p class="aph aph1">Cómo le fue a cada marca</p>'
            f'<div class="gt mkg"><p class="gh gl">Marca</p><p class="gh">2026</p><p class="gh">vs 2025</p><p class="gh">Últ. año</p><p class="gh">Últ. año vs 2025</p>{filas}</div>'
            + (f'<div class="mkcl"><p class="mkclt">Conclusión</p><ul class="mkul">' + "".join(f'<li>{E(x.strip().rstrip("."))}.</li>' for x in re.split(r'(?<=\.)\s+', concl.strip()) if x.strip()) + '</ul></div>' if concl else '') + '</div>')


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
    """Grilla: puntos que aporta cada categoría (Salud de Marca × peso) y cambio vs 2025."""
    def fila(nombre, vals, cls=""):
        d = vals[2] - vals[1]
        return (f'<p class="gc gl {cls}">{E(nombre)}</p>' + "".join(f'<p class="gc {cls}{" g26" if i == 2 else ""}">{f1(x)}</p>' for i, x in enumerate(vals))
                + f'<p class="gc {cls} gd" style="color:{tono(d, 0.005) if not cls else ("#FF9C9C" if d < 0 else "#8FE0B4")}">{flecha(d) if cls else sg(d)}</p>')
    rows = "".join(fila(l, apo[c][:3]) for c, l in CATS) + fila("Drean total", tot, "gtt")
    mx = min(CATS, key=lambda t: apo[t[0]][2] - apo[t[0]][1])
    mn = max(CATS, key=lambda t: apo[t[0]][2] - apo[t[0]][1])
    ej = "".join(f'<p class="gc gl">{E(l)}</p><p class="gc">{f1(sm_raw(D[c]["Drean"][W[3]]))}</p><p class="gc">× {round(D["pesos"][W[3]][c]*100)}%</p><p class="gc g26">{f1(apo[c][2])}</p>' for c, l in CATS)
    return (f'<div class="apb"><p class="aph aph1">Cómo se calculan los puntos · 2026</p>'
            f'<p class="apt1">Puntos = Salud de Marca de la categoría × su peso · la suma da la Salud de Marca Drean</p>'
            f'<div class="gt apcg"><p class="gh gl">Categoría</p><p class="gh">Salud de Marca</p><p class="gh">Peso</p><p class="gh">Puntos</p>'
            f'{ej}<p class="gc gl gtt">Salud de Marca Drean</p><p class="gc gtt"></p><p class="gc gtt">100%</p><p class="gc gtt">{f1(GLOBAL[3])}</p></div></div>'
            f'<div class="apb"><p class="aph">Evolución del aporte por categoría</p>'
            f'<div class="gt apg"><p class="gh gl">Categoría</p>' + "".join(f'<p class="gh">{h}</p>' for h in ["2024", "2025", "2026", "vs 2025"]) + rows + '</div></div>'
            )


slides.append(("general", content("general", "Drean total", "Aporte de cada categoría a la Salud de Marca",
    "Salud de Marca Drean · cada tramo = Salud de Marca de la categoría × su peso · puntos",
    svg_stack(list(lect), segs, tot, w=820),
    apt_html()).replace('class="ct-slide"', 'class="ct-slide wide"', 1)))

# Ventaja entre compradores del último año, Drean vs competencia
def gap(c):
    r = [(m, smu(c, m) - sm(D[c][m][S26])) for m in D[c] if smu(c, m) is not None and sm(D[c][m][S26]) is not None]
    return sorted(r, key=lambda t: -t[1])
gaps = {c: gap(c) for c, _ in CATS}
gd_dr = [dict(gaps[c])["Drean"] for c, _ in CATS]
gd_cp = [sum(x for m, x in gaps[c] if m != "Drean") / (len(gaps[c]) - 1) for c, _ in CATS]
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
    sd = serie(c, "Drean", "salud")
    dd = {l: serie(c, "Drean", k)[2] - serie(c, "Drean", k)[1] for k, l in DIMS}
    suben = [l for l, d in dd.items() if d > 0.005]
    bajan = [l for l, d in dd.items() if d < -0.005]
    yl = lambda xs: ", ".join(xs[:-1]) + " y " + xs[-1] if len(xs) > 1 else xs[0]
    if not bajan:
        mov = "suben los 4 indicadores"
    elif not suben:
        mov = "caen los 4 indicadores"
    else:
        mov = f"sube{'n' if len(suben) > 1 else ''} {yl(suben)} y cae{'n' if len(bajan) > 1 else ''} {yl(bajan)}"
    mx = max(dd, key=lambda l: abs(dd[l]))
    concl_k = (f"La Salud de Marca Drean {'sube' if sd[2] > sd[1] else 'baja'} {f1(abs(sd[2]-sd[1]))} puntos vs 2025: {mov}; "
               f"el mayor cambio es {mx} ({'+' if dd[mx] > 0 else '−'}{fx(abs(dd[mx]))} pts). "
               f"Entre los compradores del último año llega a {f1(sd[3])}: {'+' if sd[3] > sd[1] else '−'}{f1(abs(sd[3]-sd[1]))} pts vs 2025.")
    slides.append((f"{c}-kpis", content(f"{c}-kpis", label, "Salud de Marca Drean",
        "Drean · Salud de Marca y los 4 indicadores que la componen · %",
        svg_bars(["Salud de Marca"] + [l for _, l in DIMS], [{"name": n, "short": L4S.get(n, n), "values": [serie(c, "Drean", k)[i] for k in ["salud"] + [k for k, _ in DIMS]], "color": col,
                   **({"delta": [serie(c, "Drean", k)[i] - serie(c, "Drean", k)[1] for k in ["salud"] + [k for k, _ in DIMS]]} if i in (2, 3) else {})} for i, (n, col) in enumerate(zip(L4, C4))], fmt=[f1, fx, fx, fx, fx]),
        evo("Salud de Marca", serie(c, "Drean", "salud"), col=NAVY, big=True, du=True) + "".join(evo(l, serie(c, "Drean", k), k=k, compact=True, du=True) for k, l in DIMS), concl=concl_k)))

    def concl_merc(con, k, nombre):
        """Conclusión de las slides de mercado: puesto de Drean, líder, mayor suba y último año."""
        sg2 = lambda d: ("+" if d > 0 else "−") + (f1(abs(d)) if k == "salud" else fx(abs(d)))
        dr = serie(c, "Drean", k)
        c25 = sorted([m for m in con if val(c, m, S25, k) is not None], key=lambda m: -val(c, m, S25, k))
        p26, p25 = con.index("Drean") + 1, (c25.index("Drean") + 1 if "Drean" in c25 else None)
        t = f"Drean queda {p26}º de {len(con)}" + (f" ({p25}º en 2025)" if p25 and p25 != p26 else " (mismo puesto que en 2025)" if p25 else "")
        t += f" y {'sube' if dr[2] > dr[1] else 'baja'} {sg2(dr[2]-dr[1])[1:]} pts vs 2025. "
        if con[0] == "Drean":
            t += f"Lidera con {sg2(dr[2]-val(c, con[1], S26, k))[1:]} pts de ventaja sobre {con[1]}. "
        else:
            t += f"Lidera {con[0]} con {fk(k, val(c, con[0], S26, k))}, {sg2(val(c, con[0], S26, k)-dr[2])[1:]} pts por encima de Drean. "
        otros = [m for m in c25 if m != "Drean"]
        if otros:
            ms = max(otros, key=lambda m: val(c, m, S26, k) - val(c, m, S25, k))
            dm = val(c, ms, S26, k) - val(c, ms, S25, k)
            t += (f"La mayor suba del mercado es {ms} ({sg2(dm)} pts). " if dm > 0 else f"Todas las marcas caen vs 2025; la que menos, {ms} ({sg2(dm)} pts). ")
        if dr[3] is not None and k == "salud":  # solo vs 2025 (regla: general vs 2025 o último año vs 2025)
            t += f"Compradores del último año: Drean llega a {fk(k, dr[3])} ({sg2(dr[3]-dr[1])} vs 2025)."
            cand = [m for m in con if m != "Drean" and val(c, m, "uno", k) is not None and val(c, m, S25, k) is not None]
            if cand:
                sube_u = max(cand, key=lambda m: val(c, m, "uno", k) - val(c, m, S25, k))
                du = val(c, sube_u, "uno", k) - val(c, sube_u, S25, k)
                if du > 0.005:
                    t += f" En el último año, sin Drean, la mayor suba vs 2025 es {sube_u} ({sg2(du)})."
                elif du > -0.005:
                    t += f" En el último año ninguna otra marca sube vs 2025; {sube_u} se mantiene igual."
                else:
                    t += f" En el último año todas las demás marcas caen vs 2025; la que menos, {sube_u} ({sg2(du)})."
        elif dr[3] is not None:
            t += f"Entre los compradores del último año Drean llega a {fk(k, dr[3])}: {sg2(dr[3]-dr[1])} pts vs 2025."
        return t

    def series_merc(con, k):
        return [{"name": n, "short": L4S.get(n, n), "values": [serie(c, m, k)[i] for m in con], "color": col,
                 **({"colors": [NAVY if m == "Drean" else "#5B6385" for m in con]} if n == "2026" else {}),
                 **({"delta": [(serie(c, m, k)[i] - serie(c, m, k)[1]) if serie(c, m, k)[i] is not None and serie(c, m, k)[1] is not None else None for m in con]} if i in (2, 3) else {})}
                for i, (n, col) in enumerate(zip(L4, C4))]

    # 2 · Salud de Marca por marca
    con = sorted([m for m in marcas if val(c, m, S26, "salud") is not None], key=lambda m: -val(c, m, S26, "salud"))
    lider = con[0] if con[0] != "Drean" else con[1]
    sube = max([m for m in con if m not in ("Drean", lider) and val(c, m, S25, "salud") is not None], key=lambda m: val(c, m, S26, "salud") - val(c, m, S25, "salud"))
    rs = "mayor suba vs 2025" if val(c, sube, S26, "salud") > val(c, sube, S25, "salud") else "la que menos cae vs 2025"
    _best = max([m for m in con if m != "Drean" and val(c, m, S25, "salud") is not None], key=lambda m: val(c, m, S26, "salud") - val(c, m, S25, "salud"))
    if _best == lider:
        rs = rs.replace("mayor suba", "2ª mayor suba").replace("la que menos cae", "2ª que menos cae")
    pos = con.index("Drean") + 1
    slides.append((f"{c}-comp", content(f"{c}-comp", label, "Salud de Marca mercado",
        f"Evolución de los 4 indicadores de la Salud de Marca por marca · Drean {pos}º de {len(con)} en Salud de Marca · %",
        '<div class="mini4">' + "".join('<div class="mcb">' + svg_mini(l, [{"name": m, "values": serie(c, m, k), "color": color_marca(m, marcas)} for m in con], fx, w=520, h=300) + '</div>' for k, l in DIMS) + '</div>' + leyenda_marcas(con, marcas),
        marcas_html(c, con, "salud", concl_merc(con, "salud", "Salud de Marca")), body_cls="mk")))

    # 3 · Poder de marca por marca
    conp = sorted([m for m in marcas if val(c, m, S26, "poder") is not None], key=lambda m: -val(c, m, S26, "poder"))
    rp = conp.index("Drean") + 1
    lp = conp[0] if conp[0] != "Drean" else conp[1]
    sp = max([m for m in conp if m not in ("Drean", lp) and val(c, m, S25, "poder") is not None], key=lambda m: val(c, m, S26, "poder") - val(c, m, S25, "poder"))
    rsp = "mayor suba vs 2025" if val(c, sp, S26, "poder") > val(c, sp, S25, "poder") else "la que menos cae vs 2025"
    _bp = max([m for m in conp if m != "Drean" and val(c, m, S25, "poder") is not None], key=lambda m: val(c, m, S26, "poder") - val(c, m, S25, "poder"))
    if _bp == lp:
        rsp = rsp.replace("mayor suba", "2ª mayor suba").replace("la que menos cae", "2ª que menos cae")
    conh = sorted([m for m in marcas if val(c, m, S26, "sig") is not None], key=lambda m: -val(c, m, S26, "poder") if val(c, m, S26, "poder") else 0)
    ley = conp + [m for m in conh if m not in conp]
    caja = lambda tit, k, cs, w: '<div class="mcb">' + svg_mini(tit, [{"name": m, "values": serie(c, m, k), "color": color_marca(m, marcas)} for m in cs], fx, w=w, h=300) + '</div>'
    slides.append((f"{c}-poder", content(f"{c}-poder", label, "Poder de marca mercado",
        f"Poder de marca (%) y sus 3 componentes (índice, 100 = promedio de las marcas) por marca · Drean {rp}º de {len(conp)}",
        '<div class="mini2r">' + caja("Poder de marca", "poder", conp, 1100)
        + '<div class="mini3">' + "".join(caja(l, k, conh, 335) for k, l in HELICE) + '</div></div>' + leyenda_marcas(ley, marcas),
        marcas_html(c, conp, "poder", concl_merc(conp, "poder", "Poder de marca")), body_cls="mk")))

# Cierre: de lo general a lo particular (total → qué lo explica → cada categoría → tendencia). Solo 2026 vs 2025 y vs objetivo.
P25, P26 = D["pesos"][S25], D["pesos"][S26]
IND = [("tom", "Top of Mind"), ("som", "Share of Mind"), ("int", "Intención"), ("poder", "Poder")]


def rk(c, w, k="salud"):  # puesto de Drean y cantidad de marcas medidas
    ms = sorted([m for m in D[c] if val(c, m, w, k) is not None], key=lambda m: -val(c, m, w, k))
    return ms.index("Drean") + 1, len(ms), ms


def aporte(c):
    return P26[c] * sm_raw(D[c]["Drean"][S26]) - P25[c] * sm_raw(D[c]["Drean"][S25])


def cat_row(c, l):
    a, b = sm_raw(D[c]["Drean"][S25]), sm_raw(D[c]["Drean"][S26])
    o, n_ = D[c]["Drean"][S25], D[c]["Drean"][S26]
    p, n, ms = rk(c, S26)
    lider = ms[0] if ms[0] != "Drean" else ms[1]
    sube = [k for k, _ in IND if n_[k] > o[k]]
    k, lk = max(IND, key=lambda x: (n_[x[0]] - o[x[0]]) * (1 if b > a else -1))  # el que más empuja en la dirección del resultado
    mov = f"{lk} {fx(o[k])} → {fx(n_[k])}"
    if len(sube) in (0, 4):
        drv = f"{'Suben' if sube else 'Caen'} los 4 indicadores; el que más {'sube' if sube else 'cae'}: {mov}."
    else:
        drv = f"Lo mueve {'la Intención de compra' if k == 'int' else lk}: {fx(o[k])} → {fx(n_[k])}."
    pos = (f"1º de {n}, {f1(b - sm_raw(D[c][lider][S26]))} pts arriba de {lider} (2º)." if p == 1
           else f"{p}º de {n}; lidera {lider} con {f1(sm_raw(D[c][lider][S26]))}.")
    gap25 = sm_raw(o) - sm_raw(D[c][lider][S25]) if D[c][lider].get(S25) else None
    if p == 1 and gap25 is not None:
        extra = " y amplía su liderazgo" if b - sm_raw(D[c][lider][S26]) > gap25 else " y sigue liderando"
    elif aporte(c) < -0.005 and aporte(c) == min(aporte(x) for x, _ in CATS):
        extra = ": es la categoría que baja el total"
    elif P26[c] < 0.1:
        extra = f", pero pesa {P26[c]*100:.0f} % del total"
    else:
        extra = ""
    tit = f"{'Sube' if b > a else 'Cae'} a {f1(b)} ({sg(b - a)} vs 2025){extra}."
    return l, tit, f"{drv} {pos}", (VERDE if b > a else ROJO)


orden = sorted(CATS, key=lambda cl: -abs(aporte(cl[0])))
sube_c = [l for c, l in CATS if aporte(c) > 0.005]
baja_c = [l for c, l in CATS if aporte(c) < -0.005]
fin = [("Salud de Marca", f"Drean queda en {f1(GLOBAL[3])}: {sg(GLOBAL[3]-GLOBAL[2])} vs 2025 y {sg(GLOBAL[3]-GOB)} frente al objetivo de {f1(GOB)}.",
        f"Pesos en el total: Lavado {P26['lav']*100:.0f} %, Refrigeración {P26['ref']*100:.0f} %, Cocción {P26['coc']*100:.0f} %.", AMBAR),
       ("Qué lo explica", f"{' y '.join(baja_c)} {'resta' if len(baja_c) == 1 else 'restan'} más de lo que {' y '.join(sube_c)} {'suma' if len(sube_c) == 1 else 'suman'}.",
        "Aporte de cada categoría al cambio del total vs 2025: " + "; ".join(f"{l} {sg(aporte(c))} pts" for c, l in orden) + ".", TEAL)] \
    + [cat_row(c, l) for c, l in CATS] \
    + [("Tendencia", f"Entre los compradores del último año Drean llega a {f1(GU)} ({sg(GU - GLOBAL[2])} vs 2025).",
        "Último año vs 2025: " + "; ".join(f"{l} {sg(smu(c) - sm_raw(D[c]['Drean'][S25]))}" for c, l in CATS) + "."
        + "".join(f" {l} también cae entre los compradores recientes: la baja no es puntual." for c, l in CATS
                  if smu(c) < sm_raw(D[c]['Drean'][S25]) and aporte(c) < 0), GRIS)]
slides.append(("fin", '<section id="fin" class="dark">\n<img class="logo-w" src="' + LOGO_W + '" alt="Drean">\n<p class="eyebrow-l">Conclusiones</p>\n<h2 class="h2l">Qué dicen los datos</h2>\n<div class="fin">'
               + "".join(f'<div class="fin-row" style="border-left-color:{col}"><h3>{E(a)}</h3><div class="fin-t"><p class="fin-h">{E(h)}</p><p>{E(b)}</p></div></div>' for a, h, b, col in fin) + "</div>\n</section>\n"))

CSS = f"""
p, h1, h2, h3, ul {{ margin:0; }}

.mini4 {{ display:grid; grid-template-columns:1fr 1fr; gap:22px 24px; }}
.mcb {{ background:#FFFFFF; border-radius:16px; padding:14px 14px 8px; box-shadow:0 1px 3px rgba(11,30,110,0.08); }}
.mini3 {{ display:flex; gap:16px; }}
.lgm {{ display:flex; flex-wrap:wrap; gap:6px 22px; margin-top:14px; }}
.lgm p {{ font-size:18px; }}
.lgm p.lgu {{ color:#8A91AE; }}
.aph {{ font-size:18px; letter-spacing:2px; text-transform:uppercase; color:{ORO}; font-weight:700; margin:16px 0 6px; }}
.aph.aph1 {{ margin-top:0; }}
.wide .chart {{ width:880px; }}
.wide .cards {{ width:776px; }}
.apcg {{ grid-template-columns:1.6fr 1fr 1fr 1fr; border-radius:12px; overflow:hidden; margin-bottom:14px; }}
.gt.apcg p.gc, .gt.gt.apcg p.gc.gl, .gt.apg p.gc.gl {{ font-size:21px; padding-left:12px; }}
.apcg p.g26 {{ font-weight:800; }}
.apcg p.gc.gtt {{ background:{NOCHE}; color:#fff; border-bottom:none; font-weight:700; }}
.apt1 {{ font-size:16px; color:#5B6385; white-space:nowrap; margin:0 0 8px; }}
.apc {{ background:#F3F5FA; border-radius:14px; padding:14px 20px; margin-bottom:6px; }}
.apc p.apt1 {{ font-size:19px; color:#3D4466; line-height:1.35; margin:2px 0 8px; }}
.apx {{ display:flex; align-items:baseline; padding:5px 0; border-top:1px solid #DDE1EC; }}
.apx p.apxl {{ width:290px; font-size:20px; font-weight:600; color:{NAVY}; }}
.apx p.apxf {{ flex:1; font-size:20px; color:#5B6385; }}
.apx p.apxr {{ font-size:22px; font-weight:800; color:{NAVY}; }}
.apx.aps {{ border-top:2px solid {NAVY}; }}
.mkc {{ flex:1; display:grid; grid-template-rows:1fr 1fr; gap:22px; margin-bottom:46px; }}
.mkcl {{ display:flex; flex-direction:column; justify-content:center; padding:18px 22px; background:#F3F5FA; border-left:6px solid {ORO}; border-radius:10px; }}
.mkcl p.mkclt {{ font-size:14px; letter-spacing:2px; text-transform:uppercase; color:{ORO}; font-weight:700; margin-bottom:6px; }}
.mkul {{ margin:0; padding-left:22px; }}
.mkul li {{ font-size:16px; color:{NAVY}; line-height:1.3; margin-bottom:11px; }}
.mkul li:last-child {{ margin-bottom:0; }}
.mkcl p.mkclx {{ font-size:18px; color:{NAVY}; line-height:1.4; }}
.mkg {{ flex:1; grid-template-columns:1.6fr 1fr 1fr 1fr 1fr; grid-template-rows:auto; grid-auto-rows:1fr; flex:1; border-radius:10px; overflow:hidden; background:#F3F5FA; }}
.body.mk .chart {{ width:1130px; background:none; padding:0; }}
.body.mk .cards {{ width:550px; }}
.body.mk .mcb {{ background:#F3F5FA; box-shadow:none; border-radius:14px; padding:12px 14px 6px; }}
.body.mk .lgm {{ margin-top:22px; gap:6px 34px; height:24px; }}
.body.mk .chart {{ justify-content:flex-start; }}
.body.mk .mini4 {{ flex:1; grid-auto-rows:1fr; }}
.body.mk .mini1, .body.mk .mini3 {{ flex:1; }}
.body.mk .mini2r {{ flex:1; display:grid; grid-template-rows:1fr 1fr; gap:22px; }}
.body.mk .mini2r .mini3 {{ display:flex; gap:16px; }}
.body.mk .mini3 .mcb {{ flex:1; }}
.body.mk .mkc .aph1 {{ display:none; }}
.body.mk .lgm p {{ font-size:16px; }}
.mkg p.gh {{ display:flex; align-items:center; justify-content:center; }}
.mkg p.gh.gl {{ justify-content:flex-start; }}
.mkg p.gh {{ font-size:13px !important; line-height:1.15; }}
.mkg p.gc {{ font-size:15px !important; display:flex; align-items:center; justify-content:center; padding:4px !important; border-bottom:1px solid #FFFFFF !important; }}
.mkg p.gc.gl {{ justify-content:flex-start; padding-left:8px; font-size:14px !important; white-space:nowrap; }}
.mkg p.g26, .mkg p.gd {{ font-weight:800; }}
.mkg p.gu {{ color:#8A91AE; }}
.apg {{ grid-template-columns:1.6fr 1fr 1fr 1fr 1fr; border-radius:12px; overflow:hidden; }}
.apg p.gc {{ font-size:21px; padding:7px 4px; }}
.apg p.g26 {{ font-weight:800; }}
.apg p.gd {{ font-weight:800; }}
.apg p.gc.gtt {{ background:{NOCHE}; color:#fff; border-bottom:none; font-weight:700; }}
.apo {{ display:flex; flex-wrap:wrap; align-items:flex-end; gap:0 32px; background:#F3ECE1; border-left:8px solid {ORO}; border-radius:12px; padding:8px 20px; margin-top:10px; }}
.apo p.apl {{ font-size:15px; letter-spacing:1px; text-transform:uppercase; font-weight:700; color:#8A6A3C; white-space:nowrap; }}
.apo p.apv {{ font-family:Fraunces, Georgia, serif; font-size:40px; color:{NAVY}; line-height:1.1; }}
.apo p.apv.apd {{ color:{ROJO}; }}
.apo p.apn {{ margin-left:auto; font-size:18px; color:#5B6385; white-space:nowrap; padding-bottom:8px; }}
.ev {{ background:#F3F5FA; border-radius:16px; border-left:8px solid {TEAL}; padding:14px 22px; }}
.ev p.evt {{ font-size:18px; font-weight:700; text-transform:uppercase; letter-spacing:1.5px; color:#5B6385; margin:0; }}
.fl {{ display:flex; align-items:center; justify-content:center; gap:6px; }}
.fl p.fla {{ font-size:15px !important; line-height:1; }}
.bts .fl {{ justify-content:flex-start; }}
.cards .ev {{ flex:1; display:flex; flex-direction:column; justify-content:center; }}
.cards .ev.big {{ flex:1.3; }}
.cards .ev.cp {{ flex-direction:row; align-items:center; }}
.concl {{ display:flex; align-items:baseline; gap:18px; margin-top:20px; padding:14px 22px; background:#F3F5FA; border-left:8px solid {ORO}; border-radius:12px; }}
.concl p.cl {{ font-size:16px; letter-spacing:2px; text-transform:uppercase; color:{ORO}; font-weight:700; white-space:nowrap; }}
.concl p.ct2 {{ font-size:21px; color:{NAVY}; line-height:1.35; }}
.ev .evr3 {{ display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:8px; margin-top:8px; }}
.ev .evr4 {{ grid-template-columns:repeat(4, minmax(0,1fr)); }}
.ev .evc {{ background:#FFFFFF; border-radius:10px; padding:6px 8px; text-align:center; display:flex; flex-direction:column; justify-content:space-between; }}
.ev p.evl.w2 {{ white-space:normal; line-height:1.05; }}
.ev p.evl {{ font-size:13px; color:#8A91AE; font-weight:600; white-space:nowrap; }}
.ev p.evn, .ev p.evx, .ev p.evu {{ font-family:Inter, Arial, sans-serif; font-size:30px; font-weight:700; line-height:1.2; color:{NAVY}; }}
.ev p.evx {{ color:{AMBAR}; }}
.ev p.evx.pos {{ color:{VERDE}; }}
.ev p.evx.neg {{ color:{ROJO}; }}
.ev p.evu {{ color:#8A91AE; font-weight:600; }}
.ev p.evnote {{ font-size:17px; color:#5B6385; margin-top:8px; }}
.ev.big {{ background:{NOCHE}; }}
.ev.big p.evt {{ color:{ORO2}; }}
.ev.big .evc {{ background:#1C2E4A; }}
.ev.big p.evl {{ color:#9AA6C4; }}
.ev.big p.evn {{ color:#FFFFFF; }}
.ev.big p.evu {{ color:#C9D2EC; }}
.ev.big p.evx.neg {{ color:#FFB3B3; }}
.ev.big p.evx.pos {{ color:#9FE3BD; }}
.ev.cp {{ padding:8px 14px 8px 18px; display:flex; align-items:center; gap:12px; }}
.ev.cp p.evt {{ width:130px; font-size:15px; line-height:1.25; }}
.ev.cp .evr3 {{ flex:1; margin-top:0; }}
.ev.cp .evc {{ padding:4px 6px; }}
.ev.cp p.evl {{ font-size:13px; }}
.ev.cp p.evn, .ev.cp p.evx, .ev.cp p.evu {{ font-size:24px; }}
.m2band {{ margin-top:24px; background:{NOCHE}; border-radius:22px; padding:24px 36px; display:flex; align-items:baseline; gap:18px; }}
.m2band p {{ color:#fff; font-size:27px; font-weight:600; white-space:nowrap; }}
.m2band p.m2bl {{ font-family:Fraunces, Georgia, serif; font-size:32px; font-weight:400; }}
.m2band p.m2be {{ color:#9AA6C4; }}
.gt {{ display:grid; }}
.gt p.gh {{ background:{NAVY}; color:#fff; font-size:17px; font-weight:700; text-align:center; padding:8px 4px; }}
.gt p.gc {{ font-size:22px; color:{NAVY}; text-align:center; padding:10px 4px; border-bottom:1px solid #DDE1EC; font-variant-numeric:tabular-nums; }}
.gt p.gl {{ text-align:left; padding-left:12px; font-weight:600; font-size:18px; }}
.gt p.gs {{ background:#E9EEF8; font-weight:700; }}
.m2g {{ grid-template-columns:1.7fr 1fr 1fr 1fr; border-radius:12px; overflow:hidden; background:#fff; }}
.m2 {{ display:grid; grid-template-columns:1fr 1fr 1fr; gap:28px; margin-top:36px; }}
.m2c {{ background:#F3F5FA; border-radius:22px; padding:28px 32px; position:relative; }}
.m2n {{ position:absolute; top:26px; right:30px; margin:0; font-family:Fraunces, Georgia, serif; font-size:44px; color:{ORO2}; line-height:1; }}
.m2c h3 {{ font-size:28px; color:{NAVY}; font-weight:700; margin:0 0 16px; padding-bottom:14px; border-bottom:2px solid {ORO}; }}
.m2lead {{ font-size:20px; color:#3D4466; margin:0 0 14px; line-height:1.4; }}
.m2lead b {{ color:{NAVY}; }}
.m2ft {{ font-size:17px; color:#5B6385; margin:18px 0 0; }}
.m2ul {{ margin:0; padding-left:28px; font-size:20px; color:#3D4466; line-height:1.4; }}
.m2ul li {{ color:#3D4466; margin-bottom:16px; }}
.m2k {{ font-size:15px; letter-spacing:2px; text-transform:uppercase; color:{ORO}; font-weight:700; margin:0 0 8px; }}
.m2k + .m2box {{ margin-bottom:20px; }}
.m2box {{ background:#FFFFFF; border-radius:14px; padding:14px 18px; }}
.m2eq {{ font-size:19px; color:#3D4466; margin:0 0 6px; line-height:1.35; }}
.m2eq b {{ color:{NAVY}; }}
.m2sm {{ font-size:16px; color:#5B6385; margin:0; }}
.m2w {{ display:flex; align-items:center; padding:8px 0; border-top:1px solid #E3E6EF; }}
.m2w p.m2wl {{ flex:1; font-size:19px; color:{NAVY}; font-weight:600; }}
.m2w p.m2wp {{ background:{NAVY}; color:#fff; border-radius:999px; padding:3px 14px; font-size:19px; font-weight:700; }}

.hxg {{ grid-template-columns:150px repeat(12, 1fr); width:1020px; border-radius:12px; overflow:hidden; background:#fff; }}
.hxg p.gc {{ font-size:21px; padding:14px 2px; }}
.hxg p.gl {{ font-size:21px; }}
.hxg p.hg {{ font-size:17px; border-left:2px solid #fff; }}
.hxg p.hy {{ background:#E9EEF8; color:{NAVY}; font-size:15px; padding:5px 2px; }}
.hxg p.g26 {{ font-weight:800; }}
.hxg p.gu {{ color:#8A91AE; }}
.hxg p.dr {{ font-weight:800; }}
.hxn {{ display:flex; align-items:center; gap:10px; margin-top:12px; }}
.hxn p {{ font-size:17px; color:#5B6385; margin-right:14px; }}
.hxn p.hxs {{ padding:2px 10px; border-radius:6px; color:{NAVY}; margin-right:0; }}

section {{ padding:96px 112px; font-family:'Inter', Arial, sans-serif; color:{TINTA}; }}
/* ocupar todo el alto: nada apretado arriba y vacío abajo */
section.ct-slide, section#metodo {{ display:flex; flex-direction:column; }}
.ct-slide .body {{ flex:1; min-height:0; align-items:stretch; }}
.ct-slide .chart {{ display:flex; flex-direction:column; justify-content:center; }}
.ct-slide .concl {{ margin-top:24px; }}
#metodo .m2 {{ flex:1; margin-top:40px; }}
#metodo .m2c {{ padding:34px 36px; }}
#metodo .m2c h3 {{ font-size:32px; margin-bottom:24px; }}
#metodo .m2lead, #metodo .m2ul {{ font-size:23px; }}
#metodo .m2ul li {{ margin-bottom:22px; }}
#metodo .m2g p.gc {{ font-size:24px; padding:16px 4px; }}
#metodo .m2g p.gc.gl {{ white-space:nowrap; font-size:20px; padding-left:12px; }}
#metodo .m2g p.gh {{ font-size:19px; padding:12px 4px; }}
#metodo .m2ft {{ font-size:19px; margin-top:24px; }}
#metodo .m2k {{ font-size:17px; margin:8px 0 12px; }}
#metodo .m2box {{ padding:18px 22px; }}
#metodo .m2eq {{ font-size:22px; }}
#metodo .m2sm {{ font-size:18px; }}
#metodo .m2w {{ padding:13px 0; }}
#metodo .m2w p.m2wl, #metodo .m2w p.m2wp {{ font-size:21px; }}
.wide .cards {{ justify-content:space-between; gap:0; }}
.wide .cards .aph {{ margin-top:0; }}
.wide .cards .apcg {{ margin-bottom:0; }}
.wide .apg p.gc, .wide .apcg p.gc {{ padding-top:17px !important; padding-bottom:17px !important; }}
.wide .apb .aph {{ margin-bottom:8px; }}
.wide .apb .aph.aph1 {{ margin-top:-8px; }}
.wide .aph {{ margin-top:22px; }}
.ct-slide .chart > .hxg {{ flex:1; width:100%; grid-template-rows:auto auto; grid-auto-rows:1fr; }}
.ct-slide .chart > .hxg p.gc {{ display:flex; align-items:center; justify-content:center; }}
.ct-slide .chart > .hxg p.gc.gl {{ justify-content:flex-start; }}
#metodo .m2band {{ margin-top:32px; }}
.bts .tkrow {{ margin-top:auto !important; }}
.bts .axc {{ padding:15px 4px !important; }}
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
.cards {{ display:flex; flex-direction:column; gap:12px; width:532px; }}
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
.fin {{ display:flex; flex-direction:column; gap:10px; margin-top:22px; }}
.fin-row {{ background:#14263f; border-radius:20px; border-left:10px solid {TEAL}; padding:18px 32px; display:flex; gap:32px; align-items:center; }}
.fin-row h3 {{ font-size:26px; color:#f4f1ec; width:250px; flex:0 0 250px; }}
.fin-row p {{ font-size:19px; color:#B9C3E0; margin:0; line-height:1.35; }}
.fin-row p.fin-h {{ font-size:24px; color:#FFFFFF; font-weight:600; margin-bottom:4px; }}
#fin .eyebrow-l {{ margin-top:110px; margin-bottom:12px; }}
#fin .h2l {{ font-size:64px; }}
#fin .fin-row {{ padding:12px 28px; }}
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
section.bts {{ background:#FFFFFF; color:#0B1E6E; padding:96px 112px; display:flex; flex-direction:column; gap:24px; }}
.bts .eyebrow {{ margin:0; }}
.eyi {{ display:flex; align-items:center; gap:14px; margin:-10px 0 2px; }}
.eyi .eyebrow {{ margin:0; }}
.sepi {{ position:absolute; right:160px; top:420px; }}
.bts .axc.axw {{ background:#E9EEF8; font-weight:600; border-bottom:none; }}
.bts .kick {{ font-size:24px; letter-spacing:4px; font-weight:600; color:#B08D5E; margin:0; }}
.bts .t {{ font-family:Fraunces, Georgia, serif; font-size:60px; font-weight:400; line-height:1.08; color:#0B1E6E; margin:-12px 0 0; }}
.bts .t i {{ color:#2348B8; }}
.bts p {{ margin:0; }}
.bts .axg {{ display:grid; width:1664px; }}
.bts .axbt {{ grid-template-columns:240px 16px 100px 100px 100px 112px 16px 100px 100px 100px 112px 16px 100px 100px 100px 112px 16px 124px; }}
.bts .axy {{ background:#0B1E6E; border-radius:12px 12px 0 0; padding:8px; font-size:26px; font-weight:700; color:#fff; text-align:center; }}
.bts .ax26 {{ background:#8A6A3C; }}
.bts .axh {{ background:#E9EEF8; padding:10px 4px; color:#0B1E6E; font-size:16px; font-weight:700; text-align:center; }}
.bts .axh.axsm {{ background:#D3DDF5; }}
.bts .axh.axk {{ background:none; color:#4A5568; text-align:left; padding-left:10px; }}
.bts .axc {{ padding:11px 4px; border-bottom:1px solid #E1E5EE; font-size:19px; color:#0B1E6E; text-align:center; font-variant-numeric:tabular-nums; }}
.bts .axc.axk {{ text-align:left; font-weight:600; padding-left:10px; white-space:nowrap; font-size:20px; }}
.bts .axc.axr {{ background:#F3F5FA; font-weight:700; }}
.bts .axc.up {{ color:#1f6b45; }}
.bts .axc.dn {{ color:#a12d2d; }}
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
.bts .tkd {{ display:flex; justify-content:space-between; align-items:baseline; border-top:1px solid #2B3B58; padding-top:6px; }}
.bts .tkd p {{ font-size:22px; color:#C9D2EC; }}
.bts .tkd p.tkv {{ font-size:26px; font-weight:800; color:#fff; }}
.bts .tkd p.tkv.neg {{ color:#F2A7A7; }}
.bts .tkd p.tkv.pos {{ color:#8FD6AE; }}
.bts .tkm {{ display:flex; align-items:baseline; gap:10px; }}
.bts .tkm p.tkn {{ font-size:34px; font-weight:700; }}
.bts .tkm p.tkl {{ font-size:20px; color:#5B6385; }}
.bts .tk3 p.tks {{ font-size:18px; color:#4A5568; margin:0; }}
.bts .tk3w {{ flex:1; display:flex; flex-direction:column; gap:6px; }}
.bts .tk3 {{ background:#F3F5FA; border-radius:14px; padding:12px 18px; border-top:5px solid #C9A97E; display:flex; flex-direction:column; gap:6px; }}
.bts .tk3.up {{ border-top-color:#1f6b45; }}
.bts .tk3.dn {{ border-top-color:#a12d2d; }}
.bts .tk3 .tk3-h {{ font-size:24px; font-weight:700; color:#0B1E6E; }}
.bts .tk3 p {{ font-size:24px; line-height:1.35; color:#4A5568; }}
.bts .tk3.tot p.tk3-h {{ color:{ORO2}; font-size:19px; }}
.bts .tk3.tot p.tkbig {{ color:#FFFFFF; font-size:56px; line-height:1; }}
.bts .tk3.tot .tkd p {{ font-size:22px; color:#DCE3F5; }}
.bts .tk3.tot .tkd p.tkv {{ font-size:28px; font-weight:800; color:#FFFFFF; }}
.bts .tk3.tot .tkd p.tkv.neg {{ color:#FFB3B3; }}
.bts .tk3.tot .tkd p.tkv.pos {{ color:#9FE3BD; }}
.bts .tk3 .tkm p.tkn {{ font-size:34px; font-weight:700; }}
.bts .tk3 .tkm p.tkl {{ font-size:20px; color:#5B6385; }}
.bts .tk3 p.tks {{ font-size:18px; color:#4A5568; }}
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
# ícono de la categoría: junto al rótulo en cada slide de la categoría y grande en su separador
def _icono(sid, html):
    c = sid.split("-")[0]
    if c not in ICON:
        return html
    if sid.endswith("-sep"):
        big = ICON[c].replace('stroke="#0B1E6E"', 'stroke="#D8C3A5"').replace('width="44" height="44"', 'width="140" height="140"').replace('stroke-width="1.6"', 'stroke-width="1.2"')
        return html.replace('<p class="eyebrow-l">', f'<div class="sepi">{big}</div>\n<p class="eyebrow-l">', 1)
    i = html.index('<p class="eyebrow">')
    j = html.index("</p>", i) + 4
    return html[:i] + f'<div class="eyi">{ICON[c]}{html[i:j]}</div>' + html[j:]
def _flechas(html, oscuro=None):
    # +x / −x en texto visible → ▲/▼ con color (en SVG ya van con flecha)
    if oscuro is None:
        oscuro = 'class="dark"' in html
    vd, rj = ("#8FE0B4", "#FF9C9C") if oscuro else (VERDE, ROJO)
    def txt(m):
        t = m.group(0)
        t = re.sub(r'(?<![\w,])\+(\d[\d.,]*)', lambda n: f'<span style="color:{vd}">▲ {n.group(1)}</span>', t)
        return re.sub(r'(?<![\w,])[−-](\d[\d.,]*)', lambda n: f'<span style="color:{rj}">▼ {n.group(1)}</span>', t)
    body, sep, rest = html.partition("<svg")
    out = re.sub(r'>[^<>]+<', txt, body)
    if sep:
        svg, sep2, tail = rest.partition("</svg>")
        svg = re.sub(r'fill="[^"]*">\+(\d[\d.,]*)<', lambda n: f'fill="{VERDE}">▲ {n.group(1)}<', svg)
        svg = re.sub(r'fill="[^"]*">[−-](\d[\d.,]*)<', lambda n: f'fill="{ROJO}">▼ {n.group(1)}<', svg)
        out += sep + svg + sep2 + (_flechas(tail, oscuro) if sep2 else "")
    return out
slides = [(sid, _flechas(_icono(sid, h))) for sid, h in slides]
slides = [(sid, re.sub(r'<p class="foot">.*?</p>\n?', '', h)) for sid, h in slides]  # sin fuentes al pie (pedido del user)
for sid, h in slides:
    open(os.path.join(OUT, f"project/slides/{sid}.html"), "w").write(h)
open(os.path.join(OUT, "project/deck.css"), "w").write(CSS)
ids = [s for s, _ in slides]
ids.remove("metodo"); ids.insert(1, "metodo")  # cómo se mide, enseguida de la portada
ids.remove("resultado"); ids.insert(2, "resultado")
deck = {"v": 5, "createdOnFiles": {"v": 1, "at": "2026-12-09T11:29:03Z"}, "lists": "css", "format": {"v": 1, "shared": ["project/deck.css"]},
        "title": "Resultado Brand Tracking 2026", "order": ids, "cover": "cover",
        "sections": {"g": {"description": "Resultado Brand Tracking 2026", "start": "cover"}, "m": {"description": "Metodología", "start": "metodo"},
                     "t": {"description": "Drean total", "start": "general"}, "lav": {"description": "Lavado", "start": "lav-sep"},
                     "ref": {"description": "Refrigeración", "start": "ref-sep"}, "coc": {"description": "Cocción", "start": "coc-sep"},
                     "fin": {"description": "Conclusiones", "start": "fin"}},
        "faces": {"fraunces": {"family": "Fraunces", "href": "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700&display=swap"}, "inter": {"family": "Inter", "href": "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"}},
        "designSystems": []}
json.dump(deck, open(os.path.join(OUT, "project/deck.json"), "w"), ensure_ascii=False)
print(len(ids), ids)
