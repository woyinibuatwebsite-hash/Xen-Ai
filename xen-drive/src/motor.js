import { lacquer } from './reflections.js'
import * as T from './three.js'
import { Geo, add, group, tau, neon, chrome, plain, shadow, std, texture } from './geo.js'
import { Panels } from './surface.js'
import { cars, palette } from './drive.js'
import { clamp, mix } from './network.js'

const carbon = 0x141820,
  mirror = 0xb9c1cb
const alloy = std({ roughness: 0.23, metalness: 0.88, envMapIntensity: 1.5 })
const rubber = std({ roughness: 0.77, color: 0x191a1d })
const satin = std({ roughness: 0.34, metalness: 0.32, side: T.DoubleSide })
const windows = std({
  color: 0x122436,
  roughness: 0.085,
  metalness: 0.39,
  envMapIntensity: 1.65,
  side: T.DoubleSide,
})
const localWindows = lacquer(windows.clone(), true)
const paintFor = palette.map((color) =>
  lacquer(
    new T.MeshPhysicalMaterial({
      color,
      metalness: 0.66,
      roughness: 0.202,
      clearcoat: 1,
      clearcoatRoughness: 0.085,
      vertexColors: true,
      side: T.DoubleSide,
      envMapIntensity: 1.24,
    }),
  ),
)
const trafficPaint = palette.map((color) =>
  std({ color, roughness: 0.24, metalness: 0.53, side: T.DoubleSide }),
)
function led(color, intensity) {
  const mat = std({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.24,
    side: T.DoubleSide,
  })
  mat.userData.lamp = true
  mat.toneMapped = false
  return mat
}
const tailLed = led(0xff091e, 1.12),
  lamp = led(0xbdedff, 1.4),
  stopLed = led(0xff1628, 3.1)
const signalLed = led(0xff6503, 4),
  reflector = led(0xb4090d, 0.38)
const black = 0x080a0d
const plate = std({
  map: texture(512, 132, (c, w, h) => {
    c.fillStyle = '#101219'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#edf2ef'
    c.lineWidth = 5
    c.strokeRect(5, 5, w - 10, h - 10)
    c.textAlign = 'center'
    c.fillStyle = '#fafaff'
    c.font = 'bold 80px sans-serif'
    c.fillText('DK  07  XN', 256, 88, 444)
    c.font = 'bold 28px sans-serif'
    c.fillText('12 • 30', 256, 120)
  }),
  roughness: 0.38,
})
const badge = std({
  map: texture(512, 96, (c, w, h) => {
    c.clearRect(0, 0, w, h)
    c.textAlign = 'center'
    c.fillStyle = '#fff'
    c.font = 'italic bold 88px sans-serif'
    c.fillText('X   E   N', 256, 80, 490)
  }),
  alphaTest: 0.32,
  metalness: 0.58,
  roughness: 0.23,
  emissive: 0x606365,
  emissiveIntensity: 0.4,
})

function axle(parent, side, z, r, rim, hubX) {
  const hub = group(parent, side * hubX, r, z),
    tire = group(hub),
    b = new Geo(),
    shell = new Panels()
  const tone = [0xd2dae5, 0x505663, 0xeebb74][rim]
  // Surfaces of revolution in the local wheel frame. The brake is fixed
  // to the knuckle while the ventilated rotor and rim turn with the tyre.
  function lathe(mat, section, tint, n = 44) {
    const rings = section.map(([x, rad]) =>
      Array.from({ length: n }, (_, i) => {
        const a = (tau * i) / n
        return [side * x, r * rad * Math.cos(a), r * rad * Math.sin(a)]
      }),
    )
    shell.grid(mat, rings, 0, true, side < 0, tint)
  }
  lathe(rubber, [
    [-0.146, 0.65],
    [-0.15, 0.87],
    [-0.14, 0.95],
    [-0.118, 0.988],
    [-0.091, 1],
    [-0.064, 1],
    [-0.059, 0.98],
    [-0.051, 1],
    [0, 1],
    [0.006, 0.978],
    [0.012, 1],
    [0.066, 1],
    [0.07, 0.979],
    [0.077, 1],
    [0.104, 0.998],
    [0.133, 0.973],
    [0.148, 0.916],
    [0.151, 0.867],
    [0.147, 0.846],
    [0.152, 0.827],
    [0.145, 0.755],
    [0.129, 0.728],
  ])
  lathe(
    alloy,
    [
      [0.126, 0.763],
      [0.149, 0.764],
      [0.155, 0.745],
      [0.15, 0.707],
      [0.135, 0.692],
      [0.04, 0.69],
    ],
    tone,
  )
  lathe(
    alloy,
    [
      [0.064, 0.605],
      [0.078, 0.605],
      [0.079, 0.59],
      [0.079, 0.183],
      [0.091, 0.174],
    ],
    0x85898b,
  )
  lathe(
    alloy,
    [
      [0.097, 0.178],
      [0.152, 0.16],
      [0.163, 0.115],
      [0.163, 0.001],
    ],
    tone,
    22,
  )
  lathe(
    satin,
    [
      [0.163, 0.101],
      [0.165, 0.094],
      [0.165, 0.001],
    ],
    black,
    20,
  )
  const n = [5, 9, 6][rim]
  function point(rad, a, x) {
    return [side * x, r * rad * Math.cos(a), r * rad * Math.sin(a)]
  }
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n
    for (const j of [-1, 1]) {
      const line = [
        [0.12, 0.117, 0.18],
        [0.29, 0.118, 0.116],
        [0.64, 0.151, 0.049],
        [0.732, 0.152, 0.038],
      ]
      const bars = line.map(([rad, x, w]) => {
        const angle = a + j * rad * [0.305, 0.118, 0.24][rim]
        return [
          point(rad, angle - w, x - 0.033),
          point(rad, angle - w, x),
          point(rad, angle + w, x + 0.003),
          point(rad, angle + w, x - 0.033),
        ]
      })
      shell.grid(alloy, bars, 0, true, side < 0, tone)
    }
  }
  for (let j = 0; j < 5; j++)
    b.pipe(
      point(0.126, (j * tau) / 5, 0.155),
      point(0.126, (j * tau) / 5, 0.171),
      0.009,
      0.009,
      carbon,
      chrome,
      6,
    )
  for (let j = 0; j < 28; j++) {
    const a = (j * tau) / 28,
      rad = j % 2 ? 0.495 : 0.549
    b.pipe(point(rad, a, 0.078), point(rad, a, 0.081), 0.007, 0.007, 0x15171c, plain, 5)
  }
  b.build(tire, false)
  shell.build(tire, false)
  b.box(0.094 * side, 0, 0.164, 0.041, 0.197, 0.079, 0xd5180c)
  b.box(0.117 * side, 0, 0.163, 0.006, 0.08, 0.017, 0xffe1af)
  b.build(hub, false)
  return { hub, tire }
}

