from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import sys

import os
FONT = os.environ.get("POPPINS_MEDIUM", "/usr/share/fonts/truetype/google-fonts/Poppins-Medium.ttf")
f = TTFont(FONT)
gs = f.getGlyphSet()
cmap = f.getBestCmap()

def glyph(ch, x):
    g = gs[cmap[ord(ch)]]
    pen = SVGPathPen(gs)
    g.draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))  # flip: baseline 0, up negative
    bp = BoundsPen(gs); g.draw(bp)
    return pen.getCommands(), g.width, bp.bounds

DARK = "#3a3b3f"
WHITE = "#ffffff"

def y_mark(x):
    # custom calligraphic y: thin left arm, thick right arm, looping tail, swoosh above
    t = lambda d: f'<g transform="translate({x},0)">{d}</g>'
    left = '<path d="M-10,-548 L78,-548 L300,20 L246,74 Z"/>'
    right = ('<path d="M412,-548 L540,-548 L318,70 '
             'C276,196 210,306 130,356 C64,398 -4,384 -6,330 '
             'C-8,280 44,234 104,204 C70,246 56,290 72,318 '
             'C96,354 156,320 190,256 C210,214 222,160 226,110 L246,60 Z"/>')
    swoosh = ('<path d="M70,-610 C200,-860 420,-960 560,-930 '
              'C590,-922 586,-890 548,-848 '
              'C560,-890 548,-906 520,-906 C390,-900 220,-800 70,-610 Z"/>')
    return t(left + right + swoosh), 522

def drop(cx, top):
    r = 50
    return (f'<path d="M{cx-r},{top+r} A{r},{r} 0 1 1 {cx+r},{top+r} '
            f'C{cx+r},{top+r+30} {cx+8},{top+r+48} {cx},{top+r+70} '
            f'C{cx-8},{top+r+48} {cx-r},{top+r+30} {cx-r},{top+r} Z" fill="{DARK}"/>')

def tick(cx, top, kind):
    if kind == "apos":   # straight '  : vertical wedge, wide top, narrow bottom
        return (f'<path d="M{cx-34},{top} L{cx+34},{top} L{cx+13},{top+200} L{cx-13},{top+190} Z" '
                f'fill="{WHITE}"/>')
    # backtick ` : wedge leaning top-left to bottom-right
    return (f'<path d="M{cx-70},{top+10} L{cx-22},{top-14} L{cx+62},{top+150} L{cx+40},{top+164} Z" '
            f'fill="{WHITE}"/>')

def build(caps, kind="drop"):
    parts = []
    x = 0
    d, w, b = glyph("m", x); parts.append(f'<path d="{d}" fill="{DARK}"/>'); m_right = x + b[2]
    gap = 115
    dx = m_right + gap / 2 - 10
    x = m_right + gap
    ym, yw = y_mark(x); parts.append(f'<g fill="{WHITE}">{ym}</g>')
    parts.append(drop(dx, -690) if kind == 'drop' else tick(dx, -720, kind))
    x += yw + 30
    for ch in ("OS" if caps else "os"):
        d, w, b = glyph(ch, x - (b0 := gs[cmap[ord(ch)]] and 0))
        parts.append(f'<path d="{d}" fill="{DARK}"/>')
        x += w
    total = x
    # content bounds approx: x 0..total, y -960..390
    minx, maxx, miny, maxy = 0, total, -960, 390
    cw, ch_ = maxx - minx, maxy - miny
    W, H = 1200, 1200
    s = 0.78 * W / cw
    tx = W / 2 - s * (minx + cw / 2)
    ty = H / 2 - s * (miny + ch_ / 2)
    shadow = ('<filter id="s" x="-10%" y="-10%" width="120%" height="130%">'
              '<feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#000" flood-opacity="0.35"/></filter>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
            f'<defs>{shadow}</defs>'
            f'<rect width="{W}" height="{H}" fill="#8e8f92"/>'
            f'<g transform="translate({tx:.1f},{ty:.1f}) scale({s:.4f})" filter="url(#s)">'
            + "".join(parts) + '</g></svg>')
