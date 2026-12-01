"""m'yos wordmark with baud's block cursor.

Cursor = baud's: solid block, cell proportions 120:264, top on the word's
ascender (740), foot on the baseline, in the next cell after the last glyph.
Blink = baud's default: 250 ms on / 250 ms off, hard switch, stopped under
prefers-reduced-motion (the still frame shows the block).
"""
import build as B
from variants import LEFT, RIGHT, SWOOSH

AMBER = "#F4A32C"
ASC = 740
CUR_H = ASC
CUR_W = round(CUR_H * 120 / 264, 2)

THEMES = {
    # name: (ground or None, m/os, y + ', cursor)
    "dark":        ("#15171B", "#5E636E", "#F3F4F6", AMBER),
    "light":       ("#F3F4F6", "#A9AEB7", "#0891B2", AMBER),
    "dark-amber":  ("#15171B", "#F3F4F6", AMBER, AMBER),
    "light-amber": ("#F3F4F6", "#1E2128", AMBER, AMBER),
    "mono-black":  (None, "#1E2128", "#1E2128", "#1E2128"),
    "mono-white":  (None, "#F3F4F6", "#F3F4F6", "#F3F4F6"),
}

BLINK_CSS = ("<style>.cur{animation:blink 500ms step-end infinite}"
             "@keyframes blink{50%{opacity:0}}"
             "@media (prefers-reduced-motion:reduce){.cur{animation:none}}</style>")


def apos(cx, top, fill):
    return (f'<path d="M{cx-34},{top} L{cx+34},{top} L{cx+13},{top+200} '
            f'L{cx-13},{top+200} Z" fill="{fill}"/>')


NEON = {"dark": "#22D3EE", "light": "#0891B2"}   # cyan; deeper on light for contrast
GLOW = ('<filter id="glow" x="-20%" y="-40%" width="140%" height="180%">'
        '<feGaussianBlur stdDeviation="14" result="b"/>'
        '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>')


def word_path(text, x0, scale, fill, track=0):
    out, x = [], x0
    for ch in text:
        d, w, _ = B.glyph(ch, 0)
        out.append(f'<path transform="translate({x:.1f},0) scale({scale})" d="{d}"/>')
        x += (w + track) * scale
    return f'<g fill="{fill}">' + "".join(out) + "</g>", x - track * scale


def svg(theme, caps=False, blink=True, size=(1200, 600), labs=None, accent=None, hot=False):
    ground, word, mark, cur = THEMES[theme]
    parts, x, gap = [], 0, 115
    d, w, b = B.glyph("m", x)
    parts.append(f'<path d="{d}" fill="{word}"/>')
    m_right = b[2]
    dx = m_right + gap / 2 - 10
    ys = m_right + gap
    parts.append(f'<g fill="{mark}" transform="translate({ys},0)">{LEFT}{RIGHT}{SWOOSH}</g>')
    parts.append(apos(dx, -720, mark))
    x = ys + 522 + 30
    for ch in ("OS" if caps else "os"):
        d, w, _ = B.glyph(ch, x)
        parts.append(f'<path d="{d}" fill="{word}"/>')
        x += w
    dark = ground is None and word.startswith("#F") or (ground or "").startswith("#15")
    neon = NEON["dark" if dark else "light"]
    if accent:
        neon = accent[1] if dark else accent[0]
        if theme == "light":
            parts = [p.replace('fill="#5B3DF5"', f'fill="{neon}"') for p in parts]
    glow = ' filter="url(#glow)"' if dark else ''
    maxy = 390
    if labs == "inline":
        g, x = word_path("Labs", x + 200, 1, neon, track=10)
        parts.append(f'<g{glow}>{g}</g>')
    cls = ' class="cur"' if blink else ''
    parts.append(f'<rect{cls} x="{x}" y="{-CUR_H}" width="{CUR_W}" height="{CUR_H}" fill="{cur}"/>')
    right = x + CUR_W
    if labs == "stack":
        sc = 0.42
        _, wlabs = word_path("Labs", 0, sc, neon, track=60)
        g, _ = word_path("Labs", right - wlabs, sc, neon, track=60)
        if hot:
            # hover targets for the page: a fixed hit box per part, effects on inner groups
            m0 = B.glyph("m", 0)[2][0]
            hit = lambda x, y, w, h: (f'<rect class="hit" x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" '
                                      f'height="{h:.1f}" fill="none" pointer-events="all"/>')
            parts = [f'<g class="hot" id="mark">{hit(m0, -935, right - m0, 935 + 390)}'
                     f'<g class="zap">' + "".join(parts) + '</g></g>']
            lx = right - wlabs
            parts.append(f'<g class="hot" id="labs" transform="translate(0,{maxy + 140})">'
                         f'{hit(lx - 40, -340, wlabs + 80, 380)}'
                         f'<g class="swell"><g class="zap"{glow}>{g}</g></g></g>')
        else:
            parts.append(f'<g transform="translate(0,{maxy + 140})"{glow}>{g}</g>')
        maxy = maxy + 150
    # ink box: left of m (b[0] of m ~ 75 but use 0-based glyph ink), swoosh top, tail foot
    minx, maxx, miny = B.glyph("m", 0)[2][0], right, -935
    cw, ch = maxx - minx, maxy - miny
    if size is None:  # tight: the canvas is the ink plus a 2% margin
        W = 1200
        s = 0.96 * W / cw
        H = round(ch * s / 0.96)
    else:
        W, H = size
        s = min(0.8 * W / cw, 0.7 * H / ch)
    tx = W / 2 - s * (minx + cw / 2)
    ty = H / 2 - s * (miny + ch / 2)
    bg = f'<rect width="{W}" height="{H}" fill="{ground}"/>' if ground else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
            f'role="img" aria-label="m\'yos">' + (BLINK_CSS if blink else '') + f'<defs>{GLOW}</defs>' + bg +
            f'<g transform="translate({tx:.1f},{ty:.1f}) scale({s:.4f})">' + "".join(parts) + '</g></svg>')


