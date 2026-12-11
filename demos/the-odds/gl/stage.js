/* ==========================================================================
   THE ODDS — HD WebGL2 Shader Engine + Engraved Drawing Helpers
   Shaders: Cotton-Rag Paper, Baize Felt + Lamp, Ink-Bleed Dissolve,
            GPU Brass-Grain Sand Particles, Evolutionary Population Field
   ========================================================================== */

window.Odds = window.Odds || {};

(function (Odds) {
  'use strict';

  const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MAX_DPR = Math.min(window.devicePixelRatio || 1, 2);

  /* ---------- GLSL Shaders ---------- */

  const QUAD_VERT = `#version 300 es
    precision highp float;
    const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
    out vec2 vUv;
    void main() {
      vec2 p = POS[gl_VertexID];
      vUv = p * 0.5 + 0.5;
      gl_Position = vec4(p, 0.0, 1.0);
    }
  `;

  // 1. HD Cotton-Rag Paper Grain & Foxing Shader
  const PAPER_FRAG = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    uniform vec2 uRes;
    uniform float uTime;

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = m * p * 2.04;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 px = vUv * uRes;
      // Anisotropic rag fibers
      float fiberH = noise(vec2(px.x * 0.08, px.y * 0.55));
      float fiberV = noise(vec2(px.x * 0.52, px.y * 0.09));
      float micro  = hash(floor(px * 0.9)) - 0.5;
      float cloud  = fbm(vUv * 4.5 + vec2(0.01 * sin(uTime * 0.15), 0.008 * cos(uTime * 0.12)));

      // Subtle warm foxing spots
      float fox = smoothstep(0.76, 0.90, fbm(vUv * 11.0 + 3.7)) * 0.055;

      // Ambient daylight drift + soft edge darkening
      vec2 d = vUv - vec2(0.5 + 0.05 * sin(uTime * 0.1), 0.45);
      float vig = dot(d, d) * 0.24;

      vec3 base = vec3(0.922, 0.882, 0.784); // warm cotton paper
      vec3 foxCol = vec3(0.76, 0.62, 0.43);

      float grain = (fiberH - 0.5) * 0.026 + (fiberV - 0.5) * 0.022 + micro * 0.018 + (cloud - 0.5) * 0.036;
      vec3 col = base + vec3(grain * 1.0, grain * 0.95, grain * 0.82);
      col = mix(col, foxCol, fox);
      col *= (1.0 - vig);

      fragColor = vec4(col, 1.0);
    }
  `;

  // 2. HD Casino Baize Felt + Banker's Lamp Vignette + Inlaid Hairline
  const FELT_FRAG = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    uniform vec2 uRes;
    uniform vec2 uMouse;
    uniform float uTime;
    uniform float uMode; // 0 = felt, 1 = population, 2 = bayes, 3 = pascal, 4 = ruin_wave

    // Up to 8 strategy shares & RGB colors for Prisoner's Dilemma arena
    uniform float uShares[8];
    uniform vec3 uColors[8];
    uniform int uCount;
    uniform vec4 uParam;
    uniform vec4 uBox;
    uniform sampler2D uFieldTex;

    float hash(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = rot * p * 2.02;
        a *= 0.5;
      }
      return v;
    }

    vec3 renderFelt(vec2 uv, vec2 px) {
      // Woven baize micro-weave
      float weave1 = noise(vec2(px.x * 0.45, px.y * 0.16));
      float weave2 = noise(vec2(px.x * 0.16, px.y * 0.45));
      float nap    = fbm(px * 0.035);
      float speck  = hash(floor(px)) - 0.5;

      // Overhead banker's lamp subtly tracking pointer
      vec2 lampPos = mix(vec2(0.5, 0.42), uMouse, 0.22);
      vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
      float dist = length((uv - lampPos) * aspect);
      float lamp = smoothstep(1.18, 0.06, dist);

      // Subtle chalk wear in the working center
      float wear = smoothstep(0.65, 0.12, length((uv - 0.5) * aspect)) * (nap * 0.055);

      vec3 feltDeep   = vec3(0.072, 0.195, 0.145);
      vec3 feltMid    = vec3(0.122, 0.302, 0.227);
      vec3 feltWarm   = vec3(0.175, 0.382, 0.278);

      vec3 col = mix(feltDeep, feltMid, lamp * 0.85 + 0.15);
      col = mix(col, feltWarm, pow(lamp, 2.2) * 0.55);

      float tex = (weave1 - 0.5) * 0.045 + (weave2 - 0.5) * 0.04 + (nap - 0.5) * 0.05 + speck * 0.022;
      col += vec3(tex * 0.72, tex * 0.95, tex * 0.78);
      col += vec3(0.91, 0.88, 0.78) * wear * 0.38;

      // Subtle inlaid brass table frame (12px inset)
      vec2 edgePx = min(px, uRes - px);
      float borderOuter = abs(min(edgePx.x, edgePx.y) - 11.0);
      float borderInner = abs(min(edgePx.x, edgePx.y) - 15.0);
      float lineMask = (1.0 - smoothstep(0.4, 1.3, borderOuter)) * 0.34
                     + (1.0 - smoothstep(0.4, 1.2, borderInner)) * 0.14;
      col = mix(col, vec3(0.76, 0.62, 0.33), lineMask);

      // Edge vignette
      float vig = smoothstep(0.95, 0.28, length((uv - 0.5) * vec2(1.18, 1.05)));
      col *= mix(0.66, 1.02, vig);
      return col;
    }

    // Evolutionary Prisoner's Dilemma Organic Engraved Territory Field
    vec3 renderPopulation(vec2 uv, vec2 px) {
      vec3 baseFelt = renderFelt(uv, px);
      vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
      vec2 p = (uv - 0.5) * aspect;

      // Organic warped coordinates (engraved map contours)
      float w1 = fbm(p * 3.8 + vec2(uTime * 0.06, -uTime * 0.04));
      float w2 = fbm(p * 3.8 + vec2(4.2 - uTime * 0.05, 1.7 + uTime * 0.05));
      float field = fbm(p * 2.6 + vec2(w1, w2) * 1.15);

      // Combine radial bias + warped field so territories form cohesive organic islands
      float metric = clamp(uv.x * 0.55 + field * 0.55 - 0.05, 0.0, 0.9999);

      float acc = 0.0;
      vec3 pickCol = vec3(0.69, 0.54, 0.24);
      float edgeDist = 1.0;

      for (int i = 0; i < 8; i++) {
        if (i >= uCount) break;
        float nextAcc = acc + uShares[i];
        if (metric >= acc && metric < nextAcc) {
          pickCol = uColors[i];
          float dLow  = (i == 0) ? 1.0 : abs(metric - acc);
          float dHigh = (i == uCount - 1) ? 1.0 : abs(nextAcc - metric);
          edgeDist = min(dLow, dHigh);
        }
        acc = nextAcc;
      }

      // Steel-engraved hatching lines inside each territory
      float hatch = sin((px.x + px.y * 0.7) * 0.65 + w1 * 6.0) * 0.5 + 0.5;
      float fine  = mix(0.88, 1.06, hatch);

      vec3 terr = mix(baseFelt, pickCol * fine, 0.78);
      // Ink contour outline along territory borders
      float border = 1.0 - smoothstep(0.002, 0.012, edgeDist);
      terr = mix(terr, vec3(0.11, 0.09, 0.07), border * 0.85);
      // Thin brass highlight next to ink contour
      float sheen = (1.0 - smoothstep(0.012, 0.022, edgeDist)) * (1.0 - border);
      terr = mix(terr, vec3(0.88, 0.78, 0.54), sheen * 0.35);

      // Keep inlaid frame visible
      vec2 edgePx = min(px, uRes - px);
      float frameFade = smoothstep(8.0, 22.0, min(edgePx.x, edgePx.y));
      return mix(baseFelt, terr, frameFade);
    }

    // Mode 2: Bayesian Diagnostic Territory Partition (Truly Sick vs False Alarms among + Tests)
    vec3 renderBayes(vec2 uv, vec2 px) {
      vec3 baseFelt = renderFelt(uv, px);
      vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
      vec2 p = (uv - 0.5) * aspect;

      float post = clamp(uParam.x, 0.001, 0.999);

      // Organic domain-warped boundary matching Evolution Arena aesthetic
      float w1 = fbm(p * 3.4 + vec2(uTime * 0.05, -uTime * 0.035));
      float w2 = fbm(p * 3.4 + vec2(3.7 - uTime * 0.04, 1.9 + uTime * 0.04));
      float warp = fbm(p * 2.4 + vec2(w1, w2) * 1.05);

      float metric = clamp(uv.x * 0.68 + (warp - 0.5) * 0.42 + 0.16, 0.0, 1.0);
      bool isTruePos = metric < post;
      float edgeDist = abs(metric - post);

      // Orthogonal steel-engraved intaglio hatching for the two competing clinical outcomes
      float hatchSick  = sin((px.x + px.y * 0.85) * 0.72 + w1 * 5.5) * 0.5 + 0.5;
      float hatchFalse = sin((px.x - px.y * 0.85) * 0.68 + w2 * 5.5) * 0.5 + 0.5;

      vec3 colSick  = vec3(0.60, 0.19, 0.16) * mix(0.86, 1.08, hatchSick);
      vec3 colFalse = vec3(0.71, 0.55, 0.25) * mix(0.88, 1.06, hatchFalse);

      // Subtle diagnostic pulse ripple across the territory boundary
      float pulse = exp(-edgeDist * 26.0) * (0.5 + 0.5 * sin(uTime * 2.2 - edgeDist * 40.0));

      vec3 terr = mix(baseFelt, isTruePos ? colSick : colFalse, 0.80);
      terr += vec3(0.95, 0.86, 0.62) * pulse * 0.14;

      // Crisp sepia-ink contour border + gold-leaf rim
      float border = 1.0 - smoothstep(0.0025, 0.011, edgeDist);
      terr = mix(terr, vec3(0.11, 0.09, 0.07), border * 0.88);
      float sheen = (1.0 - smoothstep(0.011, 0.022, edgeDist)) * (1.0 - border);
      terr = mix(terr, vec3(0.92, 0.82, 0.56), sheen * 0.42);

      vec2 edgePx = min(px, uRes - px);
      float frameFade = smoothstep(8.0, 22.0, min(edgePx.x, edgePx.y));
      return mix(baseFelt, terr, frameFade);
    }

    // Mode 3: Exact Lucas's Theorem Modular Pascal Fractal — C(r, k) mod p
    int smallFact(int x) {
      int f = 1;
      for (int i = 2; i <= 6; i++) {
        if (i <= x) f *= i;
      }
      return f;
    }

    int lucasMod(int n, int k, int p) {
      if (k < 0 || k > n) return 0;
      if (p == 2) return ((k & (n - k)) == 0) ? 1 : 0;
      int res = 1;
      int nn = n;
      int kk = k;
      for (int step = 0; step < 9; step++) {
        if (nn == 0 && kk == 0) break;
        int ni = nn % p;
        int ki = kk % p;
        if (ki > ni) return 0;
        int comb = smallFact(ni) / (smallFact(ki) * smallFact(ni - ki));
        res = (res * (comb % p)) % p;
        nn /= p;
        kk /= p;
      }
      return res;
    }

    vec3 pascalPalette(int rem) {
      if (rem == 1) return vec3(0.78, 0.62, 0.28); // Burnished Brass
      if (rem == 2) return vec3(0.62, 0.20, 0.17); // Oxblood Crimson
      if (rem == 3) return vec3(0.22, 0.52, 0.39); // Viridian Emerald
      if (rem == 4) return vec3(0.88, 0.84, 0.72); // Ivory Chalk
      if (rem == 5) return vec3(0.72, 0.41, 0.23); // Engraved Copper
      return vec3(0.30, 0.44, 0.52);               // Prussian Slate
    }

    vec3 renderPascalFractal(vec2 uv, vec2 px) {
      vec3 baseFelt = renderFelt(uv, px);
      float rows = max(8.0, uParam.x);
      int pMod = max(2, int( floor(uParam.y + 0.5) ));
      float reveal = clamp(uParam.z, 0.0, 1.0);

      float topUv = 1.0 - uv.y;
      float topPad = 0.12;
      float botPad = 0.11;
      float ty = (topUv - topPad) / (1.0 - topPad - botPad);

      vec3 col = baseFelt;
      if (ty >= 0.0 && ty < 1.0) {
        float rf = floor(ty * rows);
        int r = int(rf);
        float cw = 0.84 / rows;
        float xStart = 0.5 - float(r + 1) * 0.5 * cw;
        float cf = (uv.x - xStart) / cw;
        int k = int(floor(cf));

        if (cf >= 0.0 && k >= 0 && k <= r && rf <= rows * reveal) {
          int rem = lucasMod(r, k, pMod);
          vec2 cellLocal = vec2(fract(cf), fract(ty * rows));
          float cellPx = cw * uRes.x;
          float bevelMask = smoothstep(3.0, 9.0, cellPx);
          float edge = min(min(cellLocal.x, 1.0 - cellLocal.x), min(cellLocal.y, 1.0 - cellLocal.y));
          float cellInner = mix(1.0, smoothstep(0.03, 0.18, edge), bevelMask);

          float hatch = sin((px.x + px.y * 0.75) * 0.75) * 0.5 + 0.5;
          if (rem == 0) {
            col = mix(baseFelt, baseFelt * 0.70, 0.65 * cellInner);
          } else {
            vec3 pCol = pascalPalette(rem) * mix(0.88, 1.08, hatch);
            float waveFront = exp(-abs(rf - rows * reveal) * 0.35);
            pCol += vec3(0.98, 0.90, 0.68) * waveFront * 0.25;
            col = mix(baseFelt * 0.68, pCol, 0.88 * cellInner);
          }
        }
      }

      vec2 edgePx = min(px, uRes - px);
      float frameFade = smoothstep(8.0, 22.0, min(edgePx.x, edgePx.y));
      return mix(baseFelt, col, frameFade);
    }

    // Mode 4: Exact Markov Probability Density River for Gambler's Ruin
    vec3 renderRuinWave(vec2 uv, vec2 px) {
      vec3 baseFelt = renderFelt(uv, px);
      float topUv = 1.0 - uv.y;
      // uBox = (x0, y0, x1, y1) in normalized top-down stage coords
      if (uv.x < uBox.x || uv.x > uBox.z || topUv < uBox.y || topUv > uBox.w) {
        return baseFelt;
      }

      float tx = (uv.x - uBox.x) / max(0.001, uBox.z - uBox.x);
      float ty = 1.0 - (topUv - uBox.y) / max(0.001, uBox.w - uBox.y); // 0 = Ruin $0, 1 = Goal $N

      vec4 sampleData = texture(uFieldTex, vec2(tx, ty));
      float dens = sampleData.r;
      float goalAbs = sampleData.g;
      float ruinAbs = sampleData.b;

      // Animated subtle drift streamlines along time axis
      float flow = fbm(vec2(tx * 7.0 - uTime * 0.35, ty * 6.0));
      float hatch = sin((px.x * 0.65 + px.y * 0.55) + flow * 4.0) * 0.5 + 0.5;

      // Color gradient from Oxblood ($0 ruin pull) through Emerald to Burnished Brass ($N goal)
      vec3 ruinCol = vec3(0.66, 0.21, 0.17);
      vec3 midCol  = vec3(0.20, 0.50, 0.37);
      vec3 goalCol = vec3(0.84, 0.68, 0.34);
      vec3 coreCol = vec3(0.95, 0.90, 0.76);

      vec3 tint = (ty < 0.5)
        ? mix(ruinCol, midCol, ty * 2.0)
        : mix(midCol, goalCol, (ty - 0.5) * 2.0);
      tint = mix(tint, coreCol, pow(dens, 2.2) * 0.65);
      tint *= mix(0.90, 1.08, hatch);

      // Quantized topographic probability contour isolines
      float bands = dens * 7.5;
      float iso = 1.0 - smoothstep(0.0, 0.11, abs(fract(bands) - 0.5));
      float activeMask = smoothstep(0.015, 0.09, dens);

      vec3 col = mix(baseFelt, tint, clamp(pow(dens, 0.72) * 0.92, 0.0, 0.92));
      col = mix(col, vec3(0.11, 0.09, 0.07), iso * activeMask * 0.55);
      col = mix(col, vec3(0.90, 0.80, 0.54), (1.0 - smoothstep(0.11, 0.20, abs(fract(bands) - 0.5))) * activeMask * 0.22);

      // Absorbing boundary reservoirs accumulating mass along top (Goal) and bottom (Ruin)
      float goalBand = smoothstep(1.0 - 0.055 * goalAbs - 0.008, 1.0, ty) * step(0.005, goalAbs);
      float ruinBand = (1.0 - smoothstep(0.0, 0.055 * ruinAbs + 0.008, ty)) * step(0.005, ruinAbs);
      col = mix(col, goalCol * mix(0.92, 1.1, hatch), goalBand * 0.85);
      col = mix(col, ruinCol * mix(0.92, 1.1, hatch), ruinBand * 0.85);

      return col;
    }

    void main() {
      vec2 px = vUv * uRes;
      vec3 col;
      if (uMode < 0.5) col = renderFelt(vUv, px);
      else if (uMode < 1.5) col = renderPopulation(vUv, px);
      else if (uMode < 2.5) col = renderBayes(vUv, px);
      else if (uMode < 3.5) col = renderPascalFractal(vUv, px);
      else col = renderRuinWave(vUv, px);
      fragColor = vec4(col, 1.0);
    }
  `;

  // 3. GPU Brass-Grain Sand Particle Shaders
  const SAND_VERT = `#version 300 es
    precision highp float;
    layout(location = 0) in vec2 aPos;   // normalized [0..1]
    layout(location = 1) in float aSize; // px
    layout(location = 2) in float aKind; // 0 = brass, 1 = oxblood, 2 = chalk
    uniform vec2 uRes;
    uniform float uDpr;
    out float vKind;
    out float vSeed;
    void main() {
      vec2 clip = aPos * 2.0 - 1.0;
      clip.y = -clip.y;
      gl_Position = vec4(clip, 0.0, 1.0);
      gl_PointSize = max(2.0, aSize * uDpr);
      vKind = aKind;
      vSeed = fract(sin(dot(aPos * 91.7, vec2(12.9898, 78.233))) * 43758.5453);
    }
  `;

  const SAND_FRAG = `#version 300 es
    precision highp float;
    in float vKind;
    in float vSeed;
    out vec4 fragColor;
    void main() {
      vec2 c = gl_PointCoord * 2.0 - 1.0;
      float r2 = dot(c, c);
      if (r2 > 1.0) discard;

      // Metallic sphere shading + engraved glint
      float z = sqrt(max(0.0, 1.0 - r2));
      vec3 n = normalize(vec3(c.x, -c.y, z));
      vec3 light = normalize(vec3(-0.4, 0.55, 0.73));
      float diff = max(0.0, dot(n, light));
      float spec = pow(max(0.0, dot(reflect(-light, n), vec3(0.0, 0.0, 1.0))), 14.0);

      vec3 baseBrass   = mix(vec3(0.56, 0.41, 0.16), vec3(0.86, 0.71, 0.39), diff);
      vec3 baseOxblood = mix(vec3(0.38, 0.11, 0.09), vec3(0.72, 0.25, 0.20), diff);
      vec3 baseChalk   = mix(vec3(0.65, 0.62, 0.54), vec3(0.95, 0.92, 0.84), diff);

      vec3 col = (vKind < 0.5) ? baseBrass : (vKind < 1.5 ? baseOxblood : baseChalk);
      col += vec3(1.0, 0.95, 0.80) * spec * (0.45 + 0.25 * vSeed);

      // Subtle engraved rim darkening
      float rim = smoothstep(0.65, 1.0, sqrt(r2));
      col *= mix(1.0, 0.55, rim);

      float alpha = smoothstep(1.0, 0.82, sqrt(r2));
      fragColor = vec4(col, alpha);
    }
  `;

  // 4. Ink-Bleed Chapter Dissolve Shader
  const INK_FRAG = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    uniform float uProgress; // 0 -> 1 -> 0
    uniform float uSeed;

    float hash(vec2 p) {
      p = fract(p * vec2(127.1, 311.7));
      p += dot(p, p + 19.19);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p *= 2.15;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      float n = fbm(vUv * 6.5 + vec2(uSeed, uSeed * 0.7));
      float radial = length((vUv - 0.5) * vec2(1.15, 0.9)) * 0.45;
      float mask = smoothstep(uProgress * 1.35 - 0.18, uProgress * 1.35 + 0.04, n + radial * 0.5);
      float inkAlpha = (1.0 - mask) * smoothstep(0.0, 0.12, uProgress);

      // Warm sepia-ink capillary rim
      float rim = smoothstep(0.0, 0.25, inkAlpha) * (1.0 - smoothstep(0.45, 0.85, inkAlpha));
      vec3 inkCol = mix(vec3(0.118, 0.102, 0.082), vec3(0.44, 0.21, 0.14), rim * 0.7);
      fragColor = vec4(inkCol, inkAlpha * 0.92);
    }
  `;

  /* ---------- WebGL2 Compiler Helpers ---------- */

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('Shader compile error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('Program link error:', gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  /* ---------- Main Stage Controller ---------- */

  const Stage = {
    hasWebGL2: false,
    paper: null,
    felt: null,
    ink: null,
    ctx2d: null,
    canvas2d: null,
    feltWrap: null,
    feltDom: null,
    width: 600,
    height: 318,
    mouse: { x: 0.5, y: 0.42 },
    mode: 'felt', // 'felt' | 'population' | 'bayes' | 'pascal' | 'ruin_wave'
    popData: { shares: [1, 0, 0, 0, 0, 0, 0, 0], colors: new Float32Array(24), count: 1 },
    shaderParam: [0, 0, 0, 0],
    shaderBox: [0.06, 0.09, 0.94, 0.88],
    // GPU sand particles buffer: [x, y, size, kind] * maxParticles
    maxParticles: 4000,
    particleData: new Float32Array(4000 * 4),
    particleCount: 0,
    onFrame: null,
    running: true,
    rafId: null,
    startTime: performance.now(),
    inkAnim: null,

    init() {
      this.feltWrap = document.getElementById('felt-wrap');
      this.feltDom = document.getElementById('felt-dom');
      this.canvas2d = document.getElementById('felt-2d');
      this.ctx2d = this.canvas2d.getContext('2d');

      const okPaper = this._initPaper();
      const okFelt = this._initFelt();
      const okInk = this._initInk();
      this.hasWebGL2 = !!(okPaper && okFelt && okInk);


      this.resize();
      window.addEventListener('resize', () => this.resize());

      this.feltWrap.addEventListener('pointermove', (e) => {
        const r = this.feltWrap.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          this.mouse.x = (e.clientX - r.left) / r.width;
          this.mouse.y = 1.0 - (e.clientY - r.top) / r.height;
        }
      });

      document.addEventListener('visibilitychange', () => {
        this.running = !document.hidden;
        if (this.running && !this.rafId) this._loop();
      });

      this._loop();
    },

    _initPaper() {
      const c = document.getElementById('paper-bg');
      const gl = c.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
      if (!gl) return false;
      const prog = createProgram(gl, QUAD_VERT, PAPER_FRAG);
      if (!prog) return false;
      this.paper = {
        canvas: c, gl, prog,
        vao: gl.createVertexArray(),
        uRes: gl.getUniformLocation(prog, 'uRes'),
        uTime: gl.getUniformLocation(prog, 'uTime')
      };
      return true;
    },

    _initFelt() {
      const c = document.getElementById('felt-gl');
      const gl = c.getContext('webgl2', { antialias: true, alpha: false });
      if (!gl) return false;
      const feltProg = createProgram(gl, QUAD_VERT, FELT_FRAG);
      const sandProg = createProgram(gl, SAND_VERT, SAND_FRAG);
      if (!feltProg || !sandProg) return false;

      const sandVao = gl.createVertexArray();
      const sandVbo = gl.createBuffer();
      gl.bindVertexArray(sandVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, sandVbo);
      gl.bufferData(gl.ARRAY_BUFFER, this.particleData.byteLength, gl.DYNAMIC_DRAW);
      // aPos (2), aSize (1), aKind (1) -> stride 16 bytes
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 8);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 16, 12);
      gl.bindVertexArray(null);

      const fieldTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, fieldTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 2, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(16));

      this.felt = {
        canvas: c, gl,
        feltProg, sandProg,
        quadVao: gl.createVertexArray(),
        sandVao, sandVbo, fieldTex,
        uRes: gl.getUniformLocation(feltProg, 'uRes'),
        uMouse: gl.getUniformLocation(feltProg, 'uMouse'),
        uTime: gl.getUniformLocation(feltProg, 'uTime'),
        uMode: gl.getUniformLocation(feltProg, 'uMode'),
        uShares: gl.getUniformLocation(feltProg, 'uShares'),
        uColors: gl.getUniformLocation(feltProg, 'uColors'),
        uCount: gl.getUniformLocation(feltProg, 'uCount'),
        uParam: gl.getUniformLocation(feltProg, 'uParam'),
        uBox: gl.getUniformLocation(feltProg, 'uBox'),
        uFieldTex: gl.getUniformLocation(feltProg, 'uFieldTex'),
        sRes: gl.getUniformLocation(sandProg, 'uRes'),
        sDpr: gl.getUniformLocation(sandProg, 'uDpr')
      };
      return true;
    },

    _initInk() {
      const c = document.getElementById('ink-bleed');
      const gl = c.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: false });
      if (!gl) return false;
      const prog = createProgram(gl, QUAD_VERT, INK_FRAG);
      if (!prog) return false;
      this.ink = {
        canvas: c, gl, prog,
        vao: gl.createVertexArray(),
        uProgress: gl.getUniformLocation(prog, 'uProgress'),
        uSeed: gl.getUniformLocation(prog, 'uSeed')
      };
      return true;
    },

    resize() {
      const dpr = MAX_DPR;

      // Paper background
      if (this.paper) {
        const pw = Math.floor(window.innerWidth * Math.min(dpr, 1.5));
        const ph = Math.floor(window.innerHeight * Math.min(dpr, 1.5));
        if (this.paper.canvas.width !== pw || this.paper.canvas.height !== ph) {
          this.paper.canvas.width = pw;
          this.paper.canvas.height = ph;
          this.paper.gl.viewport(0, 0, pw, ph);
        }
      }

      // Felt stage
      const rect = this.feltWrap.getBoundingClientRect();
      this.width = Math.max(200, Math.floor(rect.width));
      this.height = Math.max(180, Math.floor(rect.height));

      if (this.felt) {
        const fw = Math.floor(this.width * dpr);
        const fh = Math.floor(this.height * dpr);
        this.felt.canvas.width = fw;
        this.felt.canvas.height = fh;
        this.felt.gl.viewport(0, 0, fw, fh);
      }

      this.canvas2d.width = Math.floor(this.width * dpr);
      this.canvas2d.height = Math.floor(this.height * dpr);
      this.ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Ink transition canvas
      if (this.ink) {
        const sp = document.getElementById('ledger-spread').getBoundingClientRect();
        const iw = Math.max(1, Math.floor(sp.width * 0.75));
        const ih = Math.max(1, Math.floor(sp.height * 0.75));
        this.ink.canvas.width = iw;
        this.ink.canvas.height = ih;
        this.ink.gl.viewport(0, 0, iw, ih);
      }
    },

    setFeltHeight(cls) {
      this.feltWrap.classList.remove('tall', 'compact');
      if (cls) this.feltWrap.classList.add(cls);
      this.resize();
    },

    setMode(mode) {
      this.mode = mode;
    },

    setPopulation(shares, rgbColors) {
      const n = Math.min(8, shares.length);
      this.popData.count = n;
      for (let i = 0; i < 8; i++) {
        this.popData.shares[i] = i < n ? shares[i] : 0;
        const c = (i < n && rgbColors[i]) ? rgbColors[i] : [0.69, 0.54, 0.24];
        this.popData.colors[i * 3 + 0] = c[0];
        this.popData.colors[i * 3 + 1] = c[1];
        this.popData.colors[i * 3 + 2] = c[2];
      }
    },

    setShaderParam(x, y, z, w) {
      this.shaderParam[0] = x || 0;
      this.shaderParam[1] = y || 0;
      this.shaderParam[2] = z || 0;
      this.shaderParam[3] = w || 0;
    },

    setFieldTexture(tw, th, rgbaBytes, boxNorm) {
      if (boxNorm) this.shaderBox = boxNorm;
      if (!this.felt) return;
      const { gl, fieldTex } = this.felt;
      gl.bindTexture(gl.TEXTURE_2D, fieldTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgbaBytes);
    },

    setParticles(count) {
      this.particleCount = Math.min(count, this.maxParticles);
    },

    clearOverlay() {
      this.ctx2d.clearRect(0, 0, this.width, this.height);
      this.feltDom.innerHTML = '';
      this.particleCount = 0;
      this.mode = 'felt';
    },

    // Trigger organic GLSL ink-bleed wipe across spread
    playInkTransition(onSwap) {
      if (REDUCED_MOTION || !this.ink) {
        if (onSwap) onSwap();
        return;
      }
      const c = this.ink.canvas;
      c.classList.add('active');
      this.inkAnim = {
        start: performance.now(),
        duration: 380,
        swapped: false,
        seed: Math.random() * 50,
        onSwap
      };
    },

    _loop() {
      if (!this.running) {
        this.rafId = null;
        return;
      }
      const now = performance.now();
      const t = (now - this.startTime) * 0.001;

      // 1. Paper shader (gentle ambient drift, throttled subtly)
      if (this.paper) {
        const { gl, prog, vao, uRes, uTime, canvas } = this.paper;
        gl.useProgram(prog);
        gl.bindVertexArray(vao);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, REDUCED_MOTION ? 0 : t);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      // 2. Chapter per-frame hook (updates physics/particles + draws crisp 2D engraved layer)
      if (typeof this.onFrame === 'function') {
        this.onFrame(t, this.ctx2d, this.width, this.height);
      }

      // 3. Felt shader + GPU Brass-Grain Sand particles
      if (this.felt) {
        const f = this.felt;
        const gl = f.gl;
        gl.useProgram(f.feltProg);
        gl.bindVertexArray(f.quadVao);
        gl.uniform2f(f.uRes, f.canvas.width, f.canvas.height);
        gl.uniform2f(f.uMouse, this.mouse.x, this.mouse.y);
        gl.uniform1f(f.uTime, REDUCED_MOTION ? 0 : t);
        const modeMap = { felt: 0.0, population: 1.0, bayes: 2.0, pascal: 3.0, ruin_wave: 4.0 };
        gl.uniform1f(f.uMode, modeMap[this.mode] || 0.0);
        gl.uniform4fv(f.uParam, this.shaderParam);
        gl.uniform4fv(f.uBox, this.shaderBox);
        if (this.mode === 'population') {
          gl.uniform1fv(f.uShares, this.popData.shares);
          gl.uniform3fv(f.uColors, this.popData.colors);
          gl.uniform1i(f.uCount, this.popData.count);
        } else if (this.mode === 'ruin_wave') {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, f.fieldTex);
          gl.uniform1i(f.uFieldTex, 0);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        if (this.particleCount > 0) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.useProgram(f.sandProg);
          gl.bindVertexArray(f.sandVao);
          gl.bindBuffer(gl.ARRAY_BUFFER, f.sandVbo);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.particleData.subarray(0, this.particleCount * 4));
          gl.uniform2f(f.sRes, f.canvas.width, f.canvas.height);
          gl.uniform1f(f.sDpr, MAX_DPR);
          gl.drawArrays(gl.POINTS, 0, this.particleCount);
          gl.disable(gl.BLEND);
        }
      } else {
        // Fallback Canvas2D felt backdrop
        const ctx = this.ctx2d;
        ctx.save();
        ctx.globalCompositeOperation = 'destination-over';
        const g = ctx.createRadialGradient(
          this.width * 0.5, this.height * 0.42, 20,
          this.width * 0.5, this.height * 0.5, this.width * 0.7
        );
        g.addColorStop(0, '#276047');
        g.addColorStop(1, '#123124');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
      }

      // 4. Ink-Bleed Chapter Dissolve
      if (this.inkAnim && this.ink) {
        const el = now - this.inkAnim.start;
        const p = Math.min(1, el / this.inkAnim.duration);
        if (p >= 0.46 && !this.inkAnim.swapped) {
          this.inkAnim.swapped = true;
          if (this.inkAnim.onSwap) this.inkAnim.onSwap();
        }
        // Triangle wave: rise to ink veil, then bleed away
        const wave = p < 0.48 ? (p / 0.48) : (1.0 - (p - 0.48) / 0.52);
        const { gl, prog, vao, uProgress, uSeed, canvas } = this.ink;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(prog);
        gl.bindVertexArray(vao);
        gl.uniform1f(uProgress, Math.max(0, wave));
        gl.uniform1f(uSeed, this.inkAnim.seed);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        if (p >= 1) {
          canvas.classList.remove('active');
          gl.clear(gl.COLOR_BUFFER_BIT);
          this.inkAnim = null;
        }
      }

      this.rafId = requestAnimationFrame(() => this._loop());
    }
  };

  /* ---------- Shared Engraved Canvas2D Primitives ---------- */

  const coinImages = (() => {
    const load = (src) => {
      const img = new Image();
      img.src = src;
      return img;
    };
    return {
      H: load('../../assets/heads.png'),
      T: load('../../assets/tails.png')
    };
  })();

  const Engrave = {
    // 3D Coin with photographic penny faces (fallback to steel-engraved relief)
    coin(ctx, x, y, r, angleY, face, highlight) {
      const cosA = Math.cos(angleY);
      const scaleX = Math.max(0.12, Math.abs(cosA));
      const showingFace = cosA >= 0 ? face : (face === 'H' ? 'T' : 'H');
      const sprite = coinImages[showingFace];
      const hasSprite = sprite && sprite.complete && sprite.naturalWidth > 0;

      ctx.save();
      ctx.translate(x, y);

      // Soft cast shadow on felt
      ctx.fillStyle = 'rgba(7, 20, 14, 0.36)';
      ctx.beginPath();
      ctx.ellipse(3, 5, r * scaleX * 1.04, r * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();

      // Milled copper/brass rim thickness
      const rimShift = (1 - scaleX) * 5;
      ctx.fillStyle = hasSprite ? '#7A4628' : '#7A5E25';
      ctx.beginPath();
      ctx.ellipse(rimShift * (cosA >= 0 ? 1 : -1), 0, r * scaleX, r, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(scaleX, 1);

      if (hasSprite) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(sprite, -r, -r, r * 2, r * 2);
        ctx.restore();

        // Subtle rim ring (oxblood accent on heads to match ledger styling)
        ctx.strokeStyle = highlight ? 'rgba(140, 43, 35, 0.85)' : 'rgba(30, 27, 22, 0.45)';
        ctx.lineWidth = highlight ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
        return;
      }

      // Fallback: Coin face gradient (warm engraved brass vs aged pewter-cream)
      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
      if (showingFace === 'H') {
        grad.addColorStop(0, '#E8CA83');
        grad.addColorStop(0.65, '#B08A3E');
        grad.addColorStop(1, '#6E521C');
      } else {
        grad.addColorStop(0, '#E8E0CB');
        grad.addColorStop(0.65, '#B9AE93');
        grad.addColorStop(1, '#6B6352');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Engraved cross-hatching clipped inside coin
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(30, 27, 22, 0.18)';
      ctx.lineWidth = 0.8;
      for (let i = -r; i <= r; i += 4) {
        ctx.beginPath();
        ctx.moveTo(i, -r);
        ctx.lineTo(i + r * 0.6, r);
        ctx.stroke();
      }
      ctx.restore();

      // Inner engraved beaded ring
      ctx.strokeStyle = highlight ? '#8C2B23' : '#1E1B16';
      ctx.lineWidth = highlight ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([2, 2.5]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(30, 27, 22, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Relief glyph
      ctx.fillStyle = showingFace === 'H' ? '#1E1B16' : '#3B3429';
      ctx.font = `700 ${Math.round(r * 0.92)}px "Playfair Display SC", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(showingFace, 0, 1);

      ctx.restore();
    },

    // Steel-Engraved Polyhedral Die
    die(ctx, x, y, size, sides, value, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);

      // Cast shadow
      ctx.fillStyle = 'rgba(7, 20, 14, 0.38)';
      ctx.beginPath();
      ctx.roundRect(-size * 0.52 + 4, -size * 0.52 + 5, size * 1.04, size * 1.04, 6);
      ctx.fill();

      const drawPoly = (n, rad) => {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
      };

      const g = ctx.createLinearGradient(-size * 0.5, -size * 0.5, size * 0.5, size * 0.5);
      g.addColorStop(0, '#FBF6E8');
      g.addColorStop(0.65, '#E8DEC4');
      g.addColorStop(1, '#CBBCA0');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#1E1B16';
      ctx.lineWidth = 1.6;

      if (sides === 6) {
        ctx.beginPath();
        ctx.roundRect(-size * 0.5, -size * 0.5, size, size, size * 0.16);
        ctx.fill();
        ctx.stroke();
        // Inner bevel line
        ctx.strokeStyle = 'rgba(176, 138, 62, 0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-size * 0.41, -size * 0.41, size * 0.82, size * 0.82, size * 0.1);
        ctx.stroke();

        // Pips
        const o = size * 0.23;
        const pipMap = {
          1: [[0, 0]],
          2: [[-o, -o], [o, o]],
          3: [[-o, -o], [0, 0], [o, o]],
          4: [[-o, -o], [o, -o], [-o, o], [o, o]],
          5: [[-o, -o], [o, -o], [0, 0], [-o, o], [o, o]],
          6: [[-o, -o], [o, -o], [-o, 0], [o, 0], [-o, o], [o, o]]
        };
        const pips = pipMap[value] || [];
        ctx.fillStyle = value === 1 || value === 6 ? '#8C2B23' : '#1E1B16';
        for (const [px, py] of pips) {
          ctx.beginPath();
          ctx.arc(px, py, size * 0.085, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const polyN = sides === 4 ? 3 : sides === 8 ? 4 : sides === 10 ? 5 : sides === 12 ? 6 : 8;
        drawPoly(polyN, size * 0.58);
        ctx.fill();
        ctx.stroke();
        // Inner engraved facet lines
        ctx.strokeStyle = 'rgba(30, 27, 22, 0.25)';
        ctx.lineWidth = 0.9;
        drawPoly(polyN, size * 0.42);
        ctx.stroke();

        ctx.fillStyle = value === sides ? '#8C2B23' : '#1E1B16';
        ctx.font = `700 ${Math.round(size * 0.42)}px "Courier Prime", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(value), 0, sides === 4 ? size * 0.08 : 1);
      }

      ctx.restore();
    },

    // Engraved Playing Card with Flip Projection
    card(ctx, x, y, w, h, cardObj, flipT, label) {
      ctx.save();
      ctx.translate(x, y);
      const sx = Math.max(0.08, Math.abs(Math.cos((1 - flipT) * Math.PI * 0.5)));
      ctx.scale(sx, 1);

      // Shadow
      ctx.fillStyle = 'rgba(7, 20, 14, 0.42)';
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 3, -h / 2 + 4, w, h, 4);
      ctx.fill();

      if (!cardObj) {
        // Engraved back / empty slot
        ctx.fillStyle = 'rgba(20, 48, 35, 0.72)';
        ctx.strokeStyle = 'rgba(212, 178, 106, 0.55)';
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 4);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        if (label) {
          ctx.fillStyle = 'rgba(232, 226, 207, 0.55)';
          ctx.font = '600 9px "Courier Prime", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, 0, 0);
        }
        ctx.restore();
        return;
      }

      // Cream card face
      const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      g.addColorStop(0, '#FDF9EE');
      g.addColorStop(1, '#EAE0C8');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#1E1B16';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 4);
      ctx.fill();
      ctx.stroke();

      // Inner brass hairline frame
      ctx.strokeStyle = 'rgba(176, 138, 62, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);

      const isRed = cardObj.suit === 1 || cardObj.suit === 2;
      const suitSym = ['♠', '♥', '♦', '♣'][cardObj.suit];
      const rankSym = Odds.Poker ? Odds.Poker.RANKS[cardObj.rank] : cardObj.rank;
      const col = isRed ? '#8C2B23' : '#1E1B16';

      ctx.fillStyle = col;
      ctx.font = `700 ${Math.round(w * 0.27)}px "Courier Prime", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(rankSym, -w / 2 + 6, -h / 2 + 5);
      ctx.font = `${Math.round(w * 0.23)}px Georgia, serif`;
      ctx.fillText(suitSym, -w / 2 + 6, -h / 2 + 5 + w * 0.26);

      // Center large engraved suit
      ctx.font = `${Math.round(w * 0.54)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(suitSym, 0, 3);

      // Bottom-right mirrored corner
      ctx.save();
      ctx.rotate(Math.PI);
      ctx.font = `700 ${Math.round(w * 0.25)}px "Courier Prime", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(rankSym, -w / 2 + 6, -h / 2 + 5);
      ctx.restore();

      ctx.restore();
    },

    // Brass Needle Divergence Gauge (Total Variation Distance: theory vs empirical)
    divergenceGauge(ctx, x, y, r, tvDist) {
      ctx.save();
      ctx.translate(x, y);

      // Brass dial face
      ctx.fillStyle = 'rgba(20, 44, 32, 0.82)';
      ctx.strokeStyle = '#B08A3E';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tick marks
      ctx.strokeStyle = 'rgba(232, 226, 207, 0.55)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const a = Math.PI + (i / 4) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r - 5), Math.sin(a) * (r - 5));
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }

      // Needle (0 = left/converged, 0.3+ = right/divergent)
      const clamped = Math.min(1, tvDist / 0.25);
      const ang = Math.PI + clamped * Math.PI;
      ctx.strokeStyle = tvDist < 0.03 ? '#D4B26A' : '#C9493E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * (r - 6), Math.sin(ang) * (r - 6));
      ctx.stroke();

      ctx.fillStyle = '#D4B26A';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#E8E2CF';
      ctx.font = '600 9px "Courier Prime", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Δ ${(tvDist * 100).toFixed(1)}%`, 0, 12);

      ctx.restore();
    },

    // Theory Curve + Empirical Histogram Bars on the Felt
    distribution(ctx, box, theory, empirical, labels, highlightIdx) {
      const { x, y, w, h } = box;
      const n = theory.length;
      if (!n) return;

      const empTotal = empirical ? empirical.reduce((a, b) => a + b, 0) : 0;
      let maxP = 0.001;
      for (let i = 0; i < n; i++) {
        if (theory[i] > maxP) maxP = theory[i];
        if (empTotal > 0 && empirical[i] / empTotal > maxP) maxP = empirical[i] / empTotal;
      }
      maxP *= 1.15;

      const step = w / n;
      const barW = Math.max(2, step * 0.72);

      // Baseline rule
      ctx.strokeStyle = 'rgba(232, 226, 207, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.stroke();

      // Empirical brass bars (when samples exist)
      if (empTotal > 0) {
        for (let i = 0; i < n; i++) {
          const p = empirical[i] / empTotal;
          const bh = (p / maxP) * h;
          const bx = x + i * step + (step - barW) * 0.5;
          ctx.fillStyle = (i === highlightIdx)
            ? 'rgba(178, 62, 52, 0.82)'
            : 'rgba(176, 138, 62, 0.62)';
          ctx.fillRect(bx, y + h - bh, barW, bh);
          ctx.strokeStyle = 'rgba(232, 226, 207, 0.35)';
          ctx.lineWidth = 0.7;
          ctx.strokeRect(bx, y + h - bh, barW, bh);
        }
      } else {
        // Subtle theoretical ghost bars if no rolls yet
        for (let i = 0; i < n; i++) {
          const bh = (theory[i] / maxP) * h;
          const bx = x + i * step + (step - barW) * 0.5;
          ctx.fillStyle = (i === highlightIdx)
            ? 'rgba(178, 62, 52, 0.58)'
            : 'rgba(212, 178, 106, 0.25)';
          ctx.fillRect(bx, y + h - bh, barW, bh);
        }
      }

      // Theoretical chalk-ink curve
      ctx.strokeStyle = '#E8E2CF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const cx = x + (i + 0.5) * step;
        const cy = y + h - (theory[i] / maxP) * h;
        if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
      }
      ctx.stroke();

      // Nodes on curve
      if (n <= 28) {
        for (let i = 0; i < n; i++) {
          const cx = x + (i + 0.5) * step;
          const cy = y + h - (theory[i] / maxP) * h;
          ctx.fillStyle = (i === highlightIdx) ? '#C9493E' : '#D4B26A';
          ctx.beginPath();
          ctx.arc(cx, cy, i === highlightIdx ? 3.8 : 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Axis labels (smartly decimated so they never overlap)
      const labelStep = Math.max(1, Math.ceil(n / 14));
      ctx.fillStyle = 'rgba(232, 226, 207, 0.78)';
      ctx.font = '600 10px "Courier Prime", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let i = 0; i < n; i += labelStep) {
        const lbl = labels ? labels[i] : String(i);
        ctx.fillText(lbl, x + (i + 0.5) * step, y + h + 5);
      }
    }
  };

  Odds.Stage = Stage;
  Odds.Engrave = Engrave;
  Odds.REDUCED_MOTION = REDUCED_MOTION;
})(window.Odds);
