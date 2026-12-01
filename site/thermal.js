// Thermal look of the m'yos mark. Hover heats it to lava; leaving quenches it, through steam and ice,
// back to rest. The colours are derived, not picked:
//   lava   Planck's law integrated against the CIE 1931 observer (Wyman, Sloan & Shirley 2013, multi-lobe
//          fit), 700 K to 1550 K, tone mapped. The crust below ~900 K barely glows, so it reads dark rock
//          beside hot cracks; USGS: red 600-800 °C, orange 800-1000 °C, yellow 1000-1200 °C.
//   ice    Beer-Lambert, T(λ) = exp(-a(λ)·d), with pure water's a(λ) (Pope & Fry 1997): red is absorbed
//          first, so thicker ice is bluer; air in the frost scatters every wavelength, so the creases are white.
//   steam  lava meeting water makes laze, a white plume of condensed steam (USGS): droplets far larger than
//          the wavelength scatter all colours alike, so it is white, lit warm from below while the lava glows.
//   time   heating approaches its limit exponentially; the quench follows Newton's law, h = h0·e^(-t/τ).
//   alive  the crust crawls: the plate field is advected along a flow direction with the two-phase
//          flow-map blend (Vlachos 2010), two copies half a period apart, each faded out as it wraps.
//          It beats: the temperature surges in a lub-dub, so the glow and the vents pulse with it.
//   vents  hot lava degasses where its melt is exposed, at the hottest cracks, and radiates as σT⁴
//          (Stefan-Boltzmann): each puff leaves from a point drawn with probability ∝ T⁴, the temperature
//          read from the same noise field the filter draws, computed here with the feTurbulence
//          reference algorithm of the SVG specification (Filter Effects §feTurbulence).

const g = (x, m, s1, s2) => { const t = (x - m) / (x < m ? s1 : s2); return Math.exp(-0.5 * t * t); };
const cmf = l => [
  1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2),
  0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1),
  1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8)];
const XYZ_TO_SRGB = [[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.2040, 1.0570]];
const toRGB = ([X, Y, Z]) => XYZ_TO_SRGB.map(r => r[0] * X + r[1] * Y + r[2] * Z);
const encode = c => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
const observe = f => {
  const s = [0, 0, 0];
  for (let l = 380; l <= 780; l += 5) { const w = f(l), c = cmf(l); for (let i = 0; i < 3; i++) s[i] += w * c[i] * 5; }
  return s;
};
const planck = (l, T) => { const m = l * 1e-9; return 3.7418e-16 / m ** 5 / (Math.exp(0.014388 / (m * T)) - 1); };
const WATER = [[400, .00663], [450, .00922], [500, .0204], [550, .0565], [600, .2224], [650, .340], [700, .650],
  [750, 2.47], [780, 2.36]];                                     // a(λ), m^-1, Pope & Fry (1997)
const absorb = l => {
  for (let i = 1; i < WATER.length; i++) if (l <= WATER[i][0]) {
    const [l0, a0] = WATER[i - 1], [l1, a1] = WATER[i]; return a0 + (a1 - a0) * (l - l0) / (l1 - l0);
  }
  return WATER.at(-1)[1];
};

// lava: index i of n is a temperature from 700 K to 1550 K; crust is basalt's own dim reflectance
export function lavaRamp(n = 17, low = 700, high = 1550, exposure = 2.2, crust = [0.035, 0.028, 0.026]) {
  const ref = observe(l => planck(l, high))[1];
  return Array.from({ length: n }, (_, i) => {
    const T = low + (high - low) * i / (n - 1);
    return toRGB(observe(l => planck(l, T))).map((v, k) =>
      encode(Math.min(1, 1 - Math.exp(-Math.max(0, v / ref) * exposure) + crust[k])));
  });
}
// ice: index i of n is a path length through ice from 0 to depth metres
export function iceRamp(n = 9, depth = 12) {
  const white = observe(() => 1)[1];
  return Array.from({ length: n }, (_, i) => {
    const d = depth * i / (n - 1);
    return toRGB(observe(l => Math.exp(-absorb(l) * d))).map(v => encode(Math.min(1, Math.max(0, v / white))));
  });
}

