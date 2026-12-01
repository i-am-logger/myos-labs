import build as B

DARK, WHITE = B.DARK, B.WHITE
LEFT = '<path d="M-10,-548 L78,-548 L300,20 L246,74 Z"/>'
RIGHT = ('<path d="M412,-548 L540,-548 L318,70 '
         'C276,196 210,306 130,356 C64,398 -4,384 -6,330 '
         'C-8,280 44,234 104,204 C70,246 56,290 72,318 '
         'C96,354 156,320 190,256 C210,214 222,160 226,110 L246,60 Z"/>')
SWOOSH = ('<path d="M70,-610 C200,-860 420,-960 560,-930 '
          'C590,-922 586,-890 548,-848 '
          'C560,-890 548,-906 520,-906 C390,-900 220,-800 70,-610 Z"/>')
APOS = lambda cx, top, h=200: (f'<path d="M{cx-34},{top} L{cx+34},{top} L{cx+13},{top+h} '
                                f'L{cx-13},{top+h} Z" fill="{WHITE}"/>')


def letters(caps, gap=115):
    parts, x = [], 0
    d, w, b = B.glyph("m", x)
    parts.append(f'<path d="{d}" fill="{DARK}"/>')
    m_right = b[2]
    dx = m_right + gap / 2 - 10
    ys = m_right + gap
    x = ys + 522 + 30
    for ch in ("OS" if caps else "os"):
        d, w, b = B.glyph(ch, x)
        parts.append(f'<path d="{d}" fill="{DARK}"/>')
        x += w
    return parts, dx, ys, x


def wrap(parts, total, miny=-960, maxy=400, extra_right=0):
    W = H = 1200
    cw, ch = total + extra_right, maxy - miny
    s = 0.78 * W / cw
    tx = W / 2 - s * (cw / 2)
    ty = H / 2 - s * (miny + ch / 2)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
            '<defs><filter id="s" x="-10%" y="-10%" width="120%" height="130%">'
            '<feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#000" flood-opacity="0.35"/>'
            '</filter><clipPath id="below"><rect x="-200" y="40" width="1000" height="600"/></clipPath>'
            '</defs>'
            f'<rect width="{W}" height="{H}" fill="#8e8f92"/>'
            f'<g transform="translate({tx:.1f},{ty:.1f}) scale({s:.4f})" filter="url(#s)">'
            + "".join(parts) + '</g></svg>')


def power(caps):
    # swoosh replaced by a power-symbol ring around the apostrophe: ' + ring = ⏻
    parts, dx, ys, total = letters(caps)
    cx, cy, r = dx, -690, 100
    import math
    a0, a1 = math.radians(-60), math.radians(240)  # gap at top
    p = lambda a: (cx + r * math.sin(a + math.pi / 2 - math.pi / 2) * 0 + r * math.cos(a), cy - r * math.sin(a))
    # open arc: from 60deg right of top, clockwise round the bottom, to 60deg left of top
    x0, y0 = cx + r * math.sin(math.radians(40)), cy - r * math.cos(math.radians(40))
    x1, y1 = cx - r * math.sin(math.radians(40)), cy - r * math.cos(math.radians(40))
    ring = (f'<path d="M{x0:.1f},{y0:.1f} A{r},{r} 0 1 1 {x1:.1f},{y1:.1f}" fill="none" '
            f'stroke="{WHITE}" stroke-width="30" stroke-linecap="round"/>')
    parts.append(f'<g fill="{WHITE}" transform="translate({ys},0)">{LEFT}{RIGHT}</g>')
    parts.append(ring + APOS(dx, -830, 150))
    return wrap(parts, total, miny=-830)


def fork(caps):
    # y as fork(): process tree — node on each branch tip and at the tail
    parts, dx, ys, total = letters(caps)
    nodes = ''.join(f'<circle cx="{x}" cy="{y}" r="46"/>' for x, y in ((34, -630), (476, -630)))
    parts.append(f'<g fill="{WHITE}" transform="translate({ys},0)">{LEFT}{RIGHT}{nodes}</g>')
    parts.append(APOS(dx, -720))
    return wrap(parts, total, miny=-720)


def cursor(caps):
    # terminal prompt: blinking block cursor after "os"
    parts, dx, ys, total = letters(caps)
    parts.append(f'<g fill="{WHITE}" transform="translate({ys},0)">{LEFT}{RIGHT}{SWOOSH}</g>')
    parts.append(APOS(dx, -720))
    cx = total + 50
    parts.append(f'<rect x="{cx}" y="-70" width="300" height="70" fill="{WHITE}">'
                 '<animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" '
                 'dur="1.1s" repeatCount="indefinite"/></rect>')
    return wrap(parts, total, extra_right=360)


def streams(caps):
    # event streams: arms are packet trains merging into one solid stem
    parts, dx, ys, total = letters(caps)
    dash = 'stroke-dasharray="0 120" stroke-linecap="round" fill="none"'
    arms = (f'<path d="M34,-548 L262,30" stroke="{WHITE}" stroke-width="72" {dash}/>'
            f'<path d="M476,-548 L270,30" stroke="{WHITE}" stroke-width="100" {dash}/>')
    tail = f'<g clip-path="url(#below)">{RIGHT}{LEFT}</g>'
    parts.append(f'<g fill="{WHITE}" transform="translate({ys},0)">{arms}{tail}{SWOOSH}</g>')
    parts.append(APOS(dx, -720))
    return wrap(parts, total)
