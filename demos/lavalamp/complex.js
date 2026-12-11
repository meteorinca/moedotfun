/* ============================================================================
 * Lava Lamp — Complex Mode (3D Analytic Raytracing + Volumetric Wax Raymarching)
 * Zero-dependency static WebGL2 / WebGL1 engine for moedotfun (GitHub Pages ready)
 *
 * Mathematical & Physical Architecture:
 *  1. 3D Rayleigh-Benard Convective Buoyancy ODE Simulation (10 sculptural masses):
 *     - Thermal conduction at heated base coil, convective heat loss at top meniscus
 *     - Hysteretic dwell/necking pinch-off from a breathing asymmetric bottom mound
 *     - Hydrodynamic oblate drag flattening on rising blobs & Laplace-scaled capillarity
 *       (radius-adaptive smooth-minimum k_i so pearl micro-droplets stay crisp near mounds)
 *  2. Exact Analytic Surface-of-Revolution Raytracing:
 *     - Classic hourglass Mathmos Astro silhouette: brushed aluminum frustum cap,
 *       C1-smooth conical + curved-belly borosilicate glass vessel, double-cone hourglass
 *       spun aluminum base, dark anodized plinth, and sub-pixel silhouette anti-aliasing
 *  3. Chromatic Volumetric Subsurface Scattering (SSS) & OKLab Perceptual Mixing:
 *     - Multi-tap downward bulb optical depth (tau_down) + view chord thickness (tau_view)
 *     - Index-matched fluid-to-wax limb optics (n_wax ~ 1.48 in n_fluid ~ 1.46 => creamy
 *       limb softening with zero artificial CG rim halo, plus isotropic diffusion in pearls)
 *     - Beer-Lambert dichromatic spectral shift (mint-aqua base -> orchid-pink bubble
 *       undersides -> velvety periwinkle-violet upper domes)
 *     - Total-Internal-Reflection (TIR) concave back-glass ghost reflections of bubbles
 *     - Advected 3D pinpoint sparkling micro-bubbles + seamless glowing top meniscus cushion
 *     - Anisotropic lathe-spun brushed aluminum BRDF + chroma-preserving filmic HDR tonemap
 * ============================================================================ */