def auto_svg(labs="stack", size=(1200, 600)):
    """One SVG that follows prefers-color-scheme, transparent: m'yos Labs (stacked), or m'yos with labs=None."""
    import re
    THEMES["auto"] = (None, "#000001", "#000002", "#000003")
    saved, NEON["light"] = NEON["light"], "#000004"
    s = svg("auto", labs=labs, hot=labs == "stack", size=size)
    NEON["light"] = saved
    del THEMES["auto"]
    s = s.replace('class="cur"', 'class="cur c"').replace(' fill="#000003"', '')
    s = (s.replace('fill="#000001"', 'class="w"').replace('fill="#000002"', 'class="k"')
          .replace('fill="#000004"', 'class="l"'))
    s = re.sub(r' width="1200" height="\d+"', '', s, count=1)
    assert not re.search("#00000[1-4]", s)
    css = ("<style>"
           ".w{fill:#A9AEB7}.k{fill:#0891B2}.l{fill:#0891B2}.c{fill:#F4A32C}"
           "@media (prefers-color-scheme:dark){.w{fill:#5E636E}.k{fill:#F3F4F6}"
           ".l{fill:#22D3EE;filter:url(#glow)}}"
           ".cur{animation:blink 500ms step-end infinite}@keyframes blink{50%{opacity:0}}"
           "@media (prefers-reduced-motion:reduce){.cur{animation:none}}</style>")
    return re.sub(r"<style>.*?</style>", css, s, count=1)


if __name__ == "__main__":
    import os
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    out = lambda *p: os.path.join(root, *p)
    for t in THEMES:
        for caps in (False, True):
            base = "myOS" if caps else "myos"
            open(out("logos", "wordmark", f"{base}-{t}.svg"), "w").write(svg(t, caps))
            for lay in ("stack", "inline"):
                open(out("logos", "labs", f"{base}-labs-{lay}-{t}.svg"), "w").write(svg(t, caps, labs=lay))
    auto = auto_svg()
    open(out("logos", "myos-labs-auto.svg"), "w").write(auto)
    open(out("site", "myos.svg"), "w").write(auto)
    word = auto_svg(labs=None)
    open(out("logos", "myos-auto.svg"), "w").write(word)
    open(out("site", "projects", "myos.svg"), "w").write(word)
    # tight, for terminals and icons: the ink and nothing else
    open(out("logos", "myos-tight.svg"), "w").write(auto_svg(labs=None, size=None))
    open(out("logos", "myos-labs-tight.svg"), "w").write(auto_svg(labs="stack", size=None))