// feTurbulence, as specified (SVG 1.1 / Filter Effects 1, reference code), so the page can read the field
function turbulence(seed, frequency, octaves, fractal) {
  const B = 0x100, M = 0xff, N = 0x1000, RM = 2147483647;
  const random = s => { s = 16807 * (s % 127773) - 2836 * Math.floor(s / 127773); return s <= 0 ? s + RM : s; };
  let s = Math.round(seed);
  if (s <= 0) s = -(s % (RM - 1)) + 1;
  if (s > RM - 1) s = RM - 1;
  const lattice = new Int32Array(B + B + 2), grad = [0, 1, 2, 3].map(() => new Float64Array((B + B + 2) * 2));
  for (let k = 0; k < 4; k++) for (let i = 0; i < B; i++) {
    lattice[i] = i;
    for (let j = 0; j < 2; j++) { s = random(s); grad[k][i * 2 + j] = ((s % (B + B)) - B) / B; }
    const x = grad[k][i * 2], y = grad[k][i * 2 + 1], l = Math.sqrt(x * x + y * y);
    grad[k][i * 2] = x / l; grad[k][i * 2 + 1] = y / l;
  }
  for (let i = B - 1; i > 0; i--) { const t = lattice[i]; s = random(s); const j = s % B; lattice[i] = lattice[j]; lattice[j] = t; }
  for (let i = 0; i < B + 2; i++) {
    lattice[B + i] = lattice[i];
    for (let k = 0; k < 4; k++) { grad[k][(B + i) * 2] = grad[k][i * 2]; grad[k][(B + i) * 2 + 1] = grad[k][i * 2 + 1]; }
  }
  const curve = t => t * t * (3 - 2 * t), lerp = (t, a, b) => a + t * (b - a);
  const noise = (c, x, y) => {
    let t = x + N; const bx0 = Math.trunc(t) & M, bx1 = (bx0 + 1) & M, rx0 = t - Math.trunc(t), rx1 = rx0 - 1;
    t = y + N; const by0 = Math.trunc(t) & M, by1 = (by0 + 1) & M, ry0 = t - Math.trunc(t), ry1 = ry0 - 1;
    const i = lattice[bx0], j = lattice[bx1], b00 = lattice[i + by0], b10 = lattice[j + by0],
      b01 = lattice[i + by1], b11 = lattice[j + by1], sx = curve(rx0), sy = curve(ry0), g = grad[c];
    const a = lerp(sx, rx0 * g[b00 * 2] + ry0 * g[b00 * 2 + 1], rx1 * g[b10 * 2] + ry0 * g[b10 * 2 + 1]);
    const b = lerp(sx, rx0 * g[b01 * 2] + ry1 * g[b01 * 2 + 1], rx1 * g[b11 * 2] + ry1 * g[b11 * 2 + 1]);
    return lerp(sy, a, b);
  };
  // channel c at user-space point (x, y), as the filter outputs it, 0..1
  return (c, x, y) => {
    let sum = 0, ratio = 1, vx = x * frequency, vy = y * frequency;
    for (let o = 0; o < octaves; o++) {
      const n = noise(c, vx, vy); sum += (fractal ? n : Math.abs(n)) / ratio; vx *= 2; vy *= 2; ratio *= 2;
    }
    return Math.min(1, Math.max(0, fractal ? (sum + 1) / 2 : sum));
  };
}
const piecewise = (values, x) => {
  const n = values.length - 1, k = Math.min(n - 1, Math.floor(x * n));
  return values[k] + (x * n - k) * (values[k + 1] - values[k]);
};