const archZ = 1.42
function bodyShell(b, paint, local, car) {
  const { hood, tail, r, width, suv } = car
  const sections = []
  const belt = (z) => mix(hood, tail, clamp((z + 1.1) / 2.65, 0, 1))
  function section(z, base = 0.143, lip = false) {
    const q = Math.abs(z),
      axle = Math.abs(q - archZ)
    const nose = clamp((-z - 1.1) / 1.23, 0, 1),
      trunk = clamp((z - 1.75) / 0.58, 0, 1)
    const flare = Math.exp((-axle * axle) / 0.32)
    const w = width - 0.081 * (1 - flare) - 0.057 * nose * nose - 0.024 * trunk
    const h = belt(z) - 0.198 * nose ** 2 + 0.033 * trunk - 0.012 * trunk ** 6
    const ridge = Math.max(h - 0.057 + 0.094 * flare, base + 0.056)
    const foot = (lip ? 1.009 : 0.966) * w
    const drop = q > 1.98 ? Math.min(1, (q - 1.98) / 0.23) : 0
    function p(x, y) {
      return [x, y, z - Math.sign(z) * drop ** 2 * (0.228 * x ** 4 + 0.044 * Math.max(0, 0.57 - y))]
    }
    // The lower boundary follows each actual wheel opening. The two
    // support rows hold the character line through repeated refinement.
    const arc = [
      p(foot, base),
      p(foot + 0.006, mix(base, ridge, 0.08)),
      p(w * (lip ? 1.005 : 0.936), mix(base, ridge, 0.32)),
      p(w * (lip ? 1.002 : 1.001), mix(base, ridge, 0.65)),
      p(w * 1.007, ridge - 0.068),
      p(w * 1.006, ridge - 0.026),
      p(w * 0.979, ridge + 0.012),
      p(w * 0.908, ridge + 0.029),
      p(w * 0.788, ridge + 0.019),
      p(w * 0.68, h - 0.006),
      p(w * 0.64, h - 0.014),
      p(w * 0.61, h - 0.002),
      p(w * 0.43, h + 0.012),
      p(0, h + 0.025),
    ]
    sections.push(
      arc.concat(
        arc
          .slice(0, -1)
          .reverse()
          .map(([x, y, z]) => [-x, y, z]),
      ),
    )
  }
  for (const z of [-2.325, -2.302, -2.192, -2.05]) section(z, 0.17)
  const hole = r + 0.054
  for (const center of [-archZ, archZ]) {
    section(center - hole - 0.08)
    section(center - hole - 0.018, 0.15, true)
    section(center - hole, 0.34, true)
    const n = local ? 14 : 6
    for (let j = 0; j <= n; j++) {
      let a = (j * Math.PI) / n
      section(center - hole * Math.cos(a), r + hole * Math.sin(a), true)
    }
    section(center + hole, 0.265, true)
    section(center + hole + 0.018, 0.15, true)
    section(center + hole + 0.085)
    if (center < 0) for (let z of [-0.72, -0.18, 0.32, 0.65]) section(z)
  }
  section(2.064, 0.152)
  section(2.194, 0.16)
  section(2.307, 0.177)
  section(2.325, 0.186)
  const skin = b.grid(paint, sections, local ? 2 : 0)
  // Rolled wheel lips double back into dark wheel wells.
  for (let s of [-1, 1]) {
    const border = skin.map((row) => row[s > 0 ? 0 : row.length - 1])
    b.grid(
      satin,
      border.map(([x, y, z]) => [
        [x, y, z],
        [x * 0.97, y - 0.011, z],
        [x * 0.64, y - 0.009, z],
        [x * 0.62, 0.14, z],
      ]),
      0,
      false,
      s < 0,
      0x131519,
    )
    if (local) {
      b.tube(suv ? satin : paint, border, suv ? 0.021 : 0.009, 6, suv ? carbon : 0xffffff)
      const shoulder = skin.map((row) => row[s > 0 ? 20 : row.length - 21])
      const along = (z, k) => {
        let i = shoulder.findIndex((q) => q[2] >= z)
        const [x, y] = skin[i][s > 0 ? k : skin[i].length - 1 - k]
        return [x + s * 0.002, y, z]
      }
      for (const door of suv || car.sedan
        ? [
            [-0.891, 0.12],
            [0.13, 0.91],
          ]
        : [[-0.9, 0.77]]) {
        const [a, d] = door
        const path = [
          along(a, 32),
          along(a + 0.015, 25),
          along(a + 0.042, 20),
          along(a + 0.062, 11),
          along(a + 0.095, 6),
          along(a + 0.14, 4),
          along(a + 0.26, 3),
          along(d - 0.24, 3),
          along(d - 0.14, 4),
          along(d - 0.091, 7),
          along(d - 0.013, 15),
          along(d, 22),
          along(d, 31),
        ]
        b.tube(satin, path, 0.0065, 5, 0x101116)
        const f = along(d - 0.27, 18),
          t = along(d - 0.076, 18)
        b.tube(satin, [f, t], 0.018, 8, black)
        b.tube(
          alloy,
          [f, t].map(([x, y, z]) => [x + 0.011 * s, y + 0.007, z]),
          0.012,
          7,
          mirror,
        )
      }
      b.grid(
        satin,
        [-1.01, -0.94, 0.54, 0.94, 1.01].map((z) => {
          const q = width - 0.024 + 0.02 * Math.abs(z)
          return [
            [s * (q - 0.13), 0.135, z],
            [s * q, 0.123, z],
            [s * (q + 0.013), 0.149, z],
            [s * (q - 0.035), 0.195, z],
            [s * (q - 0.14), 0.235, z],
          ]
        }),
        1,
        false,
        s < 0,
        carbon,
      )
      b.tube(
        alloy,
        [
          [-0.91, 0.165],
          [0.36, 0.156],
          [0.86, 0.19],
        ].map(([z, y]) => [s * (width - 0.011), y, z]),
        0.006,
        6,
        0xb8bbc9,
      )
    }
  }
  for (const end of [-1, 1]) {
    const edge = skin[end === 1 ? skin.length - 1 : 0]
    // Cap the body with a bowed face. Match the curvature used by
    // the light housings, air intakes and diffuser in fascia().
    const mid = edge.map(([x, y, z]) => [
      x * 0.94,
      0.37 + y * 0.19,
      end * (2.325 - 0.228 * (x * 0.94) ** 4 - 0.006),
    ])
    const floor = edge.map(([x]) => [x * 0.93, 0.148, end * (2.259 - 0.214 * (x * 0.93) ** 4)])
    b.grid(paint, [edge, mid, floor], 0, false, end < 0)
    for (const k of [0, edge.length - 1]) {
      const [x, y, z] = edge[k]
      const a = [x * 0.94, 0.129, z - 0.027 * end]
      b.grid(
        satin,
        [
          [edge[k], a],
          [mid[k], floor[k]],
        ],
        0,
        false,
        false,
        carbon,
      )
    }
  }
  b.grid(
    satin,
    [
      [
        [-0.78, 0.145, -2.13],
        [0.78, 0.145, -2.13],
      ],
      [
        [-0.78, 0.145, 2.13],
        [0.78, 0.145, 2.13],
      ],
    ],
    0,
    false,
    false,
    black,
  )
}

