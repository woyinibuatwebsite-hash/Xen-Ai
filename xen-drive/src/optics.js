// One family of lamps, apertures and aero profiles for each body. Geometry
// is merged by material. The same lamp paths drive the braking animation.
import { Geo, tau, std, chrome, neon } from './geo.js'
import { satin, alloy, bow } from './coachwork.js'
import { Panels, subdivide } from './surface.js'
import * as T from './three.js'
const black = 0x07080a,
  carbon = 0x15191f,
  graphite = 0x2b3038,
  bright = 0xb9c0c8
export function led(color, intensity) {
  const mat = std({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.226,
    side: T.DoubleSide,
  })
  mat.userData.lamp = true
  mat.toneMapped = false
  return mat
}
const tail = led(0xff1114, 1.0),
  brake = led(0xff3524, 3.3),
  turn = led(0xff7403, 3.9)
const drl = led(0xe0f5ff, 1.65),
  projector = led(0xeaf9ff, 3.6),
  ruby = led(0x97010c, 0.38)
const redGlass = std({
  roughness: 0.126,
  metalness: 0.38,
  color: 0x560107,
  emissive: 0x88000a,
  emissiveIntensity: 0.25,
  side: T.DoubleSide,
})

// Recessed expanded metal behind the air inlets. The film width is
// derivative-filtered so distant perforations merge into a dark surface.
const grille = std({ color: 0x232932, metalness: 0.69, roughness: 0.39, side: T.DoubleSide })
grille.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec2 locationXY;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    locationXY=position.xy;
  `
    )
  shader.fragmentShader =
    'varying vec2 locationXY;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec2 p=locationXY*49.;
    float footprint=length(fwidth(p));
    vec2 h=vec2(1.732,1.);
    vec2 a=mod(p,h)-.5*h,b=mod(p-.5*h,h)-.5*h;
    vec2 q=abs(dot(a,a)<dot(b,b)?a:b);
    float hex=max(dot(q,vec2(.866,.5)),q.y);
    float edge=smoothstep(.32,.47,hex);
    outgoingLight*=mix(.08+edge*1.73,.37,smoothstep(.28,.96,footprint));
    #include <opaque_fragment>
  `
    )
}
const halo = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  blending: T.AdditiveBlending,
  toneMapped: false,
  opacity: 0.38,
})
halo.userData.lamp = true
halo.forceSinglePass = true
function bloom(buffer, path, r) {
  const offsets = [-1, -0.5, -0.18, 0, 0.18, 0.5, 1]
  const colors = [0x000000, 0x570000, 0xd80705, 0xff250e, 0xd80705, 0x570000, 0x000000]
  const strip = path.map(([x, y, z], i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(i + 1, path.length - 1)]
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      scale = r / Math.max(0.0001, Math.hypot(dx, dy))
    return offsets.map((t) => [x - t * scale * dy, y + t * scale * dx, z + 0.032])
  })
  buffer.grid(halo, strip)
  const { colors: attr } = buffer.parts.get(halo)
  const swatches = colors.map((c) => new T.Color(c))
  const start = attr.length - strip.length * offsets.length * 3
  for (let i = start; i < attr.length; i += 3) swatches[((i - start) / 3) % offsets.length].toArray(attr, i)
}
export function fascia(b, paint, c, local, base, badge, plate, script) {
  const { gt, sedan, suv, rally, blade, hyper, exotic, tipY, tipX } = c
  const y = c.tail - 0.141,
    nose = c.hood - c.drop - 0.085
  const outlets = new Panels(),
    stops = new Panels(),
    beams = new Panels(),
    signals = [new Panels(), new Panels()],
    jets = new Geo()
  const trim = 0x141519
  for (const s of [-1, 1]) {
    const pulse = signals[(s + 1) / 2]
    function point(d, x, h, lift = 0) {
      return [s * x, h, d * (bow(c, d, x, h) + lift * 0.8)]
    }
    // Convex opening with a rolled return and a recessed dark core. The
    // lip and the slats have different depths in the local bumper surface.
    function ribbon(d, m, list, lift, color = 0xffffff, round = 1, bulge = 0.002) {
      const rows = list.map(([x, h, w]) =>
        [-1, 0, 1].map((k) => point(d, x, h + k * w, lift + (k ? 0 : bulge)))
      )
      b.grid(m, rows, local ? round : 0, false, s * d > 0, color)
    }
    function port(d, profile, metal = carbon, lip = 0.027, round = 1) {
      ribbon(d, local ? grille : satin, profile, 0.012, local ? 0xffffff : black, round)
      if (!local) return
      const rim = profile.map(([x, h, w]) => [
        point(d, x, h + w + 0.014, lip - 0.012),
        point(d, x, h + w + 0.003, lip + 0.008),
        point(d, x, h + w - 0.014, 0.016),
        point(d, x, h - w + 0.015, 0.016),
        point(d, x, h - w - 0.003, lip + 0.01),
        point(d, x, h - w - 0.016, lip - 0.012),
      ])
      for (const j of [0, 3])
        b.grid(
          metal === paint ? paint : satin,
          rim.map((row) => row.slice(j, j + 3)),
          round,
          false,
          s * d > 0,
          metal === paint ? 0xffffff : metal
        )
    }
    // A thin luminous edge set into a deeper lens. Ribbons and tubes
    // share the underlying curve, including at the ends of the light bar.
    function pathway(d, coords, z, k = 2) {
      const q = coords.map(([x, h]) => point(d, x, h, z))
      return local && k ? subdivide([q], k)[0] : q
    }
    function ledStrip(coords, w = 0.012, round = 2) {
      const line = pathway(1, coords, 0.061, round)
      if (local) {
        b.tube(redGlass, pathway(1, coords, 0.027, round), w * 1.74, 8)
        bloom(b, line, w * 5.4)
        bloom(stops, line, w * 8.8)
        stops.tube(brake, pathway(1, coords, 0.076, round), w * 1.23, 7)
      }
      if (!local) stops.tube(brake, line, w * 1.47, 4)
      b.tube(tail, line, w, local ? 8 : 4)
    }
    if (gt) {
      port(
        1,
        [
          [0, y - 0.027, 0.062],
          [0.45, y - 0.022, 0.064],
          [0.674, y - 0.012, 0.071],
          [0.816, y + 0.009, 0.073],
          [0.89, y + 0.063, 0.008],
        ],
        carbon,
        0.028,
        2
      )
      ledStrip(
        [
          [0, y],
          [0.325, y],
          [0.602, y + 0.003],
          [0.766, y + 0.021],
          [0.863, y + 0.063],
        ],
        0.016
      )
      if (local) {
        for (let j = 0; j < 7; j++) {
          const x = 0.567 + j * 0.037
          ribbon(
            1,
            ruby,
            [
              [x, y - 0.053 + 0.003 * j, 0.013],
              [x + 0.019, y - 0.052 + 0.003 * j, 0.015],
            ],
            0.035
          )
        }
        const line = c.stopRail.map(([x, h, z]) => [x + s * 0.023, h + 0.013, z + 0.004])
        b.tube(ruby, line, 0.009, 7)
        stops.tube(brake, line, 0.014, 7)
      }
    } else if (blade) {
      port(
        1,
        [
          [0, y - 0.116, 0.156],
          [0.457, y - 0.135, 0.188],
          [0.677, y - 0.17, 0.167],
          [0.854, y - 0.117, 0.194],
          [0.91, y - 0.069, 0.153],
        ],
        carbon,
        0.034,
        0
      )
      ribbon(
        1,
        satin,
        [
          [0.389, y - 0.026, 0.075],
          [0.661, y - 0.019, 0.079],
          [0.907, y + 0.012, 0.073],
        ],
        0.041,
        black,
        0
      )
      for (let j = 0; j < 3; j++) {
        const x = 0.458 + j * 0.145,
          h = y - 0.021 + j * 0.012
        ledStrip(
          [
            [x, h - 0.051],
            [x + 0.085, h],
            [x + 0.019, h + 0.047],
          ],
          0.012,
          0
        )
        ledStrip(
          [
            [x + 0.085, h],
            [x + 0.142, h + 0.006],
          ],
          0.011,
          0
        )
      }
      ribbon(
        1,
        paint,
        [
          [0, y - 0.107, 0.017],
          [0.45, y - 0.111, 0.022],
          [0.697, y - 0.31, 0.029],
          [0.852, y - 0.32, 0.04],
          [0.93, y - 0.266, 0.034],
        ],
        0.054,
        0xffffff,
        0
      )
    } else if (hyper) {
      port(
        1,
        [
          [0, y - 0.13, 0.135],
          [0.295, y - 0.124, 0.144],
          [0.477, y - 0.088, 0.157],
          [0.703, y - 0.087, 0.201],
          [0.838, y - 0.114, 0.161],
          [0.887, y - 0.17, 0.072],
        ],
        carbon,
        0.028,
        2
      )
      ledStrip(
        [
          [0.164, y - 0.018],
          [0.35, y - 0.014],
          [0.496, y + 0.02],
          [0.654, y + 0.094],
          [0.772, y + 0.096],
          [0.872, y + 0.046],
          [0.889, y - 0.067],
          [0.858, y - 0.139],
          [0.728, y - 0.301],
        ],
        0.015
      )
    } else if (rally) {
      port(
        1,
        [
          [0, y - 0.026, 0.061],
          [0.43, y - 0.036, 0.077],
          [0.53, y - 0.036, 0.098],
          [0.826, y - 0.028, 0.099],
          [0.891, y + 0.002, 0.014],
        ],
        carbon,
        0.035
      )
      ledStrip(
        [
          [0.498, y - 0.068],
          [0.769, y - 0.064],
          [0.84, y - 0.037],
          [0.826, y + 0.039],
          [0.531, y + 0.033],
          [0.472, y + 0.019],
        ],
        0.017
      )
    } else if (suv) {
      port(
        1,
        [
          [0, y - 0.03, 0.057],
          [0.42, y - 0.031, 0.053],
          [0.532, y - 0.031, 0.108],
          [0.823, y - 0.021, 0.103],
          [0.89, y - 0.002, 0.029],
        ],
        carbon
      )
      ledStrip(
        [
          [0, y - 0.022],
          [0.372, y - 0.016],
          [0.518, y - 0.022],
          [0.63, y + 0.023],
          [0.862, y + 0.032],
        ],
        0.014
      )
      ledStrip(
        [
          [0.499, y - 0.067],
          [0.598, y - 0.063],
          [0.69, y - 0.024],
          [0.848, y - 0.026],
        ],
        0.014,
        0
      )
    } else {
      port(
        1,
        [
          [0.295, y - 0.031, 0.006],
          [0.41, y - 0.016, 0.064],
          [0.683, y, 0.085],
          [0.836, y + 0.012, 0.074],
          [0.884, y + 0.048, 0.019],
        ],
        carbon
      )
      ledStrip(
        [
          [0.351, y - 0.019],
          [0.49, y + 0.013],
          [0.826, y + 0.044],
          [0.863, y + 0.028],
          [0.816, y - 0.044],
          [0.601, y - 0.05],
        ],
        0.013
      )
      ledStrip(
        [
          [0.483, y - 0.035],
          [0.63, y - 0.017],
          [0.753, y - 0.016],
        ],
        0.009
      )
    }
    // Split diffuser and lower valance.
    const apron = suv ? 0.066 : 0
    const profile = exotic
      ? [
          [0, 0.285, 0.177],
          [0.24, 0.284, 0.169],
          [0.49, 0.291, 0.162],
          [0.72, 0.253, 0.119],
          [0.841, 0.315, 0.135],
          [0.885, 0.408, 0.052],
        ]
      : [
          [0, 0.248, 0.129],
          [0.28, 0.264, 0.146],
          [0.523, 0.247, 0.117],
          [0.65, 0.297, 0.163],
          [0.815, 0.291, 0.137],
          [0.872, 0.327, 0.066],
        ]
    port(
      1,
      profile.map(([x, h, w]) => [x, h + apron, w]),
      carbon,
      0.031
    )
    if (!exotic) {
      const band = [
        [0.52, 0.501 + apron, 0.005],
        [0.646, 0.529 + apron, 0.031],
        [0.803, 0.557 + apron, 0.036],
        [0.853, 0.613 + apron, 0.009],
      ]
      ribbon(1, satin, band, 0.022, carbon)
      ribbon(
        1,
        ruby,
        band.slice(1).map(([x, h, w]) => [x, h, w * 0.32]),
        0.034
      )
    }
    // Front inlets, splitter and projector housings.
    const tall = sedan || suv,
      a = suv ? 0.085 : 0
    const opening = tall
      ? [
          [0.022, 0.501, 0.211],
          [0.055, 0.516, 0.253],
          [0.187, 0.529, 0.242],
          [0.302, 0.533, 0.219],
          [0.372, 0.533, 0.125],
        ]
      : gt
        ? [
            [0, 0.281, 0.087],
            [0.301, 0.276, 0.091],
            [0.444, 0.276, 0.064],
            [0.493, 0.317, 0.013],
          ]
        : blade
          ? [
              [0, 0.233, 0.058],
              [0.231, 0.232, 0.062],
              [0.417, 0.316, 0.126],
              [0.443, 0.368, 0.048],
            ]
          : hyper
            ? [
                [0, 0.231, 0.066],
                [0.225, 0.249, 0.086],
                [0.457, 0.311, 0.083],
                [0.658, 0.29, 0.093],
                [0.833, 0.26, 0.019],
              ]
            : [
                [0, 0.343, 0.143],
                [0.228, 0.36, 0.172],
                [0.375, 0.348, 0.137],
                [0.452, 0.313, 0.052],
              ]
    const central = opening.map(([x, h, w]) => [x, h + a, w])
    port(-1, central, tall ? graphite : carbon, 0.047, blade ? 0 : 1)
    const vent = tall
      ? [
          [0.431, 0.319, 0.069],
          [0.52, 0.357, 0.117],
          [0.774, 0.395, 0.149],
          [0.878, 0.434, 0.099],
        ]
      : blade
        ? [
            [0.466, 0.239, 0.027],
            [0.562, 0.302, 0.096],
            [0.846, 0.39, 0.165],
            [0.886, 0.402, 0.079],
          ]
        : hyper
          ? [
              [0.634, 0.342, 0.043],
              [0.729, 0.394, 0.082],
              [0.856, 0.368, 0.101],
              [0.872, 0.33, 0.017],
            ]
          : [
              [0.517, 0.28, 0.056],
              [0.629, 0.33, 0.134],
              [0.765, 0.353, 0.155],
              [0.85, 0.365, 0.093],
            ]
    port(
      -1,
      vent.map(([x, h, w]) => [x, h + a, w]),
      trim,
      0.039,
      blade ? 0 : 1
    )
    const splitter = [
      [0, 0.136 + a, 0.029],
      [0.395, 0.131 + a, 0.023],
      [0.649, 0.141 + a, 0.034],
      [0.807, 0.145 + a, 0.029],
      [0.931, 0.213 + a, 0.032],
    ]
    ribbon(-1, satin, splitter, 0.058, carbon, 1, 0.017)
    const light = nose + (gt ? 0.013 : tall ? -0.043 : -0.013)
    const lens = gt
      ? [
          [0.519, light + 0.016, 0.006],
          [0.569, light + 0.016, 0.064],
          [0.68, light + 0.044, 0.096],
          [0.777, light + 0.086, 0.087],
          [0.816, light + 0.114, 0.011],
        ]
      : hyper
        ? [
            [0.542, light + 0.024, 0.003],
            [0.641, light + 0.052, 0.05],
            [0.802, light + 0.121, 0.086],
            [0.831, light + 0.142, 0.024],
          ]
        : [
            [0.332, light - 0.026, 0.004],
            [0.466, light, 0.063],
            [0.666, light + 0.018, 0.092],
            [0.83, light + 0.062, 0.076],
            [0.87, light + 0.113, 0.016],
          ]
    // Return the smoked outer lens into the wing, with a painted brow.
    ribbon(-1, satin, lens, 0.021, black)
    const surround = lens.map(([x, v, w]) => [
      point(-1, x, v + w - 0.002, 0.035),
      point(-1, x, v + w + 0.004, 0.031),
      point(-1, x, v + w + 0.009, 0.009),
      point(-1, x, v + w + 0.014, -0.033),
      point(-1, x, v - 0.041, -0.113),
    ])
    b.grid(paint, surround, local ? 1 : 0, false, s < 0)
    if (local) {
      b.tube(satin, subdivide([surround.map((r) => r[0])], 1)[0], 0.007, 6, trim)
      const flange = lens.map(([x, v, w]) => [point(-1, x, v - w, 0.019), point(-1, x, v - w - 0.01, -0.058)])
      b.grid(satin, flange, 1, false, s > 0, trim)
    }
    const signature = gt
      ? [
          [0.548, light + 0.007],
          [0.581, light + 0.074],
          [0.669, light + 0.124],
          [0.771, light + 0.14],
          [0.792, light + 0.111],
        ]
      : hyper
        ? [
            [0.59, light + 0.034],
            [0.69, light + 0.036],
            [0.809, light + 0.083],
            [0.83, light + 0.158],
          ]
        : tall
          ? [
              [0.39, light + 0.027],
              [0.445, light - 0.019],
              [0.522, light - 0.028],
              [0.563, light + 0.044],
              [0.626, light - 0.022],
              [0.747, light - 0.006],
              [0.824, light + 0.105],
            ]
          : blade
            ? [
                [0.378, light - 0.021],
                [0.59, light - 0.003],
                [0.737, light + 0.103],
                [0.815, light + 0.129],
              ]
            : [
                [0.37, light - 0.018],
                [0.591, light - 0.013],
                [0.791, light + 0.031],
                [0.845, light + 0.102],
              ]
    b.tube(drl, pathway(-1, signature, 0.049, blade ? 0 : 1), 0.012, local ? 7 : 4)
    if (!local) {
      beams.tube(
        projector,
        pathway(
          -1,
          [
            [0.51, light],
            [0.79, light + 0.017],
          ],
          0.073
        ),
        0.038,
        5
      )
      pulse.tube(
        turn,
        pathway(
          1,
          [
            [0.69, y - 0.085],
            [0.87, y - 0.043],
          ],
          0.092
        ),
        0.034,
        5
      )
      pulse.tube(
        turn,
        pathway(
          -1,
          [
            [0.71, light + 0.053],
            [0.831, light + 0.084],
          ],
          0.091
        ),
        0.027,
        4
      )
      continue
    }
    if (gt)
      b.tube(
        drl,
        pathway(
          -1,
          [
            [0.565, light - 0.014],
            [0.62, light - 0.026],
            [0.719, light + 0.001],
            [0.766, light + 0.041],
          ],
          0.05,
          2
        ),
        0.008,
        7
      )
    if (blade)
      b.tube(
        drl,
        pathway(
          -1,
          [
            [0.59, light - 0.003],
            [0.835, light + 0.057],
          ],
          0.053,
          0
        ),
        0.013,
        7
      )
    for (let j = 0; j < 2; j++) {
      const x = gt ? 0.64 + 0.077 * j : hyper ? 0.699 + 0.074 * j : 0.482 + 0.18 * j,
        h = light + (gt ? 0.031 : hyper ? 0.084 : 0.022) + j * (exotic || gt ? 0.028 : 0.016)
      const ring = (z, r) =>
        Array.from({ length: 16 }, (_, k) =>
          point(-1, x + r * Math.cos((tau * k) / 16), h + r * Math.sin((tau * k) / 16), z)
        )
      const r = hyper ? 0.024 : gt ? 0.025 : 0.031
      b.grid(
        alloy,
        [ring(0.031, r), ring(0.047, r), ring(0.051, r * 0.82), ring(0.043, r * 0.68)],
        0,
        true,
        s < 0,
        bright
      )
      b.grid(satin, [ring(0.048, r * 0.82), ring(0.05, 0)], 0, true, s < 0, 0x415062)
      beams.grid(projector, [ring(0.051, r * 0.78), ring(0.057, r * 0.471), ring(0.058, 0)], 0, true, s < 0)
    }
    for (let k = 0; k < 5; k++) {
      const sideBlade = vent.map(([x, h, w]) => [x, h + a + (k - 2) * w * 0.292, 0.005])
      ribbon(-1, satin, sideBlade, 0.032, graphite, blade ? 0 : 1)
      ribbon(
        -1,
        satin,
        central.map(([x, h, w]) => [x, h + (k - 2) * w * 0.324, 0.006]),
        0.032,
        graphite
      )
    }
    if (tall) {
      for (let k = 0; k < 8; k++) {
        const x = 0.057 + k * 0.038,
          cap = a + 0.727 - 0.053 * (k / 7) ** 4
        b.tube(
          alloy,
          pathway(
            -1,
            [
              [x - 0.017, a + 0.298],
              [x, 0.536 + a],
              [x + 0.005, cap],
            ],
            0.041,
            1
          ),
          0.007,
          6,
          0x494e5a
        )
      }
      for (const k of [0, 1, 2])
        ribbon(
          -1,
          satin,
          [
            [0.183, a + 0.567 + k * 0.048, 0.011],
            [0.327, a + 0.567 + k * 0.048, 0.009],
          ],
          0.053,
          sedan ? 0x940c15 : 0x7f8894
        )
    }

    // Front and rear indicators follow the outer edge of each housing.
    const yTurn = y + (gt ? -0.047 : hyper ? -0.082 : blade ? -0.103 : -0.087)
    pulse.tube(
      turn,
      pathway(
        1,
        [
          [0.551, yTurn],
          [0.733, yTurn + 0.014],
          [0.835, yTurn + 0.044],
        ],
        0.069,
        1
      ),
      0.012,
      7
    )
    pulse.tube(
      turn,
      pathway(
        -1,
        [
          [0.619, light + 0.005],
          [0.738, light + 0.05],
          [0.8, light + 0.095],
        ],
        0.066,
        1
      ),
      0.013,
      7
    )
    for (let k = 0; k < 4; k++) {
      const x = 0.103 + 0.142 * k
      if ((!exotic && Math.abs(x - tipX) < 0.148) || (exotic && x < 0.245)) continue
      b.grid(
        satin,
        [
          [1.924, 0.16, 0.203],
          [2.254, 0.094, 0.236],
          [2.402, 0.116, 0.289],
          [2.447, 0.17, 0.258],
        ].map(([z, bottom, top]) => [
          [s * (x - 0.01), bottom + apron, z],
          [s * (x + 0.01), bottom + apron, z],
          [s * (x + 0.01), top + apron, z - 0.067],
          [s * (x - 0.01), top + apron, z - 0.067],
        ]),
        0,
        true,
        s < 0,
        carbon
      )
    }
    const n = sedan || rally ? 2 : 1
    for (let j = 0; j < n; j++) {
      const x = tipX + (n === 1 ? 0 : j ? 0.076 : -0.076),
        r = n === 2 ? 0.066 : hyper ? 0.082 : 0.098,
        h = tipY
      const z = bow(c, 1, x, h) + (x < 0.52 ? 0.08 : 0.015) - j * 0.028
      const tube = (z, rad) =>
        Array.from({ length: 26 }, (_, k) => {
          const angle = (tau * k) / 26
          return [
            s * (x + rad * Math.cos(angle) * (suv ? 1.398 : 1)),
            h + rad * Math.sin(angle) * (suv ? 0.74 : 0.95),
            z - 0.019 * Math.cos(angle),
          ]
        })
      outlets.grid(
        satin,
        [tube(z - 0.168, r * 1.25), tube(z - 0.046, r * 1.23), tube(z - 0.023, r)],
        0,
        true,
        false,
        black
      )
      outlets.grid(
        alloy,
        [
          tube(z - 0.097, r),
          tube(z - 0.012, r),
          tube(z, r * 0.976),
          tube(z + 0.003, r * 0.893),
          tube(z - 0.006, r * 0.799),
          tube(z - 0.039, r * 0.77),
        ],
        0,
        true,
        s > 0,
        bright
      )
      outlets.grid(
        satin,
        [tube(z - 0.006, r * 0.823), tube(z - 0.029, r * 0.72), tube(z - 0.03, 0)],
        0,
        true,
        s > 0,
        0x040506
      )
      jets.pipe([s * x, h, z - 0.01], [s * x, h, z + 0.581], r * 0.63, 0.002, 0x346fff, neon, 10)
      jets.pipe([s * x, h, z - 0.002], [s * x, h, z + 0.295], r * 0.68, 0.001, 0xbdfbff, neon, 10)
    }
    const ledges = [0, 0.185, 0.336, 0.483, 0.632, 0.78, 0.835]
    b.tube(
      satin,
      ledges.map((x) => point(1, x, c.tail - 0.039 + 0.039 * x ** 2, 0.005)),
      0.004,
      6,
      black
    )
    if (exotic) {
      for (let k = 0; k < 5; k++)
        ribbon(
          1,
          satin,
          [
            [0.458, 0.514 + 0.032 * k, 0.003],
            [0.654, 0.536 + 0.032 * k, 0.004],
            [0.823, 0.574 + 0.031 * k, 0.004],
          ],
          0.028,
          graphite
        )
    }
  }
  if (local) {
    const plateY = exotic ? 0.278 : gt ? 0.521 : suv ? 0.677 : 0.524
    const plaque = (w, h, y, z, m) =>
      base.face([-w, y - h, z], [w, y - h, z], [w, y + h, z], [-w, y + h, z], 0xffffff, m)
    const z = 2.356
    base.box(0, plateY, z - 0.023, 0.51, 0.151, 0.044, black)
    plaque(0.235, 0.062, plateY, z + 0.001, plate)
    for (const s of [-1, 1])
      base.pipe(
        [s * 0.213, plateY + 0.046, z],
        [s * 0.213, plateY + 0.046, z + 0.005],
        0.005,
        0.005,
        bright,
        chrome,
        7
      )
    plaque(0.121, 0.023, exotic ? y + 0.04 : y - 0.164, 2.355, badge)
    plaque(0.092, 0.023, exotic ? y - 0.042 : y - 0.224, 2.358, script)
    if (gt || exotic) {
      const at = (x, h) => [x, h, -2.355]
      b.grid(
        alloy,
        [
          [at(-0.036, nose + 0.059), at(0.036, nose + 0.059)],
          [at(-0.032, nose + 0.022), at(0.032, nose + 0.022)],
          [at(-0.004, nose - 0.009), at(0.004, nose - 0.009)],
        ],
        1,
        false,
        false,
        0xcfd1ce
      )
    }
  }
  return { outlets, stops, signals, beams, jets }
}