const NS = "http://www.w3.org/2000/svg";
// the lava field, shared by the filter and the vents. The noises are made opaque first: arithmetic
// composites work on premultiplied colour, and turbulence's own alpha is noise too
const PLATES = { seed: 7, frequency: .0032, octaves: 4 }, GRAIN = { seed: 3, frequency: .011, octaves: 2 };
const CRACK = [0, 0, 0, 0, 0, .03, .25, 1, .25, .03, 0, 0, 0, 0, 0];
const FIELD = { crack: .55, grain: .6, plate: 1, plateOffset: -.5, slope: .45 };
const heatIntercept = h => -1 + 1.5 * h;
const FLOW = { x: 1, y: 0.4, length: 480, period: 4 };            // user units, seconds per length
const flowAt = now => {
  const phase = now / 1000 / FLOW.period, a = phase % 1, b = (phase + 0.5) % 1, wa = 1 - Math.abs(2 * a - 1);
  return { ax: FLOW.x * FLOW.length * a, ay: FLOW.y * FLOW.length * a,
           bx: FLOW.x * FLOW.length * b, by: FLOW.y * FLOW.length * b, wa, wb: 1 - wa };
};
// lub-dub: two surges, the second softer, about 66 beats a minute
const beatAt = now => {
  const t = (now / 1000) % 0.9;
  return Math.exp(-(((t - 0.08) / 0.06) ** 2)) + 0.6 * Math.exp(-(((t - 0.32) / 0.07) ** 2));
};   // at full heat the plates sit red (~1300-1400 K), the cracks yellow
const table = (ramp, k) => ramp.map(c => c[k].toFixed(3)).join(" ");
const REGION = 'filterUnits="userSpaceOnUse" x="-700" y="-1600" width="4600" height="2800" color-interpolation-filters="sRGB"';

function filters(defs) {
  const lava = lavaRamp(), ice = iceRamp();
  const wrap = document.createElementNS(NS, "g");
  wrap.innerHTML =
    // temperature field: crust plates of low-frequency noise, hot cracks along its mid level set, fine
    // variation on top; the field churns by displacing it with the fine noise
    `<filter id="lava" ${REGION}>
      <feTurbulence type="fractalNoise" baseFrequency="${PLATES.frequency}" numOctaves="${PLATES.octaves}" seed="${PLATES.seed}"/>
      <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="n1raw"/>
      <feOffset id="flow-a" in="n1raw" dx="0" dy="0" result="na"/>
      <feOffset id="flow-b" in="n1raw" dx="0" dy="0" result="nb"/>
      <feComposite id="flow-mix" in="na" in2="nb" operator="arithmetic" k2="1" k3="0" result="n1"/>
      <feTurbulence type="fractalNoise" baseFrequency="${GRAIN.frequency}" numOctaves="${GRAIN.octaves}" seed="${GRAIN.seed}"/>
      <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="n2"/>
      <feDisplacementMap id="lava-churn" in="n1" in2="n2" scale="0" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feComponentTransfer in="d" result="cr"><feFuncR type="table" tableValues="${CRACK.join(" ")}"/></feComponentTransfer>
      <feComposite in="cr" in2="n2" operator="arithmetic" k2="${FIELD.crack}" k3="${FIELD.grain}" result="f0"/>
      <feComposite in="f0" in2="d" operator="arithmetic" k2="1" k3="${FIELD.plate}" k4="${FIELD.plateOffset}" result="f"/>
      <feComponentTransfer in="f" result="u"><feFuncR id="lava-heat" type="linear" slope="${FIELD.slope}" intercept="-1"/></feComponentTransfer>
      <feColorMatrix in="u" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="uu"/>
      <feComponentTransfer in="uu" result="c"><feFuncR type="table" tableValues="${table(lava, 0)}"/>
        <feFuncG type="table" tableValues="${table(lava, 1)}"/><feFuncB type="table" tableValues="${table(lava, 2)}"/></feComponentTransfer>
      <feComposite in="c" in2="SourceAlpha" operator="in" result="hot"/>
      <feComposite id="lava-mix" in="hot" in2="SourceGraphic" operator="arithmetic" k2="0" k3="1" result="mix"/>
      <feColorMatrix id="lava-bloom" in="hot" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 0" result="em"/>
      <feGaussianBlur in="em" stdDeviation="60" result="b1"/><feGaussianBlur in="em" stdDeviation="20" result="b2"/>
      <feMerge><feMergeNode in="b1"/><feMergeNode in="b2"/><feMergeNode in="mix"/></feMerge>
    </filter>` +
    // ice: thickness from noise mapped through Beer-Lambert; frost white in the creases of turbulence
    `<filter id="ice" ${REGION}>
      <feTurbulence type="fractalNoise" baseFrequency=".005" numOctaves="3" seed="11" result="n"/>
      <feComponentTransfer in="n" result="u"><feFuncR id="ice-depth" type="linear" slope="0" intercept="0"/></feComponentTransfer>
      <feColorMatrix in="u" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="uu"/>
      <feComponentTransfer in="uu" result="c"><feFuncR type="table" tableValues="${table(ice, 0)}"/>
        <feFuncG type="table" tableValues="${table(ice, 1)}"/><feFuncB type="table" tableValues="${table(ice, 2)}"/></feComponentTransfer>
      <feTurbulence type="turbulence" baseFrequency=".022" numOctaves="2" seed="5" result="t"/>
      <feColorMatrix in="t" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -3 0 0 0 .75" result="frost"/>
      <feMerge result="body"><feMergeNode in="c"/><feMergeNode in="frost"/></feMerge>
      <feComposite in="body" in2="SourceAlpha" operator="in" result="cold"/>
      <feComposite id="ice-mix" in="cold" in2="SourceGraphic" operator="arithmetic" k2="0" k3="1" result="mix"/>
      <feColorMatrix id="ice-bloom" in="cold" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 0" result="em"/>
      <feGaussianBlur in="em" stdDeviation="35" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="mix"/></feMerge>
    </filter>`;
  defs.append(...wrap.children);
}