function canopy(b, paint, local, car) {
  const { hood, tail, h, suv, sedan, exotic, rally } = car
  const overhang = suv ? 1.96 : sedan ? 1.52 : rally ? 1.91 : exotic ? 1.62 : 1.84
  const top = suv ? 1.45 : rally ? 1.32 : sedan ? 0.76 : exotic ? 0.23 : 0.48
  const sections = [
    [-1.24, 0.822, hood - 0.068],
    [-1.12, 0.846, hood + 0.056],
    [-0.49, 0.737, h - 0.108],
    [-0.291, 0.711, h - 0.025],
    [-0.135, 0.709, h - 0.002],
    [top * 0.68, 0.716, h],
    [top, 0.719, h - 0.024],
    [top + 0.15, 0.729, h - 0.051],
    [overhang - 0.206, 0.823, tail + 0.069],
    [overhang, 0.849, tail - 0.076],
  ]
  const cage = sections.map(([z, w, y]) => {
    const belt = mix(hood, tail, (z + 1.24) / (overhang + 1.24)) - 0.021
    const bank = Math.max(y - 0.09, belt)
    const line = [
      [0.881, belt - 0.12, z],
      [0.875, belt - 0.008, z],
      [0.86, belt + 0.01, z],
      [w + 0.023, bank - 0.022, z],
      [w, bank + 0.032, z],
      [w - 0.04, y - 0.018, z],
      [w * 0.825, y - 0.002, z],
      [w * 0.46, y + 0.018, z + Math.sign(z - 0.1) * 0.038],
      [0, y + 0.024, z + Math.sign(z - 0.1) * 0.052],
    ]
    return line.concat(
      line
        .slice(0, -1)
        .reverse()
        .map(([x, y, z]) => [-x, y, z]),
    )
  })
  const n = local ? 2 : 0,
    stride = 2 ** n
  const skin = b.grid(local ? localWindows : windows, cage, n)
  const raised = ([x, y, z], offset = 0.008) => [x * 1.006, y + offset, z]
  const from = Math.round(3.2 * stride),
    to = Math.round(6.7 * stride)
  b.grid(
    paint,
    skin.slice(from, to + 1).map((row) => row.slice(4 * stride, -4 * stride).map((pt) => raised(pt))),
  )
  for (let s of [-1, 1]) {
    const at = (i, j) => skin[i][s > 0 ? j : skin[i].length - j - 1]
    const count = skin.length - 1
    const cPillar = skin.slice(to).map((row, i) => {
      const f = i / (count - to)
      const tip = Math.round(stride * (4.85 + 0.94 * f))
      const edge = Math.round(stride * (3.9 - 2.9 * f))
      return Array.from({ length: 7 }, (_, j) => {
        const [x, y, z] = at(i + to, Math.round(mix(edge, tip, j / 6)))
        return [x + s * (0.008 + 0.035 * f), y + 0.013, z]
      })
    })
    b.grid(paint, cPillar, 0, false, s < 0)
    const rail = skin.map((_, i) => at(i, 4 * stride))
    b.tube(paint, rail.slice(0, to + 2), suv ? 0.045 : 0.034, local ? 10 : 5)
    if (!local) continue
    b.tube(
      satin,
      skin.map((_, i) => at(i, 2 * stride)),
      0.017,
      7,
      black,
    )
    b.tube(alloy, skin.map((_, i) => at(i, 2 * stride)).slice(1, -2), 0.009, 7, 0xa6acb9)
    const seam = sedan || suv || rally ? Math.floor(skin.length * 0.48) : to - 2
    b.grid(
      satin,
      [seam - 1, seam, seam + 1].map((i) =>
        Array.from({ length: 10 }, (_, j) => {
          const [x, y, z] = at(i, 7 + j)
          return [x * 1.012, y + 0.006, z - (i - seam) * 0.024]
        }),
      ),
      0,
      false,
      s < 0,
      0x080d16,
    )
    // Cast mirrors with a painted housing, dark inset and polished face.
    const py = hood + 0.128
    b.tube(
      satin,
      [
        [s * 0.847, py - 0.112, -0.674],
        [s * 0.976, py - 0.056, -0.69],
        [s * 1.037, py, -0.673],
      ],
      0.025,
      8,
      carbon,
    )
    const shell = [
      [-0.773, 0.12],
      [-0.754, 0.8],
      [-0.688, 1],
      [-0.613, 0.98],
      [-0.609, 0.93],
    ]
    const ellipse = (z, r) =>
      Array.from({ length: 18 }, (_, j) => {
        const a = (tau * j) / 18
        return [
          s * (1.035 + 0.141 * r * Math.cos(a)),
          py + r * 0.064 * Math.sin(a) + 0.015 * Math.cos(a),
          z + 0.029 * Math.cos(a),
        ]
      })
    b.grid(
      paint,
      shell.map((q) => ellipse(...q)),
      1,
      true,
      s < 0,
    )
    b.grid(satin, [ellipse(-0.609, 0.93), ellipse(-0.604, 0.864), ellipse(-0.602, 0)], 0, true, s < 0, black)
    b.grid(
      alloy,
      [ellipse(-0.601, 0.792), ellipse(-0.592, 0.41), ellipse(-0.59, 0.005)],
      0,
      true,
      s < 0,
      0xb5c9d6,
    )
    if (suv || rally)
      b.tube(
        alloy,
        rail.slice(from, to + 1).map(([x, y, z]) => [x * 0.88, y + 0.072, z]),
        0.026,
        8,
        mirror,
      )
  }
  if (local) {
    for (const k of [from, to])
      b.tube(
        satin,
        skin[k].slice(17, -17).map((p) => raised(p, 0.011)),
        0.007,
        6,
        black,
      )
    for (let j = to + 2; j < skin.length - 3; j++) {
      const row = skin[j].slice(23, -23).map((p) => raised(p, 0.007))
      b.tube(satin, row, exotic ? 0.014 : 0.0014, 4, 0x1a1c23)
    }
    b.tube(
      reflector,
      skin[to + 1].slice(28, -28).map((p) => raised(p, 0.008)),
      0.009,
      7,
    )
    const base = top * 0.68
    b.grid(
      satin,
      [
        [0, h + 0.022, 0.041],
        [0.12, h + 0.027, 0.04],
        [0.124, h + 0.091, 0.015],
        [-0.018, h + 0.03, 0.013],
      ].map(([dz, y, r]) => [
        [-r, y, base + dz],
        [0, y + 0.013, base + dz],
        [r, y, base + dz],
      ]),
      2,
      false,
      false,
      carbon,
    )
  }
}

