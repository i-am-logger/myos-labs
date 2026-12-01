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

const NS = "http://www.w3.org/2000/svg";
const table = (ramp, k) => ramp.map(c => c[k].toFixed(3)).join(" ");
const REGION = 'filterUnits="userSpaceOnUse" x="-700" y="-1600" width="4600" height="2800" color-interpolation-filters="sRGB"';

function filters(defs) {
  const lava = lavaRamp(), ice = iceRamp();
  const wrap = document.createElementNS(NS, "g");
  wrap.innerHTML =
    // temperature field: crust plates of low-frequency noise, hot cracks along its mid level set, fine
    // variation on top; the field churns by displacing it with the fine noise
    `<filter id="lava" ${REGION}>
      <feTurbulence type="fractalNoise" baseFrequency=".0032" numOctaves="4" seed="7" result="n1"/>
      <feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="2" seed="3" result="n2"/>
      <feDisplacementMap id="lava-churn" in="n1" in2="n2" scale="0" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feComponentTransfer in="d" result="cr"><feFuncR type="table" tableValues="0 0 0 0 .04 .2 .6 1 .6 .2 .04 0 0 0 0"/></feComponentTransfer>
      <feComposite in="cr" in2="n2" operator="arithmetic" k2=".8" k3=".3" result="f"/>
      <feComponentTransfer in="f" result="u"><feFuncR id="lava-heat" type="linear" slope="1.1" intercept="-1"/></feComponentTransfer>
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
  // the letters in one group (the cursor stays outside), so one filter runs over the whole word
  const word = document.createElementNS(NS, "g");
  const letters = [...zap.children].filter(el => !el.classList.contains("cur"));
  zap.insertBefore(word, letters[0]); word.append(...letters);
  const glyphs = [...word.querySelectorAll(".w, .k path, path.k")];
  const $ = id => svg.getElementById(id);
  const heat = $("lava-heat"), churn = $("lava-churn"), lavaMix = $("lava-mix"), lavaBloom = $("lava-bloom");
  const depth = $("ice-depth"), iceMix = $("ice-mix"), iceBloom = $("ice-bloom");

  let h = 0, c = 0, h0 = 0, hovering = false, left = 0, last = 0, raf = 0, puffing = 0;
  const steam = (warm, big) => {
    const box = logo.getBoundingClientRect(), r = glyphs[Math.floor(Math.random() * glyphs.length)].getBoundingClientRect();
    const k = box.width / logo.offsetWidth || 1;
    const p = document.createElement("i");
    p.className = "steam";
    p.style.left = (r.left - box.left + Math.random() * r.width) / k + "px";
    p.style.top = (r.top - box.top + Math.random() * r.height) / k + "px";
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
      heat.setAttribute("intercept", (-1 + 1.45 * h).toFixed(3));
      churn.setAttribute("scale", (40 + 50 * h + 40 * Math.sin(now / 700)).toFixed(1));
      lavaMix.setAttribute("k2", m.toFixed(3)); lavaMix.setAttribute("k3", (1 - m).toFixed(3));
      lavaBloom.setAttribute("values", `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  ${(1.2 * m).toFixed(3)} ${(.9 * m).toFixed(3)} 0 0 ${(-.3 * m).toFixed(3)}`);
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
      const peak = Math.min(1, h0 * 1.25);
      c = t < 0.15 ? 0 : t < 0.45 ? peak * (1 - Math.exp(-(t - 0.15) / 0.07)) : peak * Math.exp(-(t - 0.45) / 0.9);        // the ice warms back slowly
      if (t > 0.5 && c < 0.02) { h = c = 0; render(now); raf = 0; last = 0; return; }
    }
    render(now);
    raf = requestAnimationFrame(frame);
  };
  const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

  mark.addEventListener("pointerenter", () => {
    if (still.matches || !matchMedia("(hover: hover)").matches) return;
    hovering = true; run();
    clearInterval(puffing); puffing = setInterval(() => steam(h, false), 90);   // a puff per buzz step
  });
  mark.addEventListener("pointerleave", () => {
    if (!hovering) return;
    hovering = false; clearInterval(puffing);
    h0 = h; left = performance.now(); run();
    // the quench: a burst of white laze, as much as the lava was hot
    const n = Math.round(26 * h0);
    for (let i = 0; i < n; i++) setTimeout(() => steam(0, true), i * 12);
  });
}
