# Development

The m'yos Labs mark and the [myoslabs.com](https://myoslabs.com) landing page, deployed to GitHub Pages by `.github/workflows/pages.yml` on every push to `main`.

| path | what |
| --- | --- |
| `site/` | the published page: `index.html`, `myos.svg`, `avatar.png`, three.js r170 vendored under `vendor/three/` (MIT, its `LICENSE` beside it) |
| `site/projects/` | the showcase's media, taken from each project's repo: baud's plasma films and still lockups, pr4xis's logo, the vogix demo (the vogix desktop concept cycling land, sea, air, space and cyber, day and night) and the rav demo (re-encoded from its GIF) |
| `logos/myos-labs-auto.svg` | the single logo: follows `prefers-color-scheme`, transparent ground |
| `logos/myos-auto.svg` | the myos logo: m'yos without Labs, same rules |
| `logos/myos-tight.svg`, `logos/myos-labs-tight.svg` | the same, cropped to the ink, for terminals and icons |
| `logos/labs/` | m'yos Labs, stacked and inline, `myos` and `myOS`, six themes |
| `logos/wordmark/` | m'yos without Labs, `myos` and `myOS`, six themes |
| `tools/` | the generator for every SVG above |

## The mark

- Letters: Poppins Medium outlines (no font is referenced at runtime); the `y`, its swoosh and the `'` are drawn.
- Cursor: [baud](https://github.com/baud-terminal/baud)'s block — `#F4A32C`, cell 120:264, top on the ascender, foot on the baseline, in the cell after the last glyph. It blinks as baud's does by default: 250 ms on, 250 ms off, a hard switch; still under `prefers-reduced-motion`.
- Accent: cyan, `#0891B2` on light, `#22D3EE` with a glow on dark.

| role | light | dark |
| --- | --- | --- |
| ground | `#F3F4F6` | `#15171B` |
| m, o, s | `#A9AEB7` | `#5E636E` |
| y, ' | `#0891B2` | `#F3F4F6` |
| Labs | `#0891B2` | `#22D3EE` |
| cursor | `#F4A32C` | `#F4A32C` |

## The page

A three.js fragment shader fills the screen behind the logo: a grid of baud-shaped cells, event streams running along rows, a slow wave for depth, a rare amber cursor cell on baud's blink. The centre is kept quiet for the mark. The logo is inlined so its parts take the pointer: over the wordmark it buzzes; over Labs it tilts −35°, swells to 1.45× and buzzes hard. The mark fills the first screen and, as the page scrolls, shrinks into a dock at the top left (a click there returns to the top); one wheel tick, key or swipe glides between the two stops, the mark and the projects under the dock, and scrolling within the projects is ordinary while the project grid widens to the screen; below, under "Our projects", the projects: one card each with its logo or demo, its own description and its links, three to a row with the last row centred, two on tablets, one on phones. The demos play only while on screen; baud's card plays its plasma film, its still lockup under reduced motion. Everything follows the system theme and stops under reduced motion; without WebGL the page falls back to the plain ground.

## Regenerating

```sh
pip install fonttools
POPPINS_MEDIUM=/path/to/Poppins-Medium.ttf python3 tools/brand.py
```

Writes every file in `logos/` and `site/myos.svg`. Run against the committed tree it reproduces them byte for byte.

## Link preview

`site/og.png` (1200×630) is the image X, Facebook, LinkedIn, Discord and others show when the link is
shared; the Open Graph and `twitter:` tags in `site/index.html` point at it. It is rendered from the live
page, field and mark only, dark: `python3 tools/og.py` (needs Playwright's Chromium). Re-render it when the
mark changes.