function fascia(b, paint, car, local) {
  const { hood, tail, suv, rally, exotic } = car
  // Bezier-like ribbon stations (distance from centre, height, half-width).
  const face = (s, d, mat, points, offset, tint = 0xffffff, round = 1) => {
    const grid = points.map(([x, y, w]) =>
      [-1, 0, 1].map((k) => {
        const v = y + w * k
        return [
          s * x,
          v,
          d * (2.325 - 0.228 * x ** 4 - 0.044 * Math.max(0, 0.57 - v) + offset + (k === 0 ? 0.004 : 0)),
        ]
      }),
    )
    b.grid(mat, grid, local ? round : 0, false, s * d > 0, tint)
  }
  for (const s of [-1, 1]) {
    const y = tail - 0.115
    const red = [
      [0, y, 0.012],
      [0.27, y, 0.014],
      [0.48, y + 0.011, 0.018],
      [0.73, y + 0.039, 0.021],
      [0.865, y + 0.081, 0.01],
    ]
    const housing = red.map(([x, y, w]) => [x, y - 0.026, w * 2.8 + 0.021])
    face(s, 1, satin, housing, 0.015, 0x080a11)
    face(s, 1, tailLed, red, 0.03)
    face(
      s,
      1,
      tailLed,
      [
        [0.46, y - 0.041, 0.006],
        [0.56, y - 0.035, 0.014],
        [0.763, y - 0.016, 0.017],
        [0.862, y + 0.042, 0.004],
      ],
      0.029,
    )
    face(
      s,
      1,
      satin,
      [
        [0, 0.245, 0.125],
        [0.4, 0.255, 0.138],
        [0.63, 0.255, 0.136],
        [0.83, 0.293, 0.14],
        [0.88, 0.374, 0.065],
      ],
      0.01,
      carbon,
    )
    face(
      s,
      1,
      satin,
      [
        [0.49, 0.514, 0.022],
        [0.69, 0.55, 0.08],
        [0.793, 0.573, 0.077],
        [0.826, 0.614, 0.03],
      ],
      0.016,
      black,
    )
    face(
      s,
      1,
      reflector,
      [
        [0.525, 0.53, 0.006],
        [0.77, 0.583, 0.014],
        [0.82, 0.624, 0.005],
      ],
      0.025,
    )
    const f = hood - 0.333
    face(
      s,
      -1,
      satin,
      [
        [0.314, f - 0.018, 0.006],
        [0.48, f + 0.013, 0.063],
        [0.73, f + 0.047, 0.074],
        [0.84, f + 0.115, 0.027],
      ],
      0.021,
      black,
    )
    face(
      s,
      -1,
      lamp,
      [
        [0.355, f - 0.005, 0.004],
        [0.51, f + 0.04, 0.012],
        [0.762, f + 0.086, 0.016],
        [0.83, f + 0.13, 0.008],
      ],
      0.033,
    )
    face(
      s,
      -1,
      satin,
      [
        [0, 0.301, 0.125],
        [0.343, 0.284, 0.097],
        [0.445, 0.252, 0.055],
      ],
      0.015,
      black,
    )
    face(
      s,
      -1,
      satin,
      [
        [0.49, 0.25, 0.035],
        [0.655, 0.287, 0.102],
        [0.801, 0.334, 0.119],
        [0.83, 0.351, 0.027],
      ],
      0.015,
      black,
    )
    face(
      s,
      -1,
      satin,
      [
        [0, 0.14, 0.024],
        [0.67, 0.138, 0.027],
        [0.86, 0.166, 0.031],
      ],
      0.039,
      carbon,
    )
    if (!local) continue
    for (let j = 0; j < 3; j++) {
      const x = 0.53 + j * 0.083
      face(
        s,
        -1,
        lamp,
        [
          [x, f + 0.003 + j * 0.012, 0.016],
          [x + 0.046, f + 0.012 + j * 0.012, 0.016],
        ],
        0.034,
      )
    }
    // Horizontal grille fins and an undercut across the lower bumper.
    for (let j = 0; j < 5; j++) {
      face(
        s,
        -1,
        alloy,
        [
          [0, 0.231 + j * 0.032, 0.004],
          [0.28, 0.222 + j * 0.032, 0.005],
          [0.371, 0.238 + j * 0.018, 0.004],
        ],
        0.025,
        0x666970,
      )
      face(
        s,
        1,
        satin,
        [
          [0.15, 0.169 + j * 0.045, 0.004],
          [0.43, 0.178 + j * 0.041, 0.005],
          [0.635, 0.191 + j * 0.04, 0.004],
        ],
        0.025,
        0x36363a,
      )
    }
    for (let j = 0; j < 6; j++) {
      const x = 0.54 + 0.044 * j
      face(
        s,
        1,
        tailLed,
        [
          [x, y + 0.004 + 0.006 * j, 0.01],
          [x + 0.014, y + 0.006 + 0.006 * j, 0.01],
        ],
        0.036,
      )
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (0.111 + i * 0.144)
      b.grid(
        satin,
        [
          [
            [x - 0.012, 0.112, 1.98],
            [x + 0.012, 0.112, 1.98],
            [x + 0.012, 0.246, 1.98],
            [x - 0.012, 0.246, 1.98],
          ],
          [
            [x - 0.012, 0.096, 2.345],
            [x + 0.012, 0.096, 2.345],
            [x + 0.012, 0.274, 2.359],
            [x - 0.012, 0.274, 2.359],
          ],
        ],
        0,
        true,
        false,
        0x191d26,
      )
    }
    const tips = exotic || suv ? 1 : 2
    for (let j = 0; j < tips; j++) {
      const x = s * (tips === 1 ? 0.67 : 0.601 + 0.143 * j),
        r = tips === 1 ? 0.103 : 0.068
      const arc = (z, rad) =>
        Array.from({ length: 24 }, (_, k) => [
          x + rad * Math.cos((tau * k) / 24),
          0.268 + rad * 0.935 * Math.sin((tau * k) / 24),
          z - 0.029 * j,
        ])
      b.grid(
        alloy,
        [arc(2.18, r), arc(2.368, r), arc(2.376, r * 0.91), arc(2.373, r * 0.824), arc(2.33, r * 0.78)],
        0,
        true,
        false,
        0xc7cbd6,
      )
      b.grid(satin, [arc(2.364, r * 0.84), arc(2.359, 0.001)], 0, true, false, black)
    }
    // Character crease over the front wings.
    const ridge = Array.from({ length: 13 }, (_, j) => {
      const z = -2.21 + j * 0.083
      return [s * (0.425 + j * 0.011), hood - 0.198 * ((-z - 1.1) / 1.23) ** 2 + 0.009, z]
    })
    b.tube(satin, ridge, 0.004, 5, 0x1d2229)
    if (rally)
      face(
        s,
        -1,
        lamp,
        [
          [0.032, 0.525, 0.036],
          [0.28, 0.525, 0.036],
        ],
        0.026,
      )
  }
  if (local) {
    const g = new Geo()
    g.box(0, 0.484, 2.329, 0.518, 0.154, 0.022, black)
    const plaque = (w, y, t, z, m) =>
      g.face([-w, y - t, z], [w, y - t, z], [w, y + t, z], [-w, y + t, z], 0xffffff, m)
    plaque(0.243, 0.484, 0.064, 2.342, plate)
    plaque(0.132, tail - 0.237, 0.025, 2.344, badge)
    for (let j of [-1, 1])
      g.pipe([0.214 * j, 0.53, 2.341], [0.214 * j, 0.53, 2.344], 0.005, 0.005, mirror, chrome, 7)
    return g
  }
}