(function () {
    'use strict';

    var NUM_BLOBS = 10;
    var Y_CAP_BOT = 0.680;
    var Y_COLLAR  = -0.135;

    // Curated dichromatic multi-hue themes in linear sRGB (interpolated & drifted in OKLab).
    // Each theme defines slow-drifting harmonic states so colors evolve organically over ~80-120s.
    // 'aurora' starts directly in the signature photographic Mint-Emerald + Orchid-Violet harmony.
    var THEMES = {
        aurora: {
            driftSpeed: 0.048,
            states: [
                {
                    // Exact photographic harmony: Mint-Emerald base -> Orchid-Pink underside -> Periwinkle-Violet dome
                    emit:     [0.16, 1.00, 0.58],
                    moundTop: [0.14, 0.58, 0.44],
                    midUnder: [0.96, 0.34, 1.00],
                    waxTop:   [0.24, 0.19, 0.48],
                    meniscus: [0.58, 0.24, 1.00],
                    fluidBot: [0.018, 0.008, 0.032],
                    fluidTop: [0.038, 0.008, 0.072],
                    roomRim:  [0.08, 0.20, 0.85]
                },
                {
                    // Harmonic 2: Biolume Aqua-Cyan base -> Magenta-Rose underside -> Deep Indigo-Periwinkle dome
                    emit:     [0.12, 0.92, 0.96],
                    moundTop: [0.14, 0.48, 0.68],
                    midUnder: [0.98, 0.28, 0.78],
                    waxTop:   [0.22, 0.20, 0.52],
                    meniscus: [0.52, 0.24, 0.96],
                    fluidBot: [0.012, 0.012, 0.036],
                    fluidTop: [0.034, 0.008, 0.078],
                    roomRim:  [0.10, 0.28, 0.86]
                },
                {
                    // Harmonic 3: Warm Amber-Coral base -> Orchid-Crimson underside -> Velvety Amethyst dome
                    emit:     [1.00, 0.54, 0.20],
                    moundTop: [0.80, 0.28, 0.42],
                    midUnder: [0.94, 0.26, 0.86],
                    waxTop:   [0.30, 0.17, 0.46],
                    meniscus: [0.66, 0.22, 0.90],
                    fluidBot: [0.032, 0.008, 0.026],
                    fluidTop: [0.036, 0.007, 0.068],
                    roomRim:  [0.18, 0.16, 0.74]
                },
                {
                    // Harmonic 4: Seafoam-Lime base -> Lavender-Orchid underside -> Royal Violet-Blue dome
                    emit:     [0.28, 1.00, 0.48],
                    moundTop: [0.16, 0.60, 0.50],
                    midUnder: [0.80, 0.40, 1.00],
                    waxTop:   [0.24, 0.22, 0.52],
                    meniscus: [0.54, 0.30, 1.00],
                    fluidBot: [0.015, 0.012, 0.030],
                    fluidTop: [0.035, 0.009, 0.075],
                    roomRim:  [0.08, 0.22, 0.82]
                }
            ]
        },
        classic: {
            driftSpeed: 0.040,
            states: [
                {
                    emit:     [1.00, 0.34, 0.06],
                    moundTop: [0.86, 0.11, 0.18],
                    midUnder: [1.00, 0.16, 0.32],
                    waxTop:   [0.36, 0.06, 0.22],
                    meniscus: [0.72, 0.12, 0.52],
                    fluidBot: [0.036, 0.005, 0.018],
                    fluidTop: [0.028, 0.005, 0.072],
                    roomRim:  [0.24, 0.07, 0.56]
                },
                {
                    emit:     [1.00, 0.50, 0.10],
                    moundTop: [0.90, 0.18, 0.16],
                    midUnder: [0.96, 0.20, 0.48],
                    waxTop:   [0.32, 0.08, 0.30],
                    meniscus: [0.60, 0.14, 0.70],
                    fluidBot: [0.034, 0.007, 0.024],
                    fluidTop: [0.024, 0.007, 0.082],
                    roomRim:  [0.18, 0.10, 0.66]
                }
            ]
        },
        ocean: {
            driftSpeed: 0.042,
            states: [
                {
                    emit:     [0.14, 0.98, 0.92],
                    moundTop: [0.06, 0.58, 0.76],
                    midUnder: [0.14, 0.78, 1.00],
                    waxTop:   [0.08, 0.22, 0.48],
                    meniscus: [0.18, 0.56, 0.98],
                    fluidBot: [0.005, 0.022, 0.042],
                    fluidTop: [0.005, 0.012, 0.056],
                    roomRim:  [0.05, 0.32, 0.78]
                },
                {
                    emit:     [0.24, 1.00, 0.72],
                    moundTop: [0.08, 0.64, 0.66],
                    midUnder: [0.28, 0.62, 1.00],
                    waxTop:   [0.12, 0.20, 0.52],
                    meniscus: [0.32, 0.46, 1.00],
                    fluidBot: [0.006, 0.024, 0.038],
                    fluidTop: [0.009, 0.010, 0.066],
                    roomRim:  [0.09, 0.28, 0.82]
                }
            ]
        },
        solar: {
            driftSpeed: 0.042,
            states: [
                {
                    emit:     [1.00, 0.74, 0.14],
                    moundTop: [0.94, 0.38, 0.10],
                    midUnder: [1.00, 0.42, 0.24],
                    waxTop:   [0.42, 0.13, 0.34],
                    meniscus: [0.82, 0.28, 0.68],
                    fluidBot: [0.040, 0.012, 0.010],
                    fluidTop: [0.038, 0.006, 0.066],
                    roomRim:  [0.34, 0.12, 0.56]
                },
                {
                    emit:     [1.00, 0.58, 0.18],
                    moundTop: [0.90, 0.30, 0.22],
                    midUnder: [0.98, 0.32, 0.50],
                    waxTop:   [0.36, 0.14, 0.42],
                    meniscus: [0.70, 0.24, 0.84],
                    fluidBot: [0.035, 0.010, 0.020],
                    fluidTop: [0.032, 0.007, 0.074],
                    roomRim:  [0.26, 0.14, 0.66]
                }
            ]
        },
        emerald: {
            driftSpeed: 0.042,
            states: [
                {
                    emit:     [0.30, 1.00, 0.42],
                    moundTop: [0.10, 0.64, 0.36],
                    midUnder: [0.18, 0.94, 0.58],
                    waxTop:   [0.08, 0.28, 0.28],
                    meniscus: [0.20, 0.76, 0.58],
                    fluidBot: [0.004, 0.026, 0.014],
                    fluidTop: [0.004, 0.016, 0.026],
                    roomRim:  [0.06, 0.40, 0.36]
                },
                {
                    emit:     [0.48, 1.00, 0.30],
                    moundTop: [0.14, 0.66, 0.46],
                    midUnder: [0.16, 0.84, 0.74],
                    waxTop:   [0.10, 0.28, 0.38],
                    meniscus: [0.22, 0.68, 0.74],
                    fluidBot: [0.006, 0.026, 0.018],
                    fluidTop: [0.006, 0.015, 0.038],
                    roomRim:  [0.07, 0.34, 0.52]
                }
            ]
        },
        neon: {
            driftSpeed: 0.045,
            states: [
                {
                    emit:     [1.00, 0.24, 0.68],
                    moundTop: [0.76, 0.16, 0.74],
                    midUnder: [0.98, 0.30, 0.94],
                    waxTop:   [0.24, 0.14, 0.52],
                    meniscus: [0.72, 0.22, 1.00],
                    fluidBot: [0.035, 0.005, 0.038],
                    fluidTop: [0.028, 0.005, 0.074],
                    roomRim:  [0.22, 0.12, 0.82]
                },
                {
                    emit:     [0.46, 0.30, 1.00],
                    moundTop: [0.62, 0.20, 0.88],
                    midUnder: [1.00, 0.26, 0.74],
                    waxTop:   [0.28, 0.13, 0.46],
                    meniscus: [0.84, 0.22, 0.90],
                    fluidBot: [0.022, 0.006, 0.044],
                    fluidTop: [0.032, 0.005, 0.064],
                    roomRim:  [0.32, 0.10, 0.76]
                }
            ]
        },
        sunset: {
            driftSpeed: 0.042,
            states: [
                {
                    emit:     [1.00, 0.64, 0.34],
                    moundTop: [0.92, 0.34, 0.42],
                    midUnder: [0.98, 0.34, 0.62],
                    waxTop:   [0.28, 0.14, 0.42],
                    meniscus: [0.68, 0.24, 0.68],
                    fluidBot: [0.036, 0.010, 0.022],
                    fluidTop: [0.024, 0.008, 0.062],
                    roomRim:  [0.30, 0.14, 0.58]
                },
                {
                    emit:     [1.00, 0.48, 0.30],
                    moundTop: [0.86, 0.26, 0.52],
                    midUnder: [0.88, 0.36, 0.82],
                    waxTop:   [0.24, 0.16, 0.48],
                    meniscus: [0.56, 0.26, 0.84],
                    fluidBot: [0.032, 0.008, 0.028],
                    fluidTop: [0.020, 0.009, 0.070],
                    roomRim:  [0.22, 0.16, 0.66]
                }
            ]
        },
        arctic: {
            driftSpeed: 0.044,
            states: [
                {
                    emit:     [0.58, 0.98, 1.00],
                    moundTop: [0.24, 0.66, 0.88],
                    midUnder: [0.46, 0.74, 1.00],
                    waxTop:   [0.14, 0.24, 0.52],
                    meniscus: [0.38, 0.66, 1.00],
                    fluidBot: [0.008, 0.020, 0.040],
                    fluidTop: [0.006, 0.012, 0.056],
                    roomRim:  [0.14, 0.42, 0.88]
                },
                {
                    emit:     [0.44, 0.90, 1.00],
                    moundTop: [0.28, 0.54, 0.86],
                    midUnder: [0.60, 0.64, 1.00],
                    waxTop:   [0.18, 0.22, 0.56],
                    meniscus: [0.50, 0.56, 1.00],
                    fluidBot: [0.010, 0.018, 0.044],
                    fluidTop: [0.010, 0.010, 0.064],
                    roomRim:  [0.20, 0.36, 0.90]
                }
            ]
        },
        obsidian: {
            driftSpeed: 0.038,
            states: [
                {
                    emit:     [1.00, 0.54, 0.12],
                    moundTop: [0.76, 0.22, 0.06],
                    midUnder: [0.92, 0.28, 0.10],
                    waxTop:   [0.24, 0.07, 0.06],
                    meniscus: [0.58, 0.16, 0.08],
                    fluidBot: [0.024, 0.006, 0.004],
                    fluidTop: [0.010, 0.004, 0.005],
                    roomRim:  [0.34, 0.10, 0.04]
                },
                {
                    emit:     [1.00, 0.40, 0.10],
                    moundTop: [0.72, 0.16, 0.10],
                    midUnder: [0.88, 0.20, 0.16],
                    waxTop:   [0.22, 0.06, 0.09],
                    meniscus: [0.54, 0.12, 0.14],
                    fluidBot: [0.022, 0.005, 0.006],
                    fluidTop: [0.012, 0.004, 0.008],
                    roomRim:  [0.30, 0.08, 0.08]
                }
            ]
        },
        sakura: {
            driftSpeed: 0.044,
            states: [
                {
                    emit:     [1.00, 0.72, 0.82],
                    moundTop: [0.88, 0.44, 0.62],
                    midUnder: [0.98, 0.54, 0.78],
                    waxTop:   [0.36, 0.22, 0.44],
                    meniscus: [0.82, 0.44, 0.76],
                    fluidBot: [0.030, 0.010, 0.026],
                    fluidTop: [0.026, 0.008, 0.048],
                    roomRim:  [0.42, 0.22, 0.56]
                },
                {
                    emit:     [1.00, 0.64, 0.72],
                    moundTop: [0.82, 0.40, 0.68],
                    midUnder: [0.92, 0.52, 0.90],
                    waxTop:   [0.32, 0.22, 0.48],
                    meniscus: [0.74, 0.42, 0.86],
                    fluidBot: [0.026, 0.009, 0.030],
                    fluidTop: [0.024, 0.009, 0.054],
                    roomRim:  [0.36, 0.24, 0.64]
                }
            ]
        }
    };

    // Perceptual OKLab color conversion on CPU for silky theme cross-dissolves
    function linearToOklab(c) {
        var r = Math.max(0, c[0]), g = Math.max(0, c[1]), b = Math.max(0, c[2]);
        var l = Math.cbrt(Math.max(1e-7, 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b));
        var m = Math.cbrt(Math.max(1e-7, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b));
        var s = Math.cbrt(Math.max(1e-7, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b));
        return [
            0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
        ];
    }

    function oklabToLinear(lab) {
        var L = lab[0], a = lab[1], b = lab[2];
        var l_ = L + 0.3963377774 * a + 0.2158037573 * b;
        var m_ = L - 0.1055613458 * a - 0.0638541728 * b;
        var s_ = L - 0.0894841775 * a - 1.2914855480 * b;
        var l = l_ * l_ * l_;
        var m = m_ * m_ * m_;
        var s = s_ * s_ * s_;
        return [
            Math.max(0.0, +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
            Math.max(0.0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
            Math.max(0.0, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
        ];
    }

    function mixOklabLinear(cA, cB, t) {
        var labA = linearToOklab(cA);
        var labB = linearToOklab(cB);
        return oklabToLinear([
            labA[0] + (labB[0] - labA[0]) * t,
            labA[1] + (labB[1] - labA[1]) * t,
            labA[2] + (labB[2] - labA[2]) * t
        ]);
    }

    function glassOuterRadius(y) {
        var u = Math.max(0.0, Math.min(1.0, (0.680 - y) / 0.815));
        var w = Math.max(0.0, (u - 0.77) / 0.23);
        return 0.123 + 0.168 * u - 0.068 * w * w;
    }

    // ------------------------------------------------------------------------
    // GLSL Shaders (100% ANGLE/D3D11/Metal NaN-safe WebGL2 + WebGL1 compatible)
    // ------------------------------------------------------------------------
    var VERT_300 = [
        '#version 300 es',
        'in vec2 aPos;',
        'out vec2 vUv;',
        'void main() {',
        '    vUv = aPos * 0.5 + 0.5;',
        '    gl_Position = vec4(aPos, 0.0, 1.0);',
        '}'
    ].join('\n');

    var VERT_100 = [
        'attribute vec2 aPos;',
        'varying vec2 vUv;',
        'void main() {',
        '    vUv = aPos * 0.5 + 0.5;',
        '    gl_Position = vec4(aPos, 0.0, 1.0);',
        '}'
    ].join('\n');

    var FRAG_BODY = [
        'uniform vec2 uRes;',
        'uniform float uTime;',
        'uniform float uHeat;',
        'uniform vec2 uCamRot;',
        'uniform vec2 uTilt;',
        'uniform float uSlosh;',
        'uniform float uFullscreen;',
        '',
        'uniform vec3 uColEmit;',
        'uniform vec3 uColMoundTop;',
        'uniform vec3 uColMidUnder;',
        'uniform vec3 uColWaxTop;',
        'uniform vec3 uColMeniscus;',
        'uniform vec3 uColFluidBot;',
        'uniform vec3 uColFluidTop;',
        'uniform vec3 uColRoomRim;',
        '',
        'uniform vec4 uBlobs[10];',     // xyz = position, w = radius
        'uniform vec4 uBlobMeta[10];',  // x = invScaleY, y = temperature, z = sminK, w = phase
        '',
        'const float Y_CAP_TOP =  0.852;',
        'const float Y_CAP_BOT =  0.680;',
        'const float Y_COLLAR  = -0.135;',
        'const float Y_WAIST   = -0.452;',
        'const float Y_FOOT    = -0.832;',
        'const float Y_PLINTH  = -0.892;',
        '',
        'float sqr(float x) { return x * x; }',
        '',
        '// Perceptual OKLab conversions in shader for creamy non-muddy subsurface color mixing',
        'vec3 rgbToOklab(vec3 c) {',
        '    c = max(c, vec3(0.0));',
        '    float l = pow(max(1e-7, 0.41222147 * c.r + 0.53633254 * c.g + 0.05144599 * c.b), 1.0 / 3.0);',
        '    float m = pow(max(1e-7, 0.21190350 * c.r + 0.68069955 * c.g + 0.10739696 * c.b), 1.0 / 3.0);',
        '    float s = pow(max(1e-7, 0.08830246 * c.r + 0.28171884 * c.g + 0.62997870 * c.b), 1.0 / 3.0);',
        '    return vec3(',
        '        0.21045426 * l + 0.79361779 * m - 0.00407205 * s,',
        '        1.97799850 * l - 2.42859221 * m + 0.45059371 * s,',
        '        0.02590404 * l + 0.78277177 * m - 0.80867577 * s',
        '    );',
        '}',
        '',
        'vec3 oklabToRgb(vec3 lab) {',
        '    float l_ = lab.x + 0.39633778 * lab.y + 0.21580376 * lab.z;',
        '    float m_ = lab.x - 0.10556135 * lab.y - 0.06385417 * lab.z;',
        '    float s_ = lab.x - 0.08948418 * lab.y - 1.29148555 * lab.z;',
        '    float l = l_ * l_ * l_;',
        '    float m = m_ * m_ * m_;',
        '    float s = s_ * s_ * s_;',
        '    return max(vec3(0.0), vec3(',
        '         4.07674166 * l - 3.30771159 * m + 0.23096993 * s,',
        '        -1.26843800 * l + 2.60975740 * m - 0.34131940 * s,',
        '        -0.00419609 * l - 0.70341861 * m + 1.70761470 * s',
        '    ));',
        '}',
        '',
        'vec3 mixOklab(vec3 a, vec3 b, float t) {',
        '    return oklabToRgb(mix(rgbToOklab(a), rgbToOklab(b), clamp(t, 0.0, 1.0)));',
        '}',
        '',
        'float hash12(vec2 p) {',
        '    vec3 p3 = fract(vec3(p.xyx) * 0.1031);',
        '    p3 += dot(p3, p3.yzx + 33.33);',
        '    return fract((p3.x + p3.y) * p3.z);',
        '}',
        '',
        'vec3 hash33(vec3 p3) {',
        '    p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));',
        '    p3 += dot(p3, p3.yxz + 33.33);',
        '    return fract((p3.xxy + p3.yxx) * p3.zyx);',
        '}',
        '',
        'float noise3(vec3 x) {',
        '    vec3 i = floor(x);',
        '    vec3 f = fract(x);',
        '    f = f * f * (3.0 - 2.0 * f);',
        '    vec3 n000 = hash33(i + vec3(0.0, 0.0, 0.0));',
        '    vec3 n100 = hash33(i + vec3(1.0, 0.0, 0.0));',
        '    vec3 n010 = hash33(i + vec3(0.0, 1.0, 0.0));',
        '    vec3 n110 = hash33(i + vec3(1.0, 1.0, 0.0));',
        '    vec3 n001 = hash33(i + vec3(0.0, 0.0, 1.0));',
        '    vec3 n101 = hash33(i + vec3(1.0, 0.0, 1.0));',
        '    vec3 n011 = hash33(i + vec3(0.0, 1.0, 1.0));',
        '    vec3 n111 = hash33(i + vec3(1.0, 1.0, 1.0));',
        '    float nx00 = mix(n000.x, n100.x, f.x);',
        '    float nx10 = mix(n010.x, n110.x, f.x);',
        '    float nx01 = mix(n001.x, n101.x, f.x);',
        '    float nx11 = mix(n011.x, n111.x, f.x);',
        '    return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);',
        '}',
        '',
        '// C1-smooth conical + curved lower belly borosilicate glass profile',
        'float glassRadius(float y) {',
        '    float u = clamp((Y_CAP_BOT - y) / (Y_CAP_BOT - Y_COLLAR), 0.0, 1.0);',
        '    float w = max(0.0, (u - 0.77) / 0.23);',
        '    return 0.123 + 0.168 * u - 0.068 * w * w;',
        '}',
        '',
        'float glassRadiusDeriv(float y) {',
        '    float u = clamp((Y_CAP_BOT - y) / (Y_CAP_BOT - Y_COLLAR), 0.0, 1.0);',
        '    float w = max(0.0, (u - 0.77) / 0.23);',
        '    float dRdu = 0.168 - (2.0 * 0.068 / 0.23) * w;',
        '    return -dRdu / (Y_CAP_BOT - Y_COLLAR);',
        '}',
        '',
        '// Exact ray-frustum intersection: returns vec3(tFront, tBack, minRadialSignedDist)',
        'vec3 intersectFrustum(vec3 ro, vec3 rd, float y0, float r0, float y1, float r1) {',
        '    float k = (r1 - r0) / (y1 - y0);',
        '    float R0 = r0 + k * (ro.y - y0);',
        '    float A = rd.x * rd.x + rd.z * rd.z - k * k * rd.y * rd.y;',
        '    float B = ro.x * rd.x + ro.z * rd.z - R0 * k * rd.y;',
        '    float C = ro.x * ro.x + ro.z * ro.z - R0 * R0;',
        '',
        '    float tY0 = (abs(rd.y) > 1e-6) ? (y0 - ro.y) / rd.y : -1e5;',
        '    float tY1 = (abs(rd.y) > 1e-6) ? (y1 - ro.y) / rd.y :  1e5;',
        '    float tLo = max(0.0, min(tY0, tY1));',
        '    float tHi = max(tY0, tY1);',
        '    float minDist = 1e5;',
        '    if (tHi > tLo) {',
        '        float tAxis = clamp(-(ro.x * rd.x + ro.z * rd.z) / max(1e-6, rd.x * rd.x + rd.z * rd.z), tLo, tHi);',
        '        vec3 pA = ro + rd * tAxis;',
        '        float rA = r0 + k * (pA.y - y0);',
        '        minDist = length(pA.xz) - rA;',
        '    }',
        '',
        '    float disc = B * B - A * C;',
        '    if (disc < 0.0 || abs(A) < 1e-7) return vec3(1e5, 1e5, minDist);',
        '    float sq = sqrt(disc);',
        '    float t1 = (-B - sq) / A;',
        '    float t2 = (-B + sq) / A;',
        '    if (t1 > t2) { float tmp = t1; t1 = t2; t2 = tmp; }',
        '    float yHit1 = ro.y + rd.y * t1;',
        '    float yHit2 = ro.y + rd.y * t2;',
        '    float tf = (t1 > 0.0 && yHit1 >= y0 && yHit1 <= y1) ? t1 : 1e5;',
        '    float tb = (t2 > 0.0 && yHit2 >= y0 && yHit2 <= y1) ? t2 : 1e5;',
        '    return vec3(tf, tb, minDist);',
        '}',
        '',
        'float intersectDisk(vec3 ro, vec3 rd, float yPlane, float rMax) {',
        '    if (abs(rd.y) < 1e-6) return 1e5;',
        '    float t = (yPlane - ro.y) / rd.y;',
        '    if (t <= 0.0) return 1e5;',
        '    vec2 xz = ro.xz + rd.xz * t;',
        '    return (dot(xz, xz) <= rMax * rMax) ? t : 1e5;',
        '}',
        '',
        'vec3 intersectGlass(vec3 ro, vec3 rd) {',
        '    float a = dot(rd.xz, rd.xz);',
        '    float b = dot(ro.xz, rd.xz);',
        '    float c = dot(ro.xz, ro.xz) - 0.265 * 0.265;',
        '    float disc = b * b - a * c;',
        '    if (disc < 0.0 || a < 1e-7) return vec3(1e5, 1e5, 1e5);',
        '    float sq = sqrt(disc);',
        '    float t0 = max(0.0, (-b - sq) / a);',
        '    float t1 = (-b + sq) / a;',
        '    if (abs(rd.y) > 1e-6) {',
        '        float tyA = (Y_COLLAR - ro.y) / rd.y;',
        '        float tyB = (Y_CAP_BOT - ro.y) / rd.y;',
        '        t0 = max(t0, min(tyA, tyB));',
        '        t1 = min(t1, max(tyA, tyB));',
        '    } else if (ro.y < Y_COLLAR || ro.y > Y_CAP_BOT) {',
        '        return vec3(1e5, 1e5, 1e5);',
        '    }',
        '    if (t1 <= t0) return vec3(1e5, 1e5, 1e5);',
        '',
        '    float tMin = 0.5 * (t0 + t1);',
        '    float gMin = 1e5;',
        '    for (int i = 0; i <= 6; i++) {',
        '        float t = mix(t0, t1, float(i) / 6.0);',
        '        vec3 p = ro + rd * t;',
        '        float g = length(p.xz) - glassRadius(p.y);',
        '        if (g < gMin) { gMin = g; tMin = t; }',
        '    }',
        '    float dt = (t1 - t0) / 6.0;',
        '    float tL = max(t0, tMin - dt);',
        '    float tR = min(t1, tMin + dt);',
        '    for (int i = 0; i < 5; i++) {',
        '        float m1 = mix(tL, tR, 0.381966);',
        '        float m2 = mix(tL, tR, 0.618034);',
        '        vec3 p1 = ro + rd * m1;',
        '        vec3 p2 = ro + rd * m2;',
        '        float g1 = length(p1.xz) - glassRadius(p1.y);',
        '        float g2 = length(p2.xz) - glassRadius(p2.y);',
        '        if (g1 < g2) { tR = m2; gMin = min(gMin, g1); tMin = m1; }',
        '        else         { tL = m1; gMin = min(gMin, g2); tMin = m2; }',
        '    }',
        '    if (gMin > 0.0) return vec3(1e5, 1e5, gMin);',
        '',
        '    float a0 = t0, b0 = tMin;',
        '    vec3 pA0 = ro + rd * a0;',
        '    float gA0 = length(pA0.xz) - glassRadius(pA0.y);',
        '    float tEnter = a0;',
        '    if (gA0 > 0.0) {',
        '        for (int i = 0; i < 7; i++) {',
        '            float mid = 0.5 * (a0 + b0);',
        '            vec3 pm = ro + rd * mid;',
        '            float gm = length(pm.xz) - glassRadius(pm.y);',
        '            if (gm > 0.0) a0 = mid; else b0 = mid;',
        '        }',
        '        tEnter = 0.5 * (a0 + b0);',
        '    }',
        '',
        '    float a1 = tMin, b1 = t1;',
        '    vec3 pB1 = ro + rd * b1;',
        '    float gB1 = length(pB1.xz) - glassRadius(pB1.y);',
        '    float tExit = b1;',
        '    if (gB1 > 0.0) {',
        '        for (int i = 0; i < 7; i++) {',
        '            float mid = 0.5 * (a1 + b1);',
        '            vec3 pm = ro + rd * mid;',
        '            float gm = length(pm.xz) - glassRadius(pm.y);',
        '            if (gm < 0.0) a1 = mid; else b1 = mid;',
        '        }',
        '        tExit = 0.5 * (a1 + b1);',
        '    }',
        '    return vec3(tEnter, tExit, gMin);',
        '}',
        '',
        '// 3D Wax Smooth-Metaball SDF returning vec2(signedDistance, blendedTemperature)',
        '// Radius-adaptive Laplace smooth-minimum keeps tiny pearl droplets crisp near large blobs.',
        'vec2 evalWax(vec3 p) {',
        '    float d = 1e4;',
        '    float temp = 0.5;',
        '    for (int i = 0; i < 10; i++) {',
        '        vec4 b = uBlobs[i];',
        '        vec4 m = uBlobMeta[i];',
        '        vec3 q = p - b.xyz;',
        '        float wobAmp = smoothstep(0.025, 0.085, b.w) * 0.0035;',
        '        float wob = sin(q.y * 24.0 + m.w) * cos(q.x * 20.0 - m.w * 0.7) * wobAmp;',
        '        q.x += q.y * uSlosh * 0.22;',
        '        vec3 qe = vec3(q.x, q.y * m.x, q.z);',
        '        float lenQ = length(qe);',
        '        float scaleCorr = 1.0 / max(1.0, m.x);',
        '        float di = (lenQ - b.w) * scaleCorr + wob;',
        '        float k = m.z;',
        '        float h = clamp(0.5 + 0.5 * (di - d) / k, 0.0, 1.0);',
        '        d = mix(di, d, h) - k * h * (1.0 - h);',
        '        temp = mix(m.y, temp, h);',
        '    }',
        '    return vec2(d, temp);',
        '}',
        '',
        'float evalWaxDist(vec3 p) {',
        '    return evalWax(p).x;',
        '}',
        '',
        'vec3 calcWaxNormal(vec3 p) {',
        '    const float e = 0.0014;',
        '    vec2 k = vec2(1.0, -1.0);',
        '    vec3 n = normalize(',
        '        k.xyy * evalWaxDist(p + k.xyy * e) +',
        '        k.yyx * evalWaxDist(p + k.yyx * e) +',
        '        k.yxy * evalWaxDist(p + k.yxy * e) +',
        '        k.xxx * evalWaxDist(p + k.xxx * e)',
        '    );',
        '    float n1 = noise3(p * 36.0 + vec3(0.0, -uTime * 0.05, 0.0));',
        '    float n2 = noise3(p * 74.0 + vec3(4.1, -uTime * 0.08, 2.7));',
        '    vec3 micro = vec3(n1 - 0.5, n2 - 0.5, (n1 + n2) * 0.5 - 0.5);',
        '    return normalize(n + micro * 0.026);',
        '}',
        '',
        '// High-contrast dark-room Spun Brushed Aluminum Anisotropic BRDF',
        'vec3 shadeBrushedAluminum(vec3 p, vec3 n, vec3 v, float partId, float pxSize) {',
        '    float hLen = length(n.xz);',
        '    vec3 tTheta = (hLen > 1e-4) ? vec3(-n.z / hLen, 0.0, n.x / hLen) : vec3(1.0, 0.0, 0.0);',
        '    vec3 tGen   = normalize(cross(n, tTheta));',
        '',
        '    float grainFade = 1.0 - smoothstep(0.0015, 0.009, pxSize);',
        '    float groove = (sin(p.y * 1150.0 + noise3(p * 20.0) * 3.0) * 0.5 +',
        '                    sin(p.y * 2600.0) * 0.25) * grainFade;',
        '    vec3 nMetal = normalize(n + tGen * (groove * 0.026));',
        '',
        '    float NoV = max(0.02, dot(nMetal, v));',
        '    vec3 F0 = vec3(0.76, 0.77, 0.80);',
        '',
        '    // Studio vertical anisotropic sheen down left-center + moody dark edge falloff',
        '    float azim = (dot(nMetal.xz, nMetal.xz) > 1e-6) ? atan(nMetal.x, nMetal.z) : 0.0;',
        '    float ridgeMain   = exp(-sqr((azim + 0.36) / 0.28)) * 0.62;',
        '    float ridgeSoft   = exp(-sqr((azim + 0.22) / 0.68)) * 0.16;',
        '    float rightSubtle = exp(-sqr((azim - 0.95) / 0.55)) * 0.045;',
        '',
        '    vec3 lKey = normalize(vec3(-0.34, 0.22, 0.91));',
        '    vec3 hKey = normalize(lKey + v);',
        '    float NoL = max(0.0, dot(nMetal, lKey));',
        '    float NoH = max(0.0, dot(nMetal, hKey));',
        '    float ToH = dot(tTheta, hKey);',
        '    float BoH = dot(tGen, hKey);',
        '    float anisoExp = -((ToH * ToH) / (0.30 * 0.30) + (BoH * BoH) / (0.09 * 0.09)) / max(0.04, NoH * NoH);',
        '    float specKey = exp(anisoExp) * NoL * 0.52;',
        '',
        '    float edgeDarken = pow(NoV, 0.65);',
        '    vec3 col = F0 * ((0.006 + ridgeMain + ridgeSoft + rightSubtle + specKey) * edgeDarken);',
        '',
        '    float leftRim = ((-nMetal.x > 0.0) ? pow(max(1e-5, -nMetal.x), 2.8) : 0.0) * pow(max(1e-5, 1.0 - NoV), 1.3);',
        '    col += uColRoomRim * (leftRim * 0.045);',
        '',
        '    if (partId < 0.5) {',
        '        float capLip = exp(-max(0.0, p.y - Y_CAP_BOT) * 42.0);',
        '        col += uColMeniscus * (capLip * 0.16);',
        '    } else if (partId < 1.5) {',
        '        float collarRim = exp(-max(0.0, Y_COLLAR - p.y) * 75.0);',
        '        col += uColEmit * (collarRim * (0.22 + 0.06 * uHeat));',
        '        float waistCrease = smoothstep(0.0, 0.014, abs(p.y - Y_WAIST)) * 0.58 + 0.42;',
        '        col *= waistCrease;',
        '    } else if (partId < 2.5) {',
        '        float waistCrease = smoothstep(0.0, 0.015, abs(p.y - Y_WAIST)) * 0.58 + 0.42;',
        '        col *= waistCrease;',
        '    } else {',
        '        col = vec3(0.004, 0.0045, 0.006) + F0 * (ridgeSoft * 0.08);',
        '    }',
        '    return col;',
        '}',
        '',
        '// Advected 3D pinpoint sparkling micro-bubbles suspended inside the clear tinted fluid',
        'vec3 evalMicroSpecks(vec3 ro, vec3 rd, float tStart, float tEnd) {',
        '    if (tEnd <= tStart) return vec3(0.0);',
        '    vec3 acc = vec3(0.0);',
        '    for (int layer = 0; layer < 2; layer++) {',
        '        float frac = (layer == 0) ? 0.36 : 0.68;',
        '        float t = mix(tStart, tEnd, frac);',
        '        vec3 p = ro + rd * t;',
        '        float rWall = glassRadius(p.y) - 0.014;',
        '        if (p.y > Y_COLLAR + 0.015 && p.y < Y_CAP_BOT - 0.035 && length(p.xz) < rWall) {',
        '            float grid = (layer == 0) ? 54.0 : 72.0;',
        '            vec3 drift = vec3(',
        '                sin(p.y * 5.0 + uTime * 0.16) * 0.011 + uSlosh * 0.05,',
        '                -uTime * (0.007 + 0.005 * uHeat) * (layer == 0 ? 1.0 : 0.72),',
        '                cos(p.y * 5.0 + uTime * 0.14) * 0.011',
        '            );',
        '            vec3 gp = (p + drift) * grid;',
        '            vec3 cell = floor(gp);',
        '            vec3 h = hash33(cell + float(layer) * 19.7);',
        '            if (h.z > 0.845) {',
        '                vec3 center = 0.22 + 0.56 * h;',
        '                vec3 worldCenter = (cell + center) / grid - drift;',
        '                vec3 toC = worldCenter - ro;',
        '                float tC = dot(toC, rd);',
        '                float perp = length(toC - rd * tC);',
        '                float pxWorld = max(0.0008, tC * 1.15 / max(1.0, uRes.y));',
        '                float speckR = pxWorld * (0.72 + 0.52 * fract(h.x * 13.7));',
        '                float mask = smoothstep(speckR * 1.4, speckR * 0.1, perp);',
        '                if (mask > 0.001) {',
        '                    float hCol = clamp((worldCenter.y - Y_COLLAR) / (Y_CAP_BOT - Y_COLLAR), 0.0, 1.0);',
        '                    float bulbDist = length(worldCenter - vec3(0.02, Y_COLLAR - 0.02, 0.0));',
        '                    float lum = 0.32 / (0.09 + bulbDist * bulbDist * 1.9);',
        '                    float twinkle = 0.76 + 0.24 * sin(uTime * 1.6 + h.y * 31.4);',
        '                    vec3 speckTint = mixOklab(uColEmit, mix(uColMidUnder, vec3(0.95, 0.90, 1.0), 0.5), smoothstep(0.08, 0.45, hCol));',
        '                    acc += speckTint * (mask * lum * twinkle * 0.48);',
        '                }',
        '            }',
        '        }',
        '    }',
        '    return acc;',
        '}',
        '',
        '// Internal curved-glass Total-Internal-Reflection (n=1.48 -> air=1.0) ghost reflection of glowing bubbles',
        'vec3 evalGhostReflection(vec3 pBack, vec3 nBackInward, vec3 dFluid) {',
        '    vec3 dRefl = reflect(dFluid, nBackInward);',
        '    float cosI = clamp(dot(-dFluid, nBackInward), 0.0, 1.0);',
        '    float sin2T = 1.48 * 1.48 * (1.0 - cosI * cosI);',
        '    float tir = smoothstep(0.45, 1.05, sin2T);',
        '    float fres = 0.085 + 0.34 * tir;',
        '    vec3 ghost = vec3(0.0);',
        '    for (int i = 0; i < 8; i++) {',
        '        vec4 b = uBlobs[i];',
        '        vec3 toB = b.xyz - pBack;',
        '        float tProj = dot(toB, dRefl);',
        '        if (tProj > 0.01 && tProj < 0.68) {',
        '            vec3 closest = pBack + dRefl * tProj - b.xyz;',
        '            closest.y *= uBlobMeta[i].x;',
        '            float rEff = b.w * 1.24;',
        '            float u = length(closest) / max(0.01, rEff);',
        '            if (u < 1.0) {',
        '                float body = smoothstep(1.0, 0.15, u);',
        '                float hCol = clamp((b.y - Y_COLLAR) / (Y_CAP_BOT - Y_COLLAR), 0.0, 1.0);',
        '                float underBias = smoothstep(0.45, -0.55, closest.y / max(0.01, rEff));',
        '                vec3 bCol = mixOklab(uColEmit, uColMidUnder, smoothstep(0.10, 0.42, hCol));',
        '                bCol = mixOklab(uColWaxTop * 0.62, bCol, 0.25 + 0.65 * underBias);',
        '                ghost = max(ghost, bCol * (body * (0.26 + 0.36 * underBias)));',
        '            }',
        '        }',
        '    }',
        '    return ghost * (fres * 0.58);',
        '}',
        '',
        '// Shade 3D Volumetric Translucent Wax Hit (Top-vs-Bottom Lighting, Isotropic Pearl Diffusion & Chromatic SSS)',
        'vec3 shadeWax(vec3 p, vec3 n, vec3 rd, float waxTemp) {',
        '    vec3 v = -rd;',
        '    float hCol = clamp((p.y - Y_COLLAR) / (Y_CAP_BOT - Y_COLLAR), 0.0, 1.0);',
        '    float moundBiasX = uBlobs[0].x * 0.35;',
        '',
        '    // 1. Bottom Heater / Optical Area Emitter centered inside collar seat',
        '    vec3 bulbPos = vec3(moundBiasX, Y_COLLAR - 0.028, 0.0);',
        '    vec3 toBulb = bulbPos - p;',
        '    float dBulb = length(toBulb);',
        '    vec3 lBulb = toBulb / max(1e-4, dBulb);',
        '',
        '    // 2. Multi-tap interior optical thickness tauDown along direction toward bottom bulb',
        '    float s1 = evalWaxDist(p + lBulb * 0.024);',
        '    float s2 = evalWaxDist(p + lBulb * 0.056);',
        '    float s3 = evalWaxDist(p + lBulb * 0.100);',
        '    float s4 = evalWaxDist(p + lBulb * 0.160);',
        '    float tauDown = max(0.0, -s1) * 0.95 + max(0.0, -s2) * 0.85 + max(0.0, -s3) * 0.70 + max(0.0, -s4) * 0.50;',
        '',
        '    float lowerOcclusion = 0.0;',
        '    if (dBulb > 0.25) {',
        '        float sh1 = evalWaxDist(p + lBulb * (dBulb * 0.48));',
        '        float sh2 = evalWaxDist(p + lBulb * (dBulb * 0.74));',
        '        lowerOcclusion = clamp(max(-sh1, -sh2) * 7.5, 0.0, 0.46);',
        '    }',
        '',
        '    // 3. View-ray chord thickness tauView -> thinness detects small pearls & delicate edges',
        '    float c1 = evalWaxDist(p + rd * 0.020);',
        '    float c2 = evalWaxDist(p + rd * 0.052);',
        '    float tauView = max(0.0, -c1) + max(0.0, -c2) * 0.85;',
        '    float thinness = exp(-tauView * 22.0);',
        '',
        '    // 4. Beer-Lambert Dichromatic Spectral Shift up the fluid column',
        '    float spectralShift = smoothstep(0.14, 0.40, hCol);',
        '    vec3 beamColor = mixOklab(uColEmit, uColMidUnder, spectralShift);',
        '    beamColor = mixOklab(beamColor, uColEmit, (1.0 - spectralShift * 0.7) * clamp((waxTemp - 0.5) * 0.35, 0.0, 0.24));',
        '',
        '    // Off-axis low resting pearls & micro-droplets catch soft misty lilac-pearl scatter',
        '    float radialOff = smoothstep(0.085, 0.16, abs(p.x - moundBiasX)) * (1.0 - smoothstep(0.0, 0.24, hCol));',
        '    vec3 pearlTint = mixOklab(vec3(0.56, 0.52, 0.82), uColMidUnder, 0.26);',
        '    float pearlMix = clamp(radialOff * 0.82 + thinness * (1.0 - spectralShift) * 0.52, 0.0, 0.90);',
        '    beamColor = mixOklab(beamColor, pearlTint, pearlMix);',
        '',
        '    // 5. Buttery Spherical Bottom-to-Top Subsurface Gradient across each bubble',
        '    float NoL = dot(n, lBulb);',
        '    float rawWrap = smoothstep(-0.72, 0.92, NoL);',
        '    // Isotropic photon diffusion inside small thin droplets softens harsh terminators',
        '    float underWrap = mix(rawWrap, 0.52 + 0.24 * NoL, thinness * 0.78);',
        '    float sssTrans = exp(-tauDown * 9.5);',
        '    float atten = 1.0 / (0.075 + dBulb * dBulb * 1.70);',
        '    float heatBoost = 0.86 + 0.22 * uHeat;',
        '',
        '    float collarCore = exp(-max(0.0, p.y - Y_COLLAR) * 18.5) * exp(-sqr(p.x - moundBiasX) * 26.0 - p.z * p.z * 22.0);',
        '    collarCore *= (1.0 - radialOff * 0.75);',
        '',
        '    vec3 upperDomeTint = mixOklab(uColMoundTop, uColWaxTop, smoothstep(0.16, 0.42, hCol));',
        '    vec3 upperTintFinal = mixOklab(upperDomeTint, pearlTint * 0.62, clamp(radialOff * 0.82 + thinness * 0.45, 0.0, 0.88));',
        '',
        '    float bottomWeight = clamp(underWrap * 0.62 + sssTrans * 0.36, 0.0, 1.0);',
        '    bottomWeight *= (1.0 - lowerOcclusion * 0.30);',
        '    vec3 bodyColor = mixOklab(upperTintFinal, beamColor, bottomWeight);',
        '',
        '    float underLum = (0.20 + 1.52 * underWrap * (0.45 + 0.55 * sssTrans)) * atten * 0.34 * heatBoost;',
        '    underLum *= (1.0 - lowerOcclusion * 0.36) * (1.0 - thinness * 0.42);',
        '    float coreDeepLum = 0.24 + 0.14 * thinness + 0.10 * sssTrans;',
        '',
        '    // 6. Index-matched fluid-to-wax edge optics: creamy soft limb wrap, zero chalky CG outline',
        '    float NoV = max(0.0, dot(n, v));',
        '    float limbSoft = 0.78 + 0.22 * pow(max(1e-5, NoV), 0.48);',
        '    vec3 radiance = bodyColor * ((coreDeepLum + underLum) * limbSoft);',
        '',
        '    // Warm subsurface forward-scatter glow strictly on the illuminated underside of bubbles',
        '    float underRim = pow(max(1e-5, 1.0 - NoV), 2.3) * smoothstep(-0.05, 0.75, NoL) * (1.0 - thinness * 0.6);',
        '    radiance += beamColor * (underRim * 0.16 * atten * 0.38 * heatBoost);',
        '',
        '    // Intense incandescent core entering bottom of heated wax mound',
        '    radiance += uColEmit * (collarCore * (4.1 + 0.6 * uHeat));',
        '',
        '    // Top Meniscus gentle downward crown sheen on upper bubble domes',
        '    vec3 menPos = vec3(0.0, Y_CAP_BOT - 0.015, 0.0);',
        '    vec3 toMen = menPos - p;',
        '    float dMen = length(toMen);',
        '    float topWrap = smoothstep(0.0, 0.95, dot(n, toMen / max(1e-3, dMen)));',
        '    radiance += uColMeniscus * ((topWrap / (0.16 + dMen * dMen * 2.6)) * 0.058);',
        '',
        '    return radiance;',
        '}',
        '',
        '// Chroma-preserving filmic HDR tone mapper: keeps midtones vivid & jewel-like,',
        '// smoothly rolling intense >1.2 bulb cores into creamy incandescent pastel-white.',
        'vec3 tonemapFilmic(vec3 x) {',
        '    x = max(x, vec3(0.0));',
        '    float lum = dot(x, vec3(0.2126, 0.7152, 0.0722));',
        '    float hi = (lum * lum) / (2.6 + lum * lum);',
        '    vec3 d = mix(x, vec3(lum), hi * 0.72);',
        '    vec3 a = d * (1.12 * d + 0.018);',
        '    vec3 b = d * (0.98 * d + 0.44) + 0.052;',
        '    vec3 mapped = clamp(a / b, 0.0, 1.0);',
        '    return pow(max(vec3(1e-6), mapped), vec3(1.0 / 2.2));',
        '}',
        '',
        'void mainImage(out vec4 fragColor, in vec2 uv) {',
        '    vec2 ndc = uv * 2.0 - 1.0;',
        '    ndc.x *= uRes.x / max(1.0, uRes.y);',
        '',
        '    // --------------------------------------------------------------------',
        '    // Full-Screen Volumetric Lava Mode (edge-to-edge molten wax & optics)',
        '    // --------------------------------------------------------------------',
        '    if (uFullscreen > 0.5) {',
        '        float aspect = uRes.x / max(1.0, uRes.y);',
        '        float yMidFS = 0.5 * (Y_COLLAR + Y_CAP_BOT);',
        '        float halfH = 0.405;',
        '        vec3 roFS = vec3(ndc.x * halfH + uCamRot.x * 0.28, yMidFS + ndc.y * halfH + uCamRot.y * 0.18, 0.42);',
        '        vec3 rdFS = normalize(vec3(ndc.x * 0.14 - uCamRot.x * 0.18, ndc.y * 0.14 - uCamRot.y * 0.14, -1.0));',
        '',
        '        float tMaxFS = 0.86;',
        '        float tFS = 0.02;',
        '        bool hitWaxFS = false;',
        '        float tPrevFS = 0.0;',
        '        for (int step = 0; step < 48; step++) {',
        '            if (tFS > tMaxFS) break;',
        '            float d = evalWaxDist(roFS + rdFS * tFS);',
        '            if (d < 0.0014) { hitWaxFS = true; break; }',
        '            tPrevFS = tFS;',
        '            tFS += max(0.007, d * 0.78);',
        '        }',
        '',
        '        float hColFS = clamp((roFS.y - Y_COLLAR) / (Y_CAP_BOT - Y_COLLAR), 0.0, 1.0);',
        '        vec3 fluidColFS = mixOklab(uColFluidBot, uColFluidTop, smoothstep(0.05, 0.78, hColFS));',
        '        vec3 colFS = fluidColFS * 0.78;',
        '        // Soft bottom heater glow & top meniscus ambient wash across full screen',
        '        colFS += uColEmit * (exp(-hColFS * 6.5) * (0.34 + 0.08 * uHeat));',
        '        colFS += uColMeniscus * (smoothstep(0.45, 1.0, hColFS) * 0.10);',
        '',
        '        float tWaxFS = tMaxFS;',
        '        if (hitWaxFS) {',
        '            float a = tPrevFS, b = min(tFS, tMaxFS);',
        '            for (int r = 0; r < 4; r++) {',
        '                float m = 0.5 * (a + b);',
        '                if (evalWaxDist(roFS + rdFS * m) < 0.0) b = m; else a = m;',
        '            }',
        '            tWaxFS = 0.5 * (a + b);',
        '            vec3 pWax = roFS + rdFS * tWaxFS;',
        '            vec3 waxRad = shadeWax(pWax, calcWaxNormal(pWax), rdFS, evalWax(pWax).y);',
        '            float depthFade = exp(-tWaxFS * 0.55);',
        '            colFS = waxRad * depthFade + fluidColFS * (1.0 - depthFade) * 0.45;',
        '        }',
        '',
        '        // Subtle sparkling micro-bubbles in front of the wax',
        '        float gridFS = 44.0;',
        '        vec3 pSp = roFS + rdFS * min(tWaxFS * 0.55, 0.24);',
        '        vec3 driftFS = vec3(sin(pSp.y * 5.0 + uTime * 0.16) * 0.014 + uSlosh * 0.06, -uTime * (0.008 + 0.005 * uHeat), 0.0);',
        '        vec3 gpFS = (pSp + driftFS) * gridFS;',
        '        vec3 cellFS = floor(gpFS);',
        '        vec3 hFS = hash33(cellFS + 17.3);',
        '        if (hFS.z > 0.87) {',
        '            vec3 wc = (cellFS + 0.22 + 0.56 * hFS) / gridFS - driftFS;',
        '            vec3 toC = wc - roFS;',
        '            float tC = dot(toC, rdFS);',
        '            float perp = length(toC - rdFS * tC);',
        '            float pxW = max(0.0009, 0.9 / max(1.0, uRes.y));',
        '            float mask = smoothstep(pxW * 1.4, pxW * 0.15, perp);',
        '            vec3 spTint = mixOklab(uColEmit, uColMidUnder, smoothstep(0.08, 0.55, hColFS));',
        '            colFS += spTint * (mask * (0.14 + 0.24 * (1.0 - hColFS)));',
        '        }',
        '',
        '        // Subtle edge vignette for minimalist depth',
        '        float vig = 1.0 - dot(uv - 0.5, uv - 0.5) * 0.42;',
        '        vec3 srgbFS = tonemapFilmic(colFS * vig);',
        '        float ignFS = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));',
        '        srgbFS += (ignFS - 0.5) / 255.0;',
        '        fragColor = vec4(clamp(srgbFS, 0.0, 1.0), 1.0);',
        '        return;',
        '    }',
        '',
        '    vec3 camTarget = vec3(0.0, -0.015, 0.0);',
        '    float az = uCamRot.x;',
        '    float el = -0.018 + uCamRot.y;',
        '    float camDist = 3.22;',
        '    vec3 roWorld = camTarget + vec3(',
        '        sin(az) * cos(el) * camDist,',
        '        sin(el) * camDist,',
        '        cos(az) * cos(el) * camDist',
        '    );',
        '    vec3 fwd = normalize(camTarget - roWorld);',
        '    vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));',
        '    vec3 up = cross(right, fwd);',
        '    float fovScale = 0.335;',
        '    vec3 rdWorld = normalize(fwd + (ndc.x * right + ndc.y * up) * fovScale);',
        '',
        '    // Transform ray into lamp-local 3D space (pivots around base foot when shaken)',
        '    vec3 pivot = vec3(0.0, Y_FOOT, 0.0);',
        '    vec3 ro = roWorld - pivot;',
        '    vec3 rd = rdWorld;',
        '    float cz = cos(uTilt.x), sz = sin(uTilt.x);',
        '    ro.xy = mat2(cz, -sz, sz, cz) * ro.xy;',
        '    rd.xy = mat2(cz, -sz, sz, cz) * rd.xy;',
        '    float cx = cos(uTilt.y), sx = sin(uTilt.y);',
        '    ro.yz = mat2(cx, -sx, sx, cx) * ro.yz;',
        '    rd.yz = mat2(cx, -sx, sx, cx) * rd.yz;',
        '    ro += pivot;',
        '',
        '    // 1. Minimalist Pitch-Dark Room & Subtle Physical Lamp Atmospheric Scatter',
        '    float tZero = -ro.z / ((abs(rd.z) > 1e-4) ? rd.z : -1.0);',
        '    vec2 bgP = (ro + rd * max(0.0, tZero)).xy;',
        '    vec3 roomBg = vec3(0.0010, 0.0010, 0.0018);',
        '    float glowBot = exp(-length((bgP - vec2(0.0, -0.05)) * vec2(2.6, 2.8)) * 2.8);',
        '    float glowMid = exp(-length((bgP - vec2(0.0,  0.25)) * vec2(2.4, 2.1)) * 2.6);',
        '    roomBg += uColEmit * (glowBot * 0.018 * (0.85 + 0.2 * uHeat));',
        '    roomBg += uColMidUnder * (glowMid * 0.014);',
        '    roomBg += uColRoomRim * (exp(-length((bgP - vec2(-0.68, 0.02)) * vec2(2.0, 1.4)) * 2.8) * 0.011);',
        '',
        '    // Fast bounding cylinder early-out for the ~80% of screen pixels outside the lamp',
        '    float ba = dot(rd.xz, rd.xz);',
        '    float bb = dot(ro.xz, rd.xz);',
        '    float bc = dot(ro.xz, ro.xz) - 0.335 * 0.335;',
        '    if (bb * bb - ba * bc < 0.0) {',
        '        vec3 outCol = tonemapFilmic(roomBg);',
        '        outCol += (hash12(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;',
        '        fragColor = vec4(clamp(outCol, 0.0, 1.0), 1.0);',
        '        return;',
        '    }',
        '',
        '    float pxSize = (2.0 * fovScale * camDist) / max(1.0, uRes.y);',
        '',
        '    // 2. Analytic Opaque Metal Intersections (Cap, Upper Base Collar, Lower Base Foot, Plinth)',
        '    float tMetal = 1e5;',
        '    vec3 nMetal = vec3(0.0, 0.0, 1.0);',
        '    float metalPart = 0.0;',
        '',
        '    vec3 hCap = intersectFrustum(ro, rd, Y_CAP_BOT, 0.1245, Y_CAP_TOP, 0.0845);',
        '    float covCap = smoothstep(pxSize, -pxSize, hCap.z);',
        '    if (hCap.x < tMetal) {',
        '        tMetal = hCap.x;',
        '        vec3 pH = ro + rd * tMetal;',
        '        float k = (0.0845 - 0.1245) / (Y_CAP_TOP - Y_CAP_BOT);',
        '        float r = max(1e-4, length(pH.xz));',
        '        nMetal = normalize(vec3(pH.x / r, -k, pH.z / r));',
        '        metalPart = 0.0;',
        '    }',
        '    float tCapDisk = intersectDisk(ro, rd, Y_CAP_TOP, 0.0845);',
        '    if (tCapDisk < tMetal) {',
        '        tMetal = tCapDisk; nMetal = vec3(0.0, 1.0, 0.0); metalPart = 0.0; covCap = 1.0;',
        '    }',
        '',
        '    vec3 hCollar = intersectFrustum(ro, rd, Y_WAIST, 0.084, Y_COLLAR, 0.2235);',
        '    float covCollar = smoothstep(pxSize, -pxSize, hCollar.z);',
        '    if (hCollar.x < tMetal) {',
        '        tMetal = hCollar.x;',
        '        vec3 pH = ro + rd * tMetal;',
        '        float k = (0.2235 - 0.084) / (Y_COLLAR - Y_WAIST);',
        '        float r = max(1e-4, length(pH.xz));',
        '        nMetal = normalize(vec3(pH.x / r, -k, pH.z / r));',
        '        metalPart = 1.0;',
        '    }',
        '',
        '    vec3 hFoot = intersectFrustum(ro, rd, Y_FOOT, 0.278, Y_WAIST, 0.084);',
        '    float covFoot = smoothstep(pxSize, -pxSize, hFoot.z);',
        '    if (hFoot.x < tMetal) {',
        '        tMetal = hFoot.x;',
        '        vec3 pH = ro + rd * tMetal;',
        '        float k = (0.084 - 0.278) / (Y_WAIST - Y_FOOT);',
        '        float r = max(1e-4, length(pH.xz));',
        '        nMetal = normalize(vec3(pH.x / r, -k, pH.z / r));',
        '        metalPart = 2.0;',
        '    }',
        '',
        '    vec3 hPlinth = intersectFrustum(ro, rd, Y_PLINTH, 0.308, Y_FOOT, 0.304);',
        '    float covPlinth = smoothstep(pxSize, -pxSize, hPlinth.z);',
        '    if (hPlinth.x < tMetal) {',
        '        tMetal = hPlinth.x;',
        '        vec3 pH = ro + rd * tMetal;',
        '        nMetal = normalize(vec3(pH.x, 0.04, pH.z));',
        '        metalPart = 3.0;',
        '    }',
        '    float tPlinthTop = intersectDisk(ro, rd, Y_FOOT, 0.304);',
        '    if (tPlinthTop < tMetal) {',
        '        tMetal = tPlinthTop; nMetal = vec3(0.0, 1.0, 0.0); metalPart = 3.0; covPlinth = 1.0;',
        '    }',
        '',
        '    float metalAA = max(max(covCap, covCollar), max(covFoot, covPlinth));',
        '    vec3 finalHdr = roomBg;',
        '    if (tMetal < 1e4) {',
        '        vec3 pM = ro + rd * tMetal;',
        '        vec3 metalCol = shadeBrushedAluminum(pM, nMetal, -rd, metalPart, pxSize);',
        '        finalHdr = mix(roomBg, metalCol, clamp(metalAA, 0.0, 1.0));',
        '    }',
        '',
        '    // 3. Borosilicate Glass Vessel + Crystal-Clear Dyed Fluid + Meniscus + Volumetric Wax',
        '    vec3 hGlass = intersectGlass(ro, rd);',
        '    float glassCov = smoothstep(pxSize, -pxSize, hGlass.z);',
        '    if (hGlass.x < 1e4 && hGlass.x < tMetal) {',
        '        vec3 pFront = ro + rd * hGlass.x;',
        '        float rF = max(1e-4, length(pFront.xz));',
        '        vec3 nFront = normalize(vec3(pFront.x / rF, -glassRadiusDeriv(pFront.y), pFront.z / rF));',
        '        float NoV = clamp(dot(nFront, -rd), 0.0, 1.0);',
        '',
        '        vec3 rdFluid = normalize(mix(rd, refract(rd, nFront, 1.0 / 1.46), 0.42));',
        '        vec3 hInner = intersectGlass(pFront + rdFluid * 0.002, rdFluid);',
        '        float chordLen = (hInner.y < 1e4) ? (hInner.y + 0.002) : max(0.02, hGlass.y - hGlass.x);',
        '        vec3 pBack = pFront + rdFluid * chordLen;',
        '',
        '        float tMaxFluid = chordLen;',
        '        bool hitBottomSeat = false;',
        '        if (rdFluid.y < -1e-5) {',
        '            float tBot = (Y_COLLAR - pFront.y) / rdFluid.y;',
        '            if (tBot > 0.0 && tBot < tMaxFluid) {',
        '                tMaxFluid = tBot;',
        '                hitBottomSeat = true;',
        '            }',
        '        }',
        '',
        '        // Seamless 3D glowing top meniscus cushion right beneath the silver cap',
        '        float yMidChord = 0.5 * (pFront.y + min(Y_CAP_BOT, pBack.y));',
        '        float menProfile = smoothstep(Y_CAP_BOT - 0.042, Y_CAP_BOT - 0.014, yMidChord);',
        '        float menRimDark = smoothstep(Y_CAP_BOT - 0.001, Y_CAP_BOT - 0.011, pFront.y);',
        '        float menFactor = menProfile * (0.72 + 0.28 * menRimDark);',
        '',
        '        // March 3D Smooth-Metaball Wax SDF',
        '        float t = 0.004;',
        '        bool hitWax = false;',
        '        float tPrev = 0.0;',
        '        for (int step = 0; step < 44; step++) {',
        '            if (t > tMaxFluid) break;',
        '            float d = evalWaxDist(pFront + rdFluid * t);',
        '            if (d < 0.0012) {',
        '                hitWax = true;',
        '                break;',
        '            }',
        '            tPrev = t;',
        '            t += max(0.0065, d * 0.78);',
        '        }',
        '',
        '        float tWax = tMaxFluid;',
        '        vec3 waxRad = vec3(0.0);',
        '        if (hitWax) {',
        '            float a = tPrev, b = min(t, tMaxFluid);',
        '            for (int r = 0; r < 4; r++) {',
        '                float m = 0.5 * (a + b);',
        '                if (evalWaxDist(pFront + rdFluid * m) < 0.0) b = m; else a = m;',
        '            }',
        '            tWax = 0.5 * (a + b);',
        '            vec3 pWax = pFront + rdFluid * tWax;',
        '            waxRad = shadeWax(pWax, calcWaxNormal(pWax), rdFluid, evalWax(pWax).y);',
        '        }',
        '',
        '        // Crystal-clear deep dyed fluid + concave internal ghost reflection of bubbles',
        '        float hMid = clamp(((pFront.y + pBack.y) * 0.5 - Y_COLLAR) / (Y_CAP_BOT - Y_COLLAR), 0.0, 1.0);',
        '        vec3 fluidBase = mixOklab(uColFluidBot, uColFluidTop, smoothstep(0.05, 0.75, hMid));',
        '        vec3 behindWax = vec3(0.0);',
        '        if (!hitWax) {',
        '            behindWax = fluidBase * (0.50 + 0.45 * chordLen);',
        '            behindWax += uColMeniscus * (smoothstep(0.35, 1.0, hMid) * 0.055 * chordLen * 3.0);',
        '            if (hitBottomSeat) {',
        '                vec3 pSeat = pFront + rdFluid * tMaxFluid;',
        '                float rSeat = length(pSeat.xz - vec2(uBlobs[0].x * 0.35, 0.0));',
        '                behindWax += uColEmit * (exp(-rSeat * rSeat * 38.0) * (3.4 + 0.6 * uHeat));',
        '            }',
        '            float rB = max(1e-4, length(pBack.xz));',
        '            vec3 nBackIn = -normalize(vec3(pBack.x / rB, -glassRadiusDeriv(pBack.y), pBack.z / rB));',
        '            behindWax += evalGhostReflection(pBack, nBackIn, rdFluid);',
        '        }',
        '',
        '        vec3 sigmaFluid = mix(vec3(0.55, 0.45, 0.55), vec3(0.85, 1.15, 0.65), hMid);',
        '        vec3 transFront = exp(-sigmaFluid * (tWax * 0.65));',
        '        vec3 interiorCol = hitWax ? (waxRad * transFront + fluidBase * (1.0 - transFront) * 0.40) : behindWax;',
        '',
        '        // Advected 3D pinpoint sparkling micro-bubbles in the liquid',
        '        interiorCol += evalMicroSpecks(pFront, rdFluid, 0.008, tWax);',
        '',
        '        // Glowing violet/upper-hue top meniscus cushion right beneath the aluminum cap',
        '        if (menFactor > 0.001) {',
        '            vec3 menCol = mixOklab(uColMeniscus, vec3(0.88, 0.78, 1.0), 0.24) * (1.08 + 0.12 * uHeat);',
        '            interiorCol = mix(interiorCol, menCol, clamp(menFactor * 0.86, 0.0, 1.0));',
        '        }',
        '',
        '        // Concentrated bottom bulb glow right at collar contact under heated mound',
        '        float botGlowBand = exp(-max(0.0, pFront.y - Y_COLLAR) * 42.0) * exp(-sqr(pFront.x - uBlobs[0].x * 0.35) * 26.0);',
        '        interiorCol += uColEmit * (botGlowBand * (1.00 + 0.20 * uHeat));',
        '',
        '        // Crystal-clear dark-room borosilicate glass wall (edge-only grazing Fresnel glints)',
        '        float omv = clamp(1.0 - NoV, 0.0, 1.0);',
        '        float fresnel = 0.024 + 0.976 * (omv * omv * omv * omv * omv);',
        '        float wallDark = smoothstep(0.38, 0.14, NoV) * smoothstep(0.02, 0.14, NoV);',
        '        interiorCol *= (1.0 - wallDark * 0.42);',
        '',
        '        float leftEdgeGlint  = smoothstep(0.36, 0.08, NoV) * smoothstep(0.01, 0.09, NoV) * clamp(-nFront.x, 0.0, 1.0);',
        '        float rightEdgeGlint = smoothstep(0.30, 0.07, NoV) * smoothstep(0.01, 0.08, NoV) * clamp( nFront.x, 0.0, 1.0);',
        '        vec3 glassEdgeLight = mix(vec3(0.75, 0.82, 1.0), uColRoomRim, 0.45) * (leftEdgeGlint * 0.22) +',
        '                              mix(vec3(0.85, 0.80, 1.0), uColMeniscus, 0.40) * (rightEdgeGlint * 0.14);',
        '        vec3 glassCol = interiorCol * (1.0 - fresnel * 0.45) + glassEdgeLight;',
        '',
        '        finalHdr = mix((tMetal < 1e4) ? finalHdr : roomBg, glassCol, clamp(glassCov, 0.0, 1.0));',
        '    }',
        '',
        '    vec3 srgb = tonemapFilmic(finalHdr);',
        '    float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));',
        '    srgb += (ign - 0.5) / 255.0;',
        '    fragColor = vec4(clamp(srgb, 0.0, 1.0), 1.0);',
        '}'
    ].join('\n');

    var FRAG_300 = [
        '#version 300 es',
        'precision highp float;',
        'in vec2 vUv;',
        'out vec4 outColor;',
        FRAG_BODY,
        'void main() {',
        '    mainImage(outColor, vUv);',
        '}'
    ].join('\n');

    var FRAG_100 = [
        'precision highp float;',
        'varying vec2 vUv;',
        FRAG_BODY,
        'void main() {',
        '    mainImage(gl_FragColor, vUv);',
        '}'
    ].join('\n');

    // ------------------------------------------------------------------------
    // 3D Thermodynamic Rayleigh-Benard Wax Convection Engine (10 Sculptural Masses)
    // ------------------------------------------------------------------------
    function createSimulation() {
        var blobs = [];
        var i;

        // Blobs 0..2: Asymmetric Heated Bottom Wax Mound (mirrors the sculptural green hill in the photo)
        var moundInit = [
            { x: 0.064, y: -0.056, z:  0.022, r: 0.095, invScaleY: 0.84, ang: 0.25, spd:  0.10 },
            { x: 0.008, y: -0.118, z:  0.015, r: 0.082, invScaleY: 1.15, ang: 1.95, spd: -0.07 },
            { x: 0.108, y: -0.108, z: -0.015, r: 0.076, invScaleY: 1.05, ang: 4.10, spd:  0.08 }
        ];
        for (i = 0; i < moundInit.length; i++) {
            var mi = moundInit[i];
            blobs.push({
                role: 'mound',
                x: mi.x, y: mi.y, z: mi.z,
                vx: 0, vy: 0, vz: 0,
                baseR: mi.r,
                r: mi.r,
                invScaleY: mi.invScaleY,
                temp: 0.94,
                sminK: 0.068,
                phase: i * 2.1 + 0.5,
                orbitSpeed: mi.spd,
                orbitAngle: mi.ang
            });
        }

        // Blobs 3..6: 4 Bold Sculptural Convective Wax Blobs (slow, hypnotic, creamy, uncrowded)
        var convectInit = [
            // Hero oblate floating bubble gliding mid-upper right
            { x:  0.056, y:  0.275, z:  0.030, r: 0.098, temp: 0.58, vy:  0.010, invY: 1.22 },
            // Cooling upper blob hovering near top meniscus
            { x: -0.020, y:  0.548, z: -0.015, r: 0.064, temp: 0.34, vy: -0.007, invY: 1.20 },
            // Warming blob dwelling inside the bottom mound before rising & pinching off
            { x:  0.042, y: -0.082, z:  0.022, r: 0.068, temp: 0.84, vy:  0.014, invY: 1.04 },
            // Secondary mid-descending blob
            { x: -0.042, y:  0.415, z: -0.038, r: 0.048, temp: 0.41, vy: -0.013, invY: 1.16 }
        ];
        for (i = 0; i < convectInit.length; i++) {
            var ci = convectInit[i];
            blobs.push({
                role: 'convect',
                x: ci.x, y: ci.y, z: ci.z,
                vx: (Math.random() - 0.5) * 0.003,
                vy: ci.vy,
                vz: (Math.random() - 0.5) * 0.003,
                baseR: ci.r,
                r: ci.r,
                invScaleY: ci.invY,
                temp: ci.temp,
                sminK: Math.min(0.060, ci.r * 0.64),
                phase: i * 1.8 + 1.1,
                seed: i * 2.17 + 0.9
            });
        }

        // Blobs 7..9: Crisp Bottom-Left Resting Pearl Sphere & Delicate Suspended Micro-Droplets
        var pearlInit = [
            { x: -0.126, y: -0.110, z: 0.054, r: 0.038, temp: 0.48, sminK: 0.010, micro: false },
            { x: -0.088, y: -0.008, z: 0.048, r: 0.017, temp: 0.52, sminK: 0.006, micro: true },
            { x:  0.078, y:  0.145, z: 0.032, r: 0.013, temp: 0.50, sminK: 0.005, micro: true }
        ];
        for (i = 0; i < pearlInit.length; i++) {
            var pi = pearlInit[i];
            blobs.push({
                role: pi.micro ? 'micro' : 'pearl',
                x: pi.x, y: pi.y, z: pi.z,
                vx: 0, vy: 0, vz: 0,
                baseR: pi.r,
                r: pi.r,
                invScaleY: 1.01,
                temp: pi.temp,
                sminK: pi.sminK,
                phase: i * 2.7 + 1.2,
                seed: i * 3.1 + 4.0
            });
        }

        return {
            blobs: blobs,
            time: 0,
            tiltX: 0, tiltVX: 0,
            tiltY: 0, tiltVY: 0,
            slosh: 0, sloshV: 0
        };
    }

    function stepSimulation(sim, dt, heatRate, isFullscreen, aspect) {
        sim.time += dt;
        var t = sim.time;

        // Subtle, heavy damped-pendulum micro-nudge (realistic weighted glass, never cartoony!)
        var kSpring = 42.0, kDamp = 8.8;
        sim.tiltVX += (-kSpring * sim.tiltX - kDamp * sim.tiltVX) * dt;
        sim.tiltVY += (-kSpring * sim.tiltY - kDamp * sim.tiltVY) * dt;
        sim.tiltX += sim.tiltVX * dt;
        sim.tiltY += sim.tiltVY * dt;

        sim.sloshV += (-12.0 * sim.slosh - 4.4 * sim.sloshV - sim.tiltVX * 0.35) * dt;
        sim.slosh += sim.sloshV * dt;

        var speedScale = 0.45 + 0.55 * heatRate;
        var dtSim = dt * speedScale;
        var blobs = sim.blobs;
        var fsHalfX = isFullscreen ? Math.max(0.28, 0.38 * (aspect || 1.0)) : 0.22;
        var i, j;

        // 1. Asymmetric Heated Bottom Mound Lobes (slowly wandering & swelling thermal dome)
        for (i = 0; i < 3; i++) {
            var mb = blobs[i];
            mb.orbitAngle += mb.orbitSpeed * dtSim;
            var moundSpan = isFullscreen ? (fsHalfX * 0.48) : 0.056;
            if (i === 0) {
                var swell = 0.5 + 0.5 * Math.cos(t * 0.20 * speedScale);
                var rOrbit = moundSpan + 0.020 * Math.sin(t * 0.14);
                mb.x = Math.cos(mb.orbitAngle) * rOrbit + sim.slosh * 0.04;
                mb.z = Math.sin(mb.orbitAngle) * (isFullscreen ? 0.06 : rOrbit * 0.72);
                mb.y = -0.082 + 0.036 * swell;
                mb.r = mb.baseR * (isFullscreen ? 1.35 : 1.0) * (0.94 + 0.10 * swell);
                mb.invScaleY = 0.88 - 0.08 * swell;
            } else {
                var lead = blobs[0];
                var offA = mb.orbitAngle;
                mb.x = lead.x * 0.65 + Math.cos(offA) * (isFullscreen ? fsHalfX * 0.42 : 0.052) + sim.slosh * 0.03;
                mb.z = lead.z * 0.65 + Math.sin(offA) * 0.042;
                mb.y = -0.114 + 0.010 * Math.sin(t * 0.25 + i * 2.1);
                mb.r = mb.baseR * (isFullscreen ? 1.32 : 1.0) * (0.95 + 0.06 * Math.cos(t * 0.19 + i));
                mb.invScaleY = 1.12;
            }
            mb.phase += dtSim * 0.65;
            mb.temp = 0.91 + 0.07 * Math.sin(t * 0.18 + i);
        }

        // 2. Free Convective Blobs, Resting Pearl & Micro-Droplets
        var yBot = -0.095;
        var yTop = 0.580;
        for (i = 3; i < blobs.length; i++) {
            var b = blobs[i];
            b.phase += dtSim * (0.75 + 0.18 * Math.sin(b.seed));

            if (b.role === 'pearl') {
                // Resting pearl sphere nestles on the opposite side of the collar from the main mound!
                var moundAng = Math.atan2(blobs[0].z, blobs[0].x);
                var pAng = moundAng + Math.PI + 0.35 * Math.sin(t * 0.13 * speedScale + b.seed);
                var wallR = glassOuterRadius(-0.108) - 0.016 - b.r;
                var targetX = Math.cos(pAng) * wallR * 0.86 + sim.slosh * 0.06;
                var targetZ = Math.sin(pAng) * wallR * 0.70;
                var targetY = -0.108 + 0.012 * (0.5 + 0.5 * Math.sin(t * 0.19 * speedScale));
                b.x += (targetX - b.x) * Math.min(1.0, dt * 2.2);
                b.z += (targetZ - b.z) * Math.min(1.0, dt * 2.2);
                b.y += (targetY - b.y) * Math.min(1.0, dt * 2.2);
                b.temp = 0.48 + 0.08 * Math.sin(t * 0.17);
                continue;
            }

            if (b.role === 'micro') {
                var hNormM = (b.y - yBot) / (yTop - yBot);
                var eddyY = Math.sin(t * 0.15 * speedScale + b.seed * 2.3) * 0.009;
                var eddyX = Math.cos(t * 0.17 * speedScale + b.seed * 1.7) * 0.008 + sim.slosh * 0.08;
                var eddyZ = Math.sin(t * 0.14 * speedScale + b.seed * 3.1) * 0.007;
                b.vx = b.vx * 0.94 + eddyX * 0.06;
                b.vy = b.vy * 0.94 + (eddyY + (0.35 - hNormM) * 0.0025) * 0.06;
                b.vz = b.vz * 0.94 + eddyZ * 0.06;
                b.x += b.vx * dtSim * 1.6;
                b.y += b.vy * dtSim * 1.6;
                b.z += b.vz * dtSim * 1.6;
                b.y = Math.max(-0.04, Math.min(0.48, b.y));
                var maxRM = glassOuterRadius(b.y) - 0.022 - b.r;
                var rHorizM = Math.sqrt(b.x * b.x + b.z * b.z);
                if (rHorizM > maxRM && rHorizM > 1e-5) {
                    b.x *= maxRM / rHorizM;
                    b.z *= maxRM / rHorizM;
                }
                b.temp = 0.48 + 0.12 * (1.0 - hNormM);
                continue;
            }

            // Full Rayleigh-Benard convective wax blobs
            var hNorm = Math.max(0.0, Math.min(1.0, (b.y - yBot) / (yTop - yBot)));
            var heaterZone = Math.exp(-hNorm * 5.0);
            var coolZone = Math.exp(-(1.0 - hNorm) * 4.6);
            var radBulb = 0.032 / (0.08 + b.x * b.x + (b.y + 0.13) * (b.y + 0.13) + b.z * b.z);
            var dTemp = (heaterZone * 0.22 + radBulb * 0.022) * (1.0 - b.temp)
                      - (coolZone * 0.20 + 0.016) * b.temp;
            b.temp = Math.max(0.08, Math.min(0.98, b.temp + dTemp * dtSim));

            var buoyancy = (b.temp - 0.50) * (0.046 + 0.11 * b.baseR);
            var swirlX = Math.sin(t * 0.18 + b.seed * 2.1 + b.y * 3.8) * 0.0052 - sim.tiltVX * 0.035;
            var swirlZ = Math.cos(t * 0.16 + b.seed * 2.7 - b.y * 3.4) * 0.0046 - sim.tiltVY * 0.035;

            for (j = 3; j < 7; j++) {
                if (i === j) continue;
                var o = blobs[j];
                var dx = b.x - o.x, dy = b.y - o.y, dz = b.z - o.z;
                var d2 = dx * dx + dy * dy + dz * dz;
                var minSep = (b.r + o.r) * 1.18;
                if (d2 < minSep * minSep && d2 > 1e-6) {
                    var dist = Math.sqrt(d2);
                    var slip = 0.015 * ((minSep - dist) / minSep);
                    swirlX += (dx / dist) * slip;
                    swirlZ += (dz / dist) * slip;
                    buoyancy += (dy / dist) * slip * 0.45;
                }
            }

            var drag = 1.72;
            b.vx += (swirlX - drag * b.vx) * dtSim;
            b.vy += (buoyancy - drag * b.vy) * dtSim;
            b.vz += (swirlZ - drag * b.vz) * dtSim;

            var vMax = 0.042;
            if (b.vy > vMax) b.vy = vMax;
            if (b.vy < -vMax) b.vy = -vMax;

            b.x += b.vx * dtSim;
            b.y += b.vy * dtSim;
            b.z += b.vz * dtSim;

            var topLim = Y_CAP_BOT - 0.052 - b.r * 0.80;
            var botLim = Y_COLLAR + 0.015 + b.r * 0.46;
            if (b.y > topLim) { b.y = topLim; if (b.vy > 0) b.vy *= -0.15; }
            if (b.y < botLim) { b.y = botLim; if (b.vy < 0) b.vy *= -0.12; }

            b.r = b.baseR * (isFullscreen ? 1.24 : 1.0);
            if (isFullscreen) {
                var maxX = Math.max(0.18, fsHalfX - b.r * 0.75);
                if (b.x > maxX) { b.x = maxX; if (b.vx > 0) b.vx *= -0.3; }
                if (b.x < -maxX) { b.x = -maxX; if (b.vx < 0) b.vx *= -0.3; }
                if (b.z > 0.12) { b.z = 0.12; if (b.vz > 0) b.vz *= -0.3; }
                if (b.z < -0.12) { b.z = -0.12; if (b.vz < 0) b.vz *= -0.3; }
            } else {
                var maxWallR = Math.max(0.015, glassOuterRadius(b.y) - 0.011 - b.r * 0.88);
                var rH = Math.sqrt(b.x * b.x + b.z * b.z);
                if (rH > maxWallR && rH > 1e-6) {
                    var nx = b.x / rH, nz = b.z / rH;
                    var pen = rH - maxWallR;
                    b.x -= nx * pen * 0.85;
                    b.z -= nz * pen * 0.85;
                    var vRad = b.vx * nx + b.vz * nz;
                    if (vRad > 0) {
                        b.vx -= nx * vRad * 0.9;
                        b.vz -= nz * vRad * 0.9;
                    }
                }
            }

            var neckZone = Math.exp(-Math.pow((b.y - (-0.005)) / 0.055, 2.0)) * Math.max(0.0, b.vy * 22.0);
            var menFlatten = Math.exp(-Math.max(0.0, topLim - b.y) * 26.0) * 0.12;
            var cruiseOblate = 1.16 + Math.abs(b.vy) * 1.4 + menFlatten - neckZone * 0.28;
            var targetInvScaleY = Math.max(0.84, Math.min(1.30, cruiseOblate));
            b.invScaleY += (targetInvScaleY - b.invScaleY) * Math.min(1.0, dt * 3.0);
        }
    }

    // ------------------------------------------------------------------------
    // WebGL Renderer Lifecycle & Public Controller
    // ------------------------------------------------------------------------
    function initComplexLavaLamp(canvas) {
        if (!canvas) return null;

        var gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
        var isWebGL2 = !!gl;
        if (!gl) {
            gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false }) ||
                 canvas.getContext('experimental-webgl');
            if (!gl) return null;
        }

        function compile(type, src) {
            var sh = gl.createShader(type);
            gl.shaderSource(sh, src);
            gl.compileShader(sh);
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
                console.error('LavaLamp shader compile error:', gl.getShaderInfoLog(sh));
                gl.deleteShader(sh);
                return null;
            }
            return sh;
        }

        var vs = compile(gl.VERTEX_SHADER, isWebGL2 ? VERT_300 : VERT_100);
        var fs = compile(gl.FRAGMENT_SHADER, isWebGL2 ? FRAG_300 : FRAG_100);
        if (!vs || !fs) return null;

        var prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            console.error('LavaLamp shader link error:', gl.getProgramInfoLog(prog));
            return null;
        }
        gl.useProgram(prog);

        var quadBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
            -1, -1,  1, -1, -1,  1,
            -1,  1,  1, -1,  1,  1
        ]), gl.STATIC_DRAW);

        var aPos = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        var uniforms = {
            uRes:         gl.getUniformLocation(prog, 'uRes'),
            uTime:        gl.getUniformLocation(prog, 'uTime'),
            uHeat:        gl.getUniformLocation(prog, 'uHeat'),
            uCamRot:      gl.getUniformLocation(prog, 'uCamRot'),
            uTilt:        gl.getUniformLocation(prog, 'uTilt'),
            uSlosh:       gl.getUniformLocation(prog, 'uSlosh'),
            uFullscreen:  gl.getUniformLocation(prog, 'uFullscreen'),
            uColEmit:     gl.getUniformLocation(prog, 'uColEmit'),
            uColMoundTop: gl.getUniformLocation(prog, 'uColMoundTop'),
            uColMidUnder: gl.getUniformLocation(prog, 'uColMidUnder'),
            uColWaxTop:   gl.getUniformLocation(prog, 'uColWaxTop'),
            uColMeniscus: gl.getUniformLocation(prog, 'uColMeniscus'),
            uColFluidBot: gl.getUniformLocation(prog, 'uColFluidBot'),
            uColFluidTop: gl.getUniformLocation(prog, 'uColFluidTop'),
            uColRoomRim:  gl.getUniformLocation(prog, 'uColRoomRim'),
            uBlobs:       gl.getUniformLocation(prog, 'uBlobs[0]') || gl.getUniformLocation(prog, 'uBlobs'),
            uBlobMeta:    gl.getUniformLocation(prog, 'uBlobMeta[0]') || gl.getUniformLocation(prog, 'uBlobMeta')
        };

        var sim = createSimulation();

        var active = false;
        var fullscreenMode = false;
        var rafId = 0;
        var lastTs = 0;
        var heatRate = 1.0;

        var currentThemeName = 'aurora';
        var colorClock = 0.0;
        var livePalette = null;
        var fromPalette = null;
        var themeBlend = 1.0;

        function sampleThemeAtTime(themeName, clock) {
            var theme = THEMES[themeName] || THEMES.aurora;
            var states = theme.states;
            var n = states.length;
            var pos = (clock * theme.driftSpeed) % n;
            var idxA = Math.floor(pos) % n;
            var idxB = (idxA + 1) % n;
            var f = pos - Math.floor(pos);
            var smoothF = 0.5 - 0.5 * Math.cos(f * Math.PI);
            var sA = states[idxA];
            var sB = states[idxB];
            return {
                emit:     mixOklabLinear(sA.emit,     sB.emit,     smoothF),
                moundTop: mixOklabLinear(sA.moundTop, sB.moundTop, smoothF),
                midUnder: mixOklabLinear(sA.midUnder, sB.midUnder, smoothF),
                waxTop:   mixOklabLinear(sA.waxTop,   sB.waxTop,   smoothF),
                meniscus: mixOklabLinear(sA.meniscus, sB.meniscus, smoothF),
                fluidBot: mixOklabLinear(sA.fluidBot, sB.fluidBot, smoothF),
                fluidTop: mixOklabLinear(sA.fluidTop, sB.fluidTop, smoothF),
                roomRim:  mixOklabLinear(sA.roomRim,  sB.roomRim,  smoothF)
            };
        }

        livePalette = sampleThemeAtTime(currentThemeName, 0.0);

        // Crisp Retina HD resolution (up to 1.85x DPR) with automatic frame-time governor
        var dprScale = Math.min(window.devicePixelRatio || 1, 1.85);
        var slowFrames = 0;
        var width = 0, height = 0;

        function resize() {
            var cssW = window.innerWidth || document.documentElement.clientWidth || 800;
            var cssH = window.innerHeight || document.documentElement.clientHeight || 600;
            var targetW = Math.max(1, Math.floor(cssW * dprScale));
            var targetH = Math.max(1, Math.floor(cssH * dprScale));
            if (targetW !== width || targetH !== height) {
                width = targetW;
                height = targetH;
                canvas.width = width;
                canvas.height = height;
                gl.viewport(0, 0, width, height);
            }
        }

        var targetCamX = 0, targetCamY = 0;
        var camX = 0, camY = 0;
        window.addEventListener('pointermove', function (e) {
            if (!active) return;
            var nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
            var ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
            targetCamX = nx * 0.11;
            targetCamY = -ny * 0.055;
        }, { passive: true });

        window.addEventListener('resize', function () {
            if (active) resize();
        });

        var blobArr = new Float32Array(NUM_BLOBS * 4);
        var metaArr = new Float32Array(NUM_BLOBS * 4);

        function renderFrame(ts) {
            if (!active) return;
            rafId = requestAnimationFrame(renderFrame);

            if (!lastTs) lastTs = ts;
            var rawDt = (ts - lastTs) * 0.001;
            lastTs = ts;

            if (rawDt > 0.030 && dprScale > 1.0) {
                slowFrames++;
                if (slowFrames > 28) {
                    dprScale = Math.max(1.0, dprScale * 0.85);
                    slowFrames = 0;
                    resize();
                }
            } else {
                slowFrames = Math.max(0, slowFrames - 1);
            }

            var dt = Math.min(0.05, Math.max(0.001, rawDt));
            resize();

            stepSimulation(sim, dt, heatRate, fullscreenMode, width / Math.max(1, height));

            camX += (targetCamX - camX) * Math.min(1.0, dt * 4.5);
            camY += (targetCamY - camY) * Math.min(1.0, dt * 4.5);

            colorClock += dt;
            var targetPal = sampleThemeAtTime(currentThemeName, colorClock);
            if (themeBlend < 1.0 && fromPalette) {
                themeBlend = Math.min(1.0, themeBlend + dt * 0.48); // ~2.1s silky OKLab crossfade
                var ease = themeBlend * themeBlend * (3.0 - 2.0 * themeBlend);
                livePalette = {
                    emit:     mixOklabLinear(fromPalette.emit,     targetPal.emit,     ease),
                    moundTop: mixOklabLinear(fromPalette.moundTop, targetPal.moundTop, ease),
                    midUnder: mixOklabLinear(fromPalette.midUnder, targetPal.midUnder, ease),
                    waxTop:   mixOklabLinear(fromPalette.waxTop,   targetPal.waxTop,   ease),
                    meniscus: mixOklabLinear(fromPalette.meniscus, targetPal.meniscus, ease),
                    fluidBot: mixOklabLinear(fromPalette.fluidBot, targetPal.fluidBot, ease),
                    fluidTop: mixOklabLinear(fromPalette.fluidTop, targetPal.fluidTop, ease),
                    roomRim:  mixOklabLinear(fromPalette.roomRim,  targetPal.roomRim,  ease)
                };
            } else {
                livePalette = targetPal;
            }

            for (var i = 0; i < NUM_BLOBS; i++) {
                var b = sim.blobs[i];
                var o4 = i * 4;
                blobArr[o4]     = b.x;
                blobArr[o4 + 1] = b.y;
                blobArr[o4 + 2] = b.z;
                blobArr[o4 + 3] = b.r;

                metaArr[o4]     = b.invScaleY;
                metaArr[o4 + 1] = b.temp;
                metaArr[o4 + 2] = b.sminK;
                metaArr[o4 + 3] = b.phase;
            }

            gl.useProgram(prog);
            gl.uniform2f(uniforms.uRes, width, height);
            gl.uniform1f(uniforms.uTime, sim.time);
            gl.uniform1f(uniforms.uHeat, heatRate);
            gl.uniform2f(uniforms.uCamRot, camX, camY);
            gl.uniform2f(uniforms.uTilt, sim.tiltX, sim.tiltY);
            gl.uniform1f(uniforms.uSlosh, sim.slosh);
            gl.uniform1f(uniforms.uFullscreen, fullscreenMode ? 1.0 : 0.0);

            gl.uniform3fv(uniforms.uColEmit,     livePalette.emit);
            gl.uniform3fv(uniforms.uColMoundTop, livePalette.moundTop);
            gl.uniform3fv(uniforms.uColMidUnder, livePalette.midUnder);
            gl.uniform3fv(uniforms.uColWaxTop,   livePalette.waxTop);
            gl.uniform3fv(uniforms.uColMeniscus, livePalette.meniscus);
            gl.uniform3fv(uniforms.uColFluidBot, livePalette.fluidBot);
            gl.uniform3fv(uniforms.uColFluidTop, livePalette.fluidTop);
            gl.uniform3fv(uniforms.uColRoomRim,  livePalette.roomRim);

            gl.uniform4fv(uniforms.uBlobs, blobArr);
            gl.uniform4fv(uniforms.uBlobMeta, metaArr);

            gl.drawArrays(gl.TRIANGLES, 0, 6);
        }

        return {
            start: function () {
                if (active) return;
                active = true;
                lastTs = 0;
                resize();
                rafId = requestAnimationFrame(renderFrame);
            },
            stop: function () {
                active = false;
                if (rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = 0;
                }
            },
            setTheme: function (themeName) {
                var next = THEMES[themeName] ? themeName : 'aurora';
                if (next === currentThemeName) return;
                fromPalette = livePalette || sampleThemeAtTime(currentThemeName, colorClock);
                currentThemeName = next;
                if (next === 'aurora') colorClock = 0.0;
                themeBlend = 0.0;
            },
            setFullscreen: function (enabled) {
                fullscreenMode = !!enabled;
            },
            setHeat: function (rate) {
                heatRate = rate;
            },
            shake: function () {
                // Minimalist, realistic heavy-glass micro-nudge & gentle fluid swirl
                var dir = (Math.random() < 0.5 ? -1 : 1);
                sim.tiltVX += dir * (0.055 + Math.random() * 0.025);
                sim.tiltVY += (Math.random() - 0.5) * 0.025;
                sim.sloshV += -dir * 0.22;
                for (var i = 3; i < sim.blobs.length; i++) {
                    var b = sim.blobs[i];
                    b.vx += (Math.random() - 0.5) * 0.016;
                    b.vy += (Math.random() - 0.45) * 0.012;
                    b.vz += (Math.random() - 0.5) * 0.014;
                    b.phase += (Math.random() - 0.5) * 0.55;
                }
            }
        };
    }

    window.LavaLampComplex = {
        init: initComplexLavaLamp
    };
})();