export function attach(mark, logo, still) {
  const svg = mark.ownerSVGElement, zap = mark.querySelector(".zap");
  filters(svg.querySelector("defs"));
  // the letters and the cursor in one group, so one filter runs over the whole word
  const word = document.createElementNS(NS, "g");
  const letters = [...zap.children];
  zap.insertBefore(word, letters[0]); word.append(...letters);
  const glyphs = [...word.querySelectorAll(".w, .k path, path.k, .cur")];
  const $ = id => svg.getElementById(id);
  const flowA = $("flow-a"), flowB = $("flow-b"), flowMix = $("flow-mix");
  const heat = $("lava-heat"), churn = $("lava-churn"), lavaMix = $("lava-mix"), lavaBloom = $("lava-bloom");
  const depth = $("ice-depth"), iceMix = $("ice-mix"), iceBloom = $("ice-bloom");

  let churnScale = 0, flow = flowAt(0), beat = 0;
  const n1 = turbulence(PLATES.seed, PLATES.frequency, PLATES.octaves, true);
  const n2 = turbulence(GRAIN.seed, GRAIN.frequency, GRAIN.octaves, true);
  const clamp = v => Math.min(1, Math.max(0, v));
  // the filter's u (0..1 = 700..1550 K) at a point of the word's user space
  const fieldAt = (x, y, at) => {
    const plate = (px, py) => clamp(flow.wa * n1(0, px - flow.ax, py - flow.ay) + flow.wb * n1(0, px - flow.bx, py - flow.by));
    const d = plate(x + churnScale * (n2(0, x, y) - .5), y + churnScale * (n2(1, x, y) - .5));
    const f0 = clamp(FIELD.crack * piecewise(CRACK, d) + FIELD.grain * n2(0, x, y));
    return clamp(FIELD.slope * clamp(f0 + FIELD.plate * d + FIELD.plateOffset) + heatIntercept(at) + 0.07 * at * beat);
  };
  const kelvin = u => 700 + 850 * u;
  // a vent: a point on the letters drawn with probability ∝ T⁴ (rejection sampling against 1550 K)
  const vent = heat => {
    const toWord = word.getScreenCTM().inverse();
    for (let tries = 0; tries < 40; tries++) {
      const el = glyphs[Math.floor(Math.random() * glyphs.length)], r = el.getBoundingClientRect();
      const sx = r.left + Math.random() * r.width, sy = r.top + Math.random() * r.height;
      const local = new DOMPoint(sx, sy).matrixTransform(el.getScreenCTM().inverse());
      if (!el.isPointInFill(local)) continue;
      const w = new DOMPoint(sx, sy).matrixTransform(toWord);
      if (Math.random() < (kelvin(fieldAt(w.x, w.y, heat)) / 1550) ** 4) return [sx, sy];
    }
    return null;
  };
  let h = 0, c = 0, h0 = 0, hovering = false, left = 0, last = 0, raf = 0, puffing = 0;
  const steam = (warm, big, heat) => {
    const at = vent(heat);
    if (!at) return;
    const box = logo.getBoundingClientRect(), k = box.width / logo.offsetWidth || 1;
    const p = document.createElement("i");
    p.className = "steam";
    p.style.left = (at[0] - box.left) / k + "px";
    p.style.top = (at[1] - box.top) / k + "px";
    p.style.setProperty("--warm", warm.toFixed(3));
    logo.append(p);
    const drift = (Math.random() - 0.5) * (big ? 120 : 50), rise = (big ? 160 : 90) + Math.random() * 80;
    const s = (big ? 0.9 : 0.5) + Math.random() * 0.5;
    p.animate([
      { transform: `translate(0,0) scale(${s})`, opacity: 0 },
      { transform: `translate(${drift * .3}px,${-rise * .3}px) scale(${s * 1.5})`, opacity: 1, offset: .15 },
      { transform: `translate(${drift}px,${-rise}px) scale(${s * (big ? 4 : 3)})`, opacity: 0 }
    ], { duration: (big ? 1300 : 1100) + Math.random() * 500, easing: "cubic-bezier(.2,.6,.4,1)" })
      .finished.then(() => p.remove());
  };

  const render = now => {
    const lit = h > 0.02, cold = !lit && c > 0.01;
    word.setAttribute("filter", lit ? "url(#lava)" : cold ? "url(#ice)" : "");
    if (lit) {
      const m = Math.min(1, h * 1.8);
      flow = flowAt(now); beat = beatAt(now);
      flowA.setAttribute("dx", flow.ax.toFixed(1)); flowA.setAttribute("dy", flow.ay.toFixed(1));
      flowB.setAttribute("dx", flow.bx.toFixed(1)); flowB.setAttribute("dy", flow.by.toFixed(1));
      flowMix.setAttribute("k2", flow.wa.toFixed(3)); flowMix.setAttribute("k3", flow.wb.toFixed(3));
      heat.setAttribute("intercept", (heatIntercept(h) + 0.07 * h * beat).toFixed(3));
      churnScale = 40 + 50 * h + 40 * Math.sin(now / 700);
      churn.setAttribute("scale", churnScale.toFixed(1));
      lavaMix.setAttribute("k2", m.toFixed(3)); lavaMix.setAttribute("k3", (1 - m).toFixed(3));
      lavaBloom.setAttribute("values", `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  ${(1.2 * m * (1 + .5 * beat)).toFixed(3)} ${(.9 * m * (1 + .5 * beat)).toFixed(3)} 0 0 ${(-.3 * m).toFixed(3)}`);
    } else if (cold) {
      depth.setAttribute("slope", (2.6 * c).toFixed(3)); depth.setAttribute("intercept", (-.8 * c).toFixed(3));
      iceMix.setAttribute("k2", c.toFixed(3)); iceMix.setAttribute("k3", (1 - c).toFixed(3));
      iceBloom.setAttribute("values", `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${(.35 * c).toFixed(3)} 0`);
    }
  };
  const frame = now => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (hovering) {
      h += (1 - h) * (1 - Math.exp(-dt / 0.7));               // heating toward its limit
      c *= Math.exp(-dt / 0.08);
    } else {
      const t = (now - left) / 1000;
      h = h0 * Math.exp(-t / 0.12);                           // quench: Newton's law of cooling
      // the ice forms once the glow is gone (h < 0.02), grows toward its peak, then warms back slowly
      const peak = Math.min(1, h0 * 1.25), frozen = h0 > 0.02 ? 0.12 * Math.log(h0 / 0.02) : 0, s = t - frozen;
      const grow = 1 - Math.exp(-s / 0.3), top = 1 - Math.exp(-0.9 / 0.3);
      c = s < 0 ? 0 : s < 0.9 ? peak * grow : peak * top * Math.exp(-(s - 0.9) / 0.9);
      if (s > 0.9 && c < 0.02) { h = c = 0; render(now); raf = 0; last = 0; return; }
    }
    render(now);
    raf = requestAnimationFrame(frame);
  };
  mark.thermalState = () => ({ h, c });                          // read-only, for tests
  const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

  mark.addEventListener("pointerenter", () => {
    if (still.matches || !matchMedia("(hover: hover)").matches) return;
    hovering = true; run();
    clearInterval(puffing); puffing = setInterval(() => steam(h, false, h), 90);   // a puff per buzz step
  });
  mark.addEventListener("pointerleave", () => {
    if (!hovering) return;
    hovering = false; clearInterval(puffing);
    h0 = h; left = performance.now(); run();
    // the quench: a burst of white laze, as much as the lava was hot
    const n = Math.round(26 * h0);
    for (let i = 0; i < n; i++) setTimeout(() => steam(0, true, h0), i * 12);   // from the lava as it met the water
  });
}