function spoiler(b, tail) {
  const y = tail + 0.197
  for (const side of [-1, 1]) {
    const cheek = [
      [1.782, 0.04],
      [1.824, 0.095],
      [2.08, 0.123],
      [2.119, 0.104],
      [2.123, 0.036],
    ]
    b.grid(
      satin,
      cheek.map(([z, h]) => [
        [side * 0.966, y - 0.057, z],
        [side * 0.966, y + h - 0.049, z],
        [side * 0.984, y + h - 0.049, z],
        [side * 0.984, y - 0.057, z],
      ]),
      1,
      true,
      side < 0,
      carbon,
    )
    b.grid(
      satin,
      [
        [tail + 0.002, 1.978, 0.125],
        [tail + 0.037, 1.951, 0.073],
        [y - 0.058, 1.9, 0.031],
        [y, 1.987, 0.076],
      ].map(([a, z, w]) => [
        [side * 0.546, a, z - w],
        [side * 0.566, a, z - w],
        [side * 0.566, a, z + w],
        [side * 0.546, a, z + w],
      ]),
      1,
      true,
      side > 0,
      carbon,
    )
  }
  const foil = [
    [-0.984, 0.038],
    [-0.859, 0.021],
    [-0.61, -0.012],
    [0, -0.018],
    [0.61, -0.012],
    [0.859, 0.021],
    [0.984, 0.038],
  ]
  b.grid(
    satin,
    foil.map(([x, h]) => [
      [x, y + h, 1.79],
      [x, y + h + 0.028, 1.824],
      [x, y + h + 0.017, 1.949],
      [x, y + h + 0.05, 2.095],
      [x, y + h + 0.019, 2.089],
      [x, y + h - 0.017, 1.955],
    ]),
    2,
    true,
    false,
    0x262933,
  )
  b.tube(
    alloy,
    foil.map(([x, h]) => [x, y + h + 0.044, 2.09]),
    0.005,
    6,
    mirror,
  )
}

