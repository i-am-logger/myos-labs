# m'yos Labs

<p align="center"><img src="logos/myos-labs-auto.svg" alt="m'yos Labs" width="600"></p>

<p align="center"><a href="https://myoslabs.com">myoslabs.com</a></p>

m'yos Labs is the umbrella for i-am-logger's open-source projects.

## Projects

| project | what it is |
| --- | --- |
| [mynixos](https://github.com/i-am-logger/mynixos) | NixOS and nix-darwin from one module tree: a `my.*` module API with defaults that work, and `mkDefault` wherever a host should have the last word. |
| [vogix](https://github.com/i-am-logger/vogix) | A NixOS UX subsystem for unified desktop appearance and behavior: define colors, fonts, keybindings and window rules once, and vogix generates the configs for every application. Runtime theme switching, an ontology-driven keyboard engine, and a Hyprland desktop shell. |
| [baud](https://github.com/baud-terminal/baud) | The terminal with character. A terminal emulator for macOS and Linux (Wayland) that draws every character a program sends, right and in time, on the GPU through Vulkan or on the CPU. |
| [pr4xis](https://github.com/i-am-logger/pr4xis) | Axiomatic intelligence: derives the next claim from accepted axioms instead of predicting the next token. Runs entirely in the browser at [pr4xis.dev](https://pr4xis.dev). |
| [rav](https://github.com/i-am-logger/rav) | Rust audio visualiser: a real-time spectrum analyser with a retro look. Bars, peak caps and an oscilloscope, in truecolour. |

## This repository

The m'yos Labs mark and the [myoslabs.com](https://myoslabs.com) landing page, deployed to GitHub Pages by `.github/workflows/pages.yml` on every push to `main`.

| path | what |
| --- | --- |
| `site/` | the published page: `index.html`, `myos.svg`, `avatar.png`, three.js r170 vendored under `vendor/three/` (MIT, its `LICENSE` beside it) |
| `site/projects/` | the showcase's media, taken from each project's repo: baud's lockups, pr4xis's logo, the vogix and rav demos (re-encoded from their GIFs) |
| `logos/myos-labs-auto.svg` | the single logo: follows `prefers-color-scheme`, transparent ground |
| `logos/labs/` | m'yos Labs, stacked and inline, `myos` and `myOS`, six themes |
| `logos/wordmark/` | m'yos without Labs, `myos` and `myOS`, six themes |
| `tools/` | the generator for every SVG above |

### The mark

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

### The page

A three.js fragment shader fills the screen behind the logo: a grid of baud-shaped cells, event streams running along rows, a slow wave for depth, a rare amber cursor cell on baud's blink. The centre is kept quiet for the mark. The logo is inlined so its parts take the pointer: over the wordmark it buzzes; over Labs it tilts −35°, swells to 1.45× and buzzes hard. Below the mark, a showcase of the projects: one card each with its logo, demo or code, its own description and its links; the demos play only while on screen. Everything follows the system theme and stops under reduced motion; without WebGL the page falls back to the plain ground.

### Regenerating

```sh
pip install fonttools
POPPINS_MEDIUM=/path/to/Poppins-Medium.ttf python3 tools/brand.py
```

Writes every file in `logos/` and `site/myos.svg`. Run against the committed tree it reproduces them byte for byte.

## License

[CC BY-NC-SA 4.0](LICENSE) © 2026 i-am-logger. The vendored three.js under `site/vendor/three/` is MIT, its own `LICENSE` beside it.