export function vehicle(scene, index, options, local = false) {
  const root = group(scene),
    chassis = group(root),
    b = new Panels(),
    wheels = [],
    blink = []
  const suv = index === 2,
    sedan = index === 1,
    exotic = index === 3 || index === 5,
    rally = index === 4
  const body = {
    suv,
    sedan,
    exotic,
    rally,
    index,
    h: cars[index].height,
    width: suv ? 1.036 : sedan ? 0.979 : exotic ? 1.049 : 1.017,
    r: suv ? 0.407 : exotic ? 0.345 : 0.354,
    hood: suv ? 1.105 : sedan ? 0.939 : exotic ? 0.747 : rally ? 0.94 : 0.832,
    tail: suv ? 1.159 : sedan ? 1.015 : exotic ? 0.86 : rally ? 1.028 : 0.932,
  }
  const { tail, hood, r, width } = body
  const coat = (local ? paintFor : trafficPaint)[options.color]
  bodyShell(b, coat, local, body)
  canopy(b, coat, local, body)
  const base = fascia(b, coat, body, local) || new Geo()
  if (local && options.wing) spoiler(b, tail)
  const hubX = width - 0.14
  for (const s of [-1, 1])
    for (const z of [-archZ, archZ]) {
      if (local) wheels.push(axle(root, s, z, r, options.rim ?? 0, hubX))
      else {
        const at = (x) => [s * (hubX + x), r, z]
        base.pipe(at(-0.133), at(0.148), r, r, 0x101117, plain, 16)
        base.pipe(at(0.148), at(0.149), r * 0.705, r * 0.698, 0x767b80, chrome, 16)
        base.pipe(at(0.15), at(0.153), r * 0.514, r * 0.514, 0x252837, plain, 12)
      }
    }
  b.build(chassis, local)
  base.build(chassis, local)
  const contact = new Geo()
  contact.floor(0, 0.044, 0, 3.98, 7.28, 0xffffff, shadow)
  contact.floor(0, 0.036, 0, 3.57, 6.35, 0xffffff, shadow)
  for (const s of [-1, 1])
    for (const z of [-archZ, archZ]) contact.floor(s * hubX, 0.028, z, 0.84, 1.25, 0xffffff, shadow)
  contact.build(root, false)
  const brake = group(chassis),
    flame = group(chassis)
  if (local) {
    for (let s of [-1, 1]) {
      const at = group(chassis)
      const line = (x, y) => [x * s, y, 2.37 - 0.228 * x ** 4]
      b.tube(
        signalLed,
        [line(0.663, tail - 0.135), line(0.773, tail - 0.118), line(0.843, tail - 0.086)],
        0.015,
        8,
      )
      b.tube(
        signalLed,
        [
          [s * 0.695, hood - 0.315, -2.309],
          [s * 0.823, hood - 0.27, -2.261],
        ],
        0.014,
        7,
      )
      b.build(at, false)
      blink.push(at)
      b.tube(
        stopLed,
        [
          line(0.35, tail - 0.114),
          line(0.555, tail - 0.103),
          line(0.76, tail - 0.073),
          line(0.855, tail - 0.039),
        ],
        0.023,
        8,
      )
      b.build(brake, false)
      base.pipe([s * 0.663, 0.267, 2.362], [s * 0.663, 0.267, 3.012], 0.062, 0.002, 0x338aff, neon, 12)
      base.pipe([s * 0.663, 0.267, 2.368], [s * 0.663, 0.267, 2.72], 0.067, 0.001, 0xcbfaff, neon, 12)
    }
    base.build(flame, false)
  }
  function update(p, dt, clock) {
    root.position.set(p.x, p.h + 0.05, p.z)
    root.rotation.set(p.tilt || 0, -p.yaw, 0, 'YXZ')
    if (!local) return
    chassis.position.y = p.lift
    chassis.rotation.z = p.roll
    brake.visible = p.brake
    blink.forEach((part, i) => (part.visible = p.blink === i * 2 - 1 && clock % 1 < 0.54))
    flame.visible = p.boost
    flame.scale.z = 1 + Math.sin(clock * 35) * 0.041
    flame.position.z = 2.36 * (1 - flame.scale.z)
    for (const w of wheels) {
      if (w.hub.position.z < 0) w.hub.rotation.y = -p.steer * 0.35
      w.tire.rotation.x -= (p.v * dt) / r
    }
  }
  return { root, update, coat, windows }
}
// Cockpit geometry stays in driver space. Only the wheel and paddle
// assembly turn. The instrument texture is reused at constant RPM.
export function cockpit(cam) {
  const root = group(cam),
    b = new Geo(),
    panels = new Panels()
  const leather = std({ side: T.DoubleSide, roughness: 0.76, emissive: 0x080b10, emissiveIntensity: 0.74 })
  const silver = std({ side: T.DoubleSide, metalness: 0.77, roughness: 0.272, emissive: 0x181c22 })
  const ring = led(0x368aa8, 0.55)
  const sweep = Array.from({ length: 39 }, (_, i) => {
    const x = -1.9 + i * 0.1
    return [x, -0.217 + 0.047 * Math.exp(-44 * x * x), -0.76 - 0.18 * Math.min(1.58, x * x)]
  })
  panels.grid(
    leather,
    sweep.map(([x, y, z]) => [
      [x, y - 0.026, z - 0.406],
      [x, y + 0.012, z - 0.08],
      [x, y + 0.008, z],
      [x, y - 0.017, z + 0.083],
      [x, y - 0.071, z + 0.109],
      [x, y - 0.1, z + 0.086],
      [x, -0.49, z + 0.142],
    ]),
    2,
    false,
    false,
    0x20262e,
  )
  for (const h of [-0.062, -0.071, -0.109]) {
    panels.tube(
      h === -0.071 ? ring : silver,
      sweep.map(([x, y, z]) => [x, y + h, z + 0.111]),
      h === -0.109 ? 0.006 : 0.0022,
      8,
      0xc5cbd5,
    )
  }
  for (const s of [-1, 1]) {
    panels.tube(
      leather,
      [
        [s * 0.758, -0.344, -0.868],
        [s * 0.7, -0.13, -0.792],
        [s * 0.57, 0.216, -0.594],
        [s * 0.48, 0.37, -0.491],
      ],
      [0.088, 0.069, 0.049, 0.039],
      12,
      0x141923,
    )
    panels.tube(
      silver,
      [
        [s * 0.698, -0.266, -0.882],
        [s * 0.649, -0.128, -0.763],
        [s * 0.532, 0.222, -0.585],
        [s * 0.445, 0.369, -0.486],
      ],
      0.007,
      6,
      0x838389,
    )
    b.box(s * 0.297, -0.244, -0.613, 0.123, 0.08, 0.056, 0x0b1119)
    for (let i = 0; i < 5; i++)
      b.box(s * 0.297, -0.218 - 0.0125 * i, -0.581, 0.101, 0.003, 0.023, 0x9c9fa7, silver)
    const rim = add(
      root,
      new T.Mesh(new T.TorusGeometry(0.059, 0.004, 8, 28), silver),
      s * 0.297,
      -0.245,
      -0.571,
    )
    rim.scale.y = 0.66
  }
  const lip = [
    [-0.211, -0.276, -0.623],
    [-0.2, -0.185, -0.612],
    [-0.155, -0.149, -0.604],
    [-0.068, -0.131, -0.613],
    [0, -0.128, -0.621],
    [0.068, -0.131, -0.613],
    [0.155, -0.149, -0.604],
    [0.2, -0.185, -0.612],
    [0.211, -0.276, -0.623],
  ]
  panels.grid(
    leather,
    lip.map(([x, y, z]) => [
      [x, y - 0.025, z - 0.198],
      [x, y + 0.009, z - 0.045],
      [x, y, z],
      [x, y - 0.012, z + 0.012],
      [x, -0.33, z + 0.009],
    ]),
    2,
    false,
    false,
    0x151a24,
  )
  panels.tube(silver, lip, 0.0035, 8, 0x444a53)
  panels.build(root, false)
  b.build(root, false)
  const gauge = texture(768, 280, () => {}),
    ctx = gauge.image.getContext('2d')
  add(
    root,
    new T.Mesh(new T.PlaneGeometry(0.313, 0.126), new T.MeshBasicMaterial({ map: gauge, toneMapped: false })),
    0,
    -0.218,
    -0.557,
  )
  const column = group(root, 0, -0.304, -0.452)
  const rim = Array.from({ length: 73 }, (_, i) => {
    const a = (tau * i) / 72
    return [0.149 * Math.cos(a), Math.max(-0.117, 0.14 * Math.sin(a)), 0.005 * Math.cos(2 * a)]
  })
  panels.tube(
    leather,
    rim,
    rim.map(([x, y]) => 0.016 + 0.005 * Math.abs(x / 0.15) ** 5),
    12,
    0x252930,
  )
  panels.tube(
    silver,
    rim.map(([x, y, z]) => [x * 0.917, y * 0.917, z + 0.012]),
    0.0015,
    6,
    0x8b8d91,
  )
  panels.tube(ring, rim.slice(17, 20), 0.0172, 12)
  for (const s of [-1, 1]) {
    const bridge = [
      [0.038, -0.007],
      [0.083, 0.001],
      [0.117, 0.008],
      [0.145, 0.016],
    ]
    panels.grid(
      leather,
      bridge.map(([x, y]) => [
        [x * s, y + 0.021, 0.014],
        [x * s, y + 0.017, 0.036],
        [x * s, y - 0.006, 0.04],
        [x * s, y - 0.029, 0.015],
      ]),
      1,
      false,
      false,
      0x232630,
    )
    panels.tube(
      silver,
      bridge.map(([x, y]) => [x * s, y - 0.013, 0.039]),
      0.005,
      8,
      0x929baa,
    )
    panels.tube(
      silver,
      [
        [s * 0.02, -0.03, 0.033],
        [s * 0.024, -0.074, 0.026],
        [s * 0.01, -0.109, 0.012],
      ],
      0.008,
      6,
      0x929baa,
    )
    for (let k = 0; k < 3; k++)
      b.box(s * (0.07 + k * 0.014), 0.008, 0.039, 0.009, 0.004, 0.003, 0xaac4cb, neon)
    panels.tube(
      silver,
      [
        [s * 0.113, -0.007, -0.026],
        [s * 0.105, 0.047, -0.022],
        [s * 0.091, 0.089, -0.027],
      ],
      0.009,
      7,
      0xa4a9b2,
    )
  }
  b.pipe([0, 0, -0.02], [0, 0, 0.048], 0.05, 0.05, 0x191d24, leather, 28)
  for (let s of [-1, 1])
    panels.tube(
      silver,
      [
        [s * 0.018, 0.012, 0.05],
        [-s * 0.018, -0.012, 0.05],
      ],
      0.0037,
      6,
      0xe7ebf1,
    )
  panels.build(column, false)
  b.build(column, false)
  let previous = ''
  return {
    root,
    update(p, aspect) {
      root.scale.y = Math.min(1.06, 0.83 + aspect * 0.14)
      root.scale.x = root.scale.y
      column.rotation.z = -p.steer * 1.59
      const speed = Math.round(Math.abs(p.v) * 3.6),
        rpm = Math.round(p.rpm / 80)
      const sig = [speed, rpm, p.gear, p.lights, p.blink].join('/')
      if (sig === previous) return
      previous = sig
      const bg = ctx.createLinearGradient(0, 0, 0, 280)
      bg.addColorStop(0, '#090d12')
      bg.addColorStop(0.58, '#16202d')
      bg.addColorStop(1, '#04070e')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, 768, 280)
      ctx.textAlign = 'center'
      const text = (a, x, y, n, c = '#e8fbff') => {
        ctx.font = 'bold ' + n + 'px sans-serif'
        ctx.fillStyle = c
        ctx.fillText(a, x, y)
      }
      for (const [x, value] of [
        [179, speed / 330],
        [589, rpm / 100],
      ]) {
        for (let j = 0; j < 49; j++) {
          const a = 0.78 * Math.PI + (j * Math.PI * 1.44) / 48
          ctx.beginPath()
          ctx.lineWidth = j % 6 ? 8 : 14
          ctx.strokeStyle = j / 48 < value ? (j > 38 ? '#ff4241' : '#59e9ff') : '#49576b'
          ctx.arc(x, 144, 100, a, a + 0.066)
          ctx.stroke()
        }
      }
      text(speed, 179, 155, 69)
      text('KM/H', 179, 186, 21, '#a8cde2')
      text((rpm * 0.08).toFixed(1), 589, 155, 63)
      text('RPM  ×  1000', 589, 186, 18, '#a8cde2')
      text(p.gear < 0 ? 'R' : p.gear, 384, 166, 94)
      text('X  E  N', 384, 208, 22, '#b5b9c8')
      if (p.lights) text('◖≡', 384, 77, 32, '#5cf3d0')
      if (p.blink) text(p.blink < 0 ? '◀' : '▶', 384 + p.blink * 66, 82, 40, '#5dff97')
      gauge.needsUpdate = true
    },
  }
}
