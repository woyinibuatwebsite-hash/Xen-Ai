// Longitudinal stations are in metres. -Z is the nose. Each car has its
// own axle locations, plan view, shoulder crown and roof hard points.
import { cars } from './drive.js'
import { clamp, mix } from './network.js'
import { tau, std } from './geo.js'
import * as T from './three.js'

export const satin = std({ roughness: 0.36, metalness: 0.34, side: T.DoubleSide })
export const alloy = std({ roughness: 0.215, metalness: 0.86, envMapIntensity: 1.7, side: T.DoubleSide })
const trim = 0x0e1015,
  dark = 0x08090b,
  carbon = 0x20232a
const shapes = [
  // tyre radius, wheel centres, front/waist/rear half widths, hood, tail,
  // front drop, end curvature, start of glass, roof corners, rear sill, half roof width
  [0.363, -1.34, 1.315, 0.99, 0.902, 1.043, 0.835, 0.963, 0.226, 0.291, -1.11, -0.31, 0.42, 1.716, 0.662],
  [0.35, -1.46, 1.426, 0.975, 0.927, 0.984, 0.956, 1.012, 0.119, 0.15, -1.15, -0.35, 0.82, 1.623, 0.73],
  [0.411, -1.423, 1.45, 1.029, 0.975, 1.033, 1.128, 1.18, 0.117, 0.133, -1.166, -0.51, 1.461, 2.094, 0.782],
  [0.356, -1.345, 1.363, 1.02, 0.927, 1.073, 0.776, 0.924, 0.213, 0.184, -1.415, -0.438, 0.358, 1.316, 0.676],
  [0.36, -1.44, 1.286, 0.995, 0.88, 1.013, 0.949, 1.019, 0.145, 0.18, -1.264, -0.45, 1.362, 2.076, 0.716],
  [0.354, -1.382, 1.34, 1.003, 0.851, 1.066, 0.795, 0.928, 0.259, 0.331, -1.346, -0.353, 0.196, 1.37, 0.597],
]
export function dimensions(i) {
  const [r, front, rear, fw, waist, rw, hood, tail, drop, curve, cowl, start, finish, back, roof] = shapes[i]
  const gt = i === 0,
    sedan = i === 1,
    suv = i === 2,
    blade = i === 3,
    rally = i === 4,
    hyper = i === 5,
    exotic = blade || hyper
  const arch = r + (suv ? 0.069 : rally ? 0.057 : 0.039)
  return {
    i,
    r,
    front,
    rear,
    fw,
    waist,
    rw,
    hood,
    tail,
    drop,
    curve,
    cowl,
    start,
    finish,
    back,
    roof,
    gt,
    sedan,
    suv,
    blade,
    rally,
    hyper,
    exotic,
    arch,
    h: cars[i].height,
    length: [1, 1.035, 1.042, 1.015, 0.941, 1.013][i],
    tipY: [0.264, 0.261, 0.309, 0.496, 0.274, 0.521][i],
    tipX: [0.145, 0.682, 0.664, 0.36, 0.686, 0.108][i],
    belt: (z) => mix(hood, tail, clamp((z - cowl) / (back - cowl), 0, 1)),
  }
}
const ramp = (a, b, v) => clamp((v - a) / (b - a), 0, 1)
const smooth = (t) => t * t * (3 - 2 * t)
export function bow(c, end, x, y) {
  return 2.325 - (end < 0 ? c.curve : c.curve * 0.72) * x ** 4 - 0.054 * Math.max(0, 0.56 - y)
}

export function shell(b, paint, local, c) {
  const { r, fw, rw, waist, arch, front, rear, gt, sedan, suv, exotic, blade, hyper, rally } = c
  const rows = []
  const sill = suv ? 0.211 : rally ? 0.16 : exotic ? 0.119 : 0.134
  function station(z, base = sill, lip = false) {
    const nose = ramp(-1.22, -2.325, z),
      trunk = ramp(1.55, 2.325, z)
    const f = Math.exp(-(((z - front) / 0.604) ** 2)),
      t = Math.exp(-(((z - rear) / 0.655) ** 2))

    const end = Math.sign(z)
    const edge = smooth(ramp(1.88, 2.325, Math.abs(z)))
    const w =
      waist +
      (fw - waist) * f +
      (rw - waist) * t +
      edge * (end < 0 ? 0.018 : 0.017) +
      (0.021 + 0.024 * (gt || exotic)) * Math.sin(Math.PI * edge)
    const top = c.belt(z) - c.drop * nose ** 2 + (exotic ? -0.041 : 0.008) * trunk + 0.012 * trunk ** 4
    const crown = Math.max(
      top -
        0.022 +
        (gt ? 0.139 : exotic ? 0.155 : 0.064) * f +
        (gt ? 0.13 : hyper ? 0.161 : blade ? 0.079 : 0.053) * t +
        (gt || hyper ? 0.046 : 0) * edge,
      base + 0.058
    )
    const fold = lip ? 0 : Math.exp(-(((z - 0.23) / 0.67) ** 2))
    const foot = lip ? w + 0.007 : w - (exotic ? 0.056 : 0.067) - 0.054 * edge
    const p = (x, y) => [x, y, z + end * edge * (bow(c, end, x, y) - 2.325)]
    // Keep the crown independent of the cutout so highlights can flow over the wheels.
    const inner = mix(0.71, 0.638, fold)
    const opening =
      smooth(ramp(c.cowl + 0.116, c.cowl + 0.4, z)) * smooth(ramp(c.back - 0.13, c.back - 0.44, z))
    const rise = lip ? 0.35 : 0.25
    const arc = [
      p(foot, base),
      p(foot + 0.002, base + 0.014),
      p(mix(foot, w, 0.48) - fold * (exotic ? 0.127 : 0.064), mix(base, crown, rise)),
      p(w - 0.026 - fold * (exotic ? 0.074 : 0.034), mix(base, crown, 0.55)),
      p(w + 0.007 - 0.018 * fold, Math.max(mix(base, crown, 0.73), crown - 0.168)),
      p(w + 0.004, crown - 0.057),
      p(w - 0.002, crown - 0.022),
      p(w - (blade ? 0.012 : 0.025), crown - 0.002),
      p(w - (blade ? 0.047 : 0.072), crown + 0.012),
      p(w - 0.122, mix(crown, top, 0.16) + 0.012),
      p(w - 0.177, mix(crown, top, 0.62) + 0.002),
      p(inner, top + 0.001),
      p(0.628, top - 0.012),
      p(0.594, top - 0.009 - 0.236 * opening),
      p(0.431, top + 0.008 - 0.278 * opening),
      p(0.072, top + 0.019 - 0.325 * opening),
      p(0, top + 0.021 - 0.325 * opening),
    ]
    rows.push([
      ...arc,
      ...arc
        .slice(0, -1)
        .reverse()
        .map(([x, y, z]) => [-x, y, z]),
    ])
  }
  for (const z of [-2.325, -2.299, -2.215, -2.076, -1.988]) station(z)
  for (const center of [front, rear]) {
    const left = center - arch,
      right = center + arch
    station(left - 0.047)
    station(left - 0.014, sill, true)
    station(left, sill + 0.045, true)
    const n = local ? 16 : 7
    for (let j = 0; j <= n; j++)
      station(center - arch * Math.cos((Math.PI * j) / n), r + arch * Math.sin((Math.PI * j) / n), true)
    station(right, sill + 0.045, true)
    station(right + 0.014, sill, true)
    station(right + 0.047)
    if (center === front) for (const z of [-0.78, -0.59, -0.32, -0.07, 0.173, 0.367, 0.575, 0.743]) station(z)
  }
  for (const z of [1.996, 2.101, 2.228, 2.3, 2.325]) station(z)
  const skin = b.grid(paint, rows, local ? 2 : 0)
  const half = (skin[0].length - 1) / 2
  for (const d of [-1, 1]) {
    const rim = skin[d < 0 ? 0 : skin.length - 1]
    const bands = [rim]
    for (const f of [0.26, 0.52, 0.76, 1]) {
      bands.push(
        rim.map(([x, y]) => {
          const h = mix(y, sill - 0.006, f),
            a = x * (1 - 0.018 * f)
          return [a, h, d * (bow(c, d, a, h) - 0.013 * f)]
        })
      )
    }
    b.grid(paint, bands, 0, false, d < 0)
  }
  const underside = [
    [-0.786, sill, -2.14],
    [0.786, sill, -2.14],
  ]
  b.grid(satin, [underside, underside.map(([x, y]) => [x, y, 2.15])], 0, false, false, dark)
  for (const s of [-1, 1]) {
    const ix = (k) => (s === 1 ? k : 2 * half - k)
    const edge = skin.map((row) => row[ix(0)])
    b.grid(
      satin,
      edge.map(([x, y, z]) => [
        [x, y, z],
        [x * 0.977, y - 0.013, z],
        [x * 0.618, y - 0.014, z],
        [x * 0.614, sill, z],
      ]),
      0,
      false,
      s < 0,
      0x0b0b0d
    )
    if (!local) continue
    b.tube(
      suv || rally ? satin : paint,
      edge,
      suv ? 0.024 : rally ? 0.018 : 0.009,
      6,
      suv || rally ? carbon : 0xffffff
    )
    // Place shut lines on the actual subdivided skin, including the
    // changing width of the door scoops and the tops of the fenders.
    function at(z, k, dx = 0.003, dy = 0) {
      const key = ix(Math.floor(k)),
        next = ix(Math.ceil(k)),
        frac = k % 1
      let i = 1
      while (i < skin.length - 1 && skin[i][key][2] < z) i++
      const sample = (j) => {
        const a = skin[i - 1][j],
          v = skin[i][j],
          t = clamp((z - a[2]) / Math.max(0.00001, v[2] - a[2]), 0, 1)
        return [mix(a[0], v[0], t), mix(a[1], v[1], t)]
      }
      const a = sample(key),
        v = sample(next)
      return [mix(a[0], v[0], frac) + dx * s, mix(a[1], v[1], frac) + dy, z]
    }
    const lo = front + arch + 0.083,
      hi = rear - arch - 0.076
    const doors =
      suv || sedan || rally
        ? [
            [lo, 0.139],
            [0.146, hi],
          ]
        : [[lo, exotic ? 0.46 : hi - 0.045]]
    for (const [a, d] of doors) {
      const coords = [
        [a, 37],
        [a + 0.015, 31],
        [a + 0.022, 26],
        [a + 0.048, 19],
        [a + 0.035, 14],
        [a + 0.023, 10],
        [a + 0.034, 7],
        [a + 0.051, 5],
        [a + 0.123, 4],
        [(a + d) * 0.5, 4],
        [d - 0.142, 4],
        [d - 0.074, 5],
        [d - 0.052, 8],
        [d - 0.032, 11],
        [d - 0.009, 17],
        [d, 22],
        [d, 27],
        [d + 0.01, 33],
        [d + 0.03, 39],
      ]
      b.tube(
        satin,
        coords.map(([z, k]) => at(z, k, 0.002)),
        0.0041,
        5,
        trim
      )
      const handle = [d - 0.246, d - 0.226, d - 0.153, d - 0.09, d - 0.077].map((z) => at(z, 17, 0.004))
      b.tube(satin, handle, [0.003, 0.016, 0.018, 0.016, 0.002], 8, dark)
      b.tube(
        alloy,
        handle.map(([x, y, z]) => [x + s * 0.009, y + 0.003, z]),
        [0.002, 0.011, 0.012, 0.011, 0.002],
        7,
        exotic ? 0x636673 : 0xb7bcc8
      )
    }
    const skirt = [lo - 0.067, lo + 0.025, -0.3, 0.192, hi - 0.114, hi, hi + 0.064].map((z) => {
      const q = ramp(hi - 0.47, hi + 0.06, z),
        x = s * (waist + 0.046 + 0.043 * Math.abs(z) + 0.019 * q)
      return [
        [x - s * 0.174, sill - 0.01, z],
        [x, sill - 0.03, z],
        [x + 0.008 * s, sill + 0.002 + q * 0.018, z],
        [x - 0.034 * s, sill + 0.033 + q * (exotic ? 0.165 : 0.055), z],
        [x - 0.162 * s, sill + 0.11 + q * 0.135, z],
      ]
    })
    b.grid(satin, skirt, 1, false, s < 0, 0x101116)
    b.tube(
      alloy,
      skirt.map((row) => row[2]),
      suv ? 0.012 : 0.005,
      6,
      0x797e89
    )
    // A rolled sill and a narrow return between the tail and the wheel opening.
    const fin = [rear + arch + 0.063, rear + arch + 0.131, 1.98, 2.017]
    if (!suv && !rally) {
      const inset = fin.map((z, j) => [
        at(z, 5, 0.003),
        at(z, 6 + 0.6 * j, 0.007),
        at(z, 7 + 1.34 * j, 0.011),
      ])
      b.grid(satin, inset, 1, false, s < 0, 0x10141b)
      b.tube(
        satin,
        inset.map((r) => r[2]),
        0.007,
        6,
        carbon
      )
    }
    if (exotic || gt) {
      const vents = exotic
        ? [
            [-0.46, 7, 7.3, 0.003],
            [-0.04, 6.6, 10, 0.009],
            [0.285, 6, 16, 0.019],
            [0.623, 6, 23, 0.035],
            [hi - 0.023, 8, 26, 0.033],
            [hi + 0.026, 13, 24, 0.01],
          ]
        : [
            [0.41, 8, 8.4, 0.006],
            [0.54, 8, 10, 0.013],
            [hi - 0.061, 9, 14, 0.022],
            [hi + 0.003, 11, 16, 0.014],
            [hi + 0.021, 14, 16, 0.007],
          ]
      const duct = vents.map(([z, a, d, x]) => [
        at(z, a, x),
        at(z, a + 0.6, x + 0.006),
        at(z, (a + d) * 0.5, x + 0.019),
        at(z, d, x + 0.012),
      ])
      b.grid(satin, duct, 1, false, s < 0, dark)
      b.tube(
        exotic ? paint : alloy,
        duct.map((row) => row[3]),
        [0.002, ...duct.slice(2).map(() => (exotic ? 0.014 : 0.007)), 0.004],
        7,
        exotic ? 0xffffff : 0x494d56
      )
      for (const k of [0, 1, 2]) {
        const z = hi - 0.16 + 0.047 * k
        b.tube(
          satin,
          [at(z, exotic ? 9 : 11, 0.055), at(z + 0.05, exotic ? 20 : 15, 0.053)],
          0.007,
          4,
          0x363740
        )
      }
    }
    // Hood seams and louvres are registered to the top sheet metal.
    const hoodSeam = Array.from({ length: 23 }, (_, j) =>
      at(mix(-2.242, c.cowl + 0.032, j / 22), 49 - (hyper ? 3 : 5) * Math.sin(j * 0.069), 0, 0.003)
    )
    b.tube(satin, hoodSeam, 0.004, 5, 0x17191c)
    const hoodRim = Array.from({ length: 14 }, (_, j) =>
      at(-2.242 - 0.036 * Math.sin((j / 13) * 1.57), 49 + (j / 13) * 15, 0, 0.002)
    )
    b.tube(satin, hoodRim, 0.0035, 5, 0x18191c)
    if (exotic || rally || gt) {
      const louvers = []
      for (let k = 0; k < 6; k++) {
        const z = -1.66 + k * 0.062
        const start = (gt || exotic ? 34 : 50) + k * 0.18
        louvers.push([
          at(z, start, 0, 0.006),
          at(z, start + 2, 0, 0.009),
          at(z, start + 5, 0, 0.008),
          at(z, start + 7, 0, 0.004),
        ])
      }
      b.grid(satin, louvers, 1, false, s < 0, trim)
      for (const row of louvers.slice(1)) b.tube(satin, row, 0.011, 5, 0x242830)
    }
  }
}

function seats(b, c) {
  const { h, hood, waist } = c
  const leather = 0x171820
  const color = [0x7f2318, 0x61362f, 0x765948, 0x83361e, 0x7e2212, 0x76222b][c.i]
  // The visible cabin is in world space behind the smoked windscreen.
  const floor = hood - 0.12
  b.grid(
    satin,
    [c.cowl + 0.065, c.back - 0.035].map((z) => [
      [-waist + 0.035, c.belt(z), z],
      [-0.61, floor, z],
      [0.61, floor, z],
      [waist - 0.035, c.belt(z), z],
    ]),
    0,
    false,
    false,
    leather
  )
  const dash = [
    [-0.799, 0.025],
    [-0.624, 0.036],
    [-0.54, 0.045],
    [-0.512, 0.017],
    [-0.52, -0.11],
  ]
  b.grid(
    satin,
    dash.map(([z, t]) => [
      [-0.819, hood + t - 0.047, z],
      [-0.547, hood + t, z - 0.025],
      [0.032, hood + t, z - 0.093],
      [0.57, hood + t, z - 0.036],
      [0.82, hood + t - 0.042, z],
    ]),
    1,
    false,
    false,
    trim
  )
  for (const a of [-1, 1]) {
    const x = a * 0.401
    const shape = [
      [floor, 0.204],
      [hood + 0.074, 0.233],
      [h - 0.228, 0.208],
      [h - 0.19, 0.117],
      [h - 0.087, 0.126],
      [h - 0.061, 0.098],
      [h - 0.057, 0.001],
    ]
    const back = shape.map(([y, w]) => {
      const z = 0.236 + (y - floor) * 0.263
      return [
        [x - w * 0.79, y, z - 0.112],
        [x - w, y, z - 0.086],
        [x - w * 0.91, y, z + 0.034],
        [x - w * 0.52, y, z + 0.072],
        [x + w * 0.52, y, z + 0.072],
        [x + w * 0.91, y, z + 0.034],
        [x + w, y, z - 0.086],
        [x + w * 0.79, y, z - 0.112],
        [x + w * 0.64, y, z - 0.039],
        [x - w * 0.64, y, z - 0.039],
      ]
    })
    b.grid(satin, back, 1, true, false, leather)
    for (const k of [0, 7]) {
      b.tube(
        satin,
        back.slice(0, -1).map((row) => row[k]),
        0.016,
        6,
        color
      )
      b.tube(
        satin,
        back.slice(0, -1).map((row) => row[k === 0 ? 2 : 5]),
        0.006,
        5,
        color
      )
    }
    b.grid(
      satin,
      shape
        .slice(0, 4)
        .map(([y, w]) => [[-1], [1]].map(([sign]) => [x + 0.48 * w * sign, y, 0.174 + (y - floor) * 0.263])),
      1,
      false,
      false,
      color
    )
  }
  const steering = Array.from({ length: 37 }, (_, i) => [
    0.4 + 0.159 * Math.cos((tau * i) / 36),
    hood - 0.014 + 0.151 * Math.sin((tau * i) / 36),
    -0.308 - 0.036 * Math.sin((tau * i) / 36),
  ])
  b.tube(satin, steering, 0.018, 8, trim)
  b.tube(satin, [steering[0], [0.4, hood - 0.026, -0.309], steering[18]], 0.018, 6, leather)
  b.tube(
    satin,
    [
      [0.4, hood - 0.043, -0.534],
      [0.4, hood - 0.032, -0.3],
    ],
    0.049,
    10,
    trim
  )
}

export function greenhouse(b, paint, glass, local, c) {
  const { suv, sedan, rally, gt, hyper, exotic, hood, tail, h, cowl, start, finish, back, roof, waist } = c
  const span = waist - (hyper ? 0.116 : exotic ? 0.126 : gt ? 0.106 : 0.081)
  const stations = [
    [cowl - 0.045, span, hood - 0.041],
    [cowl + 0.052, span, hood + 0.069],
    [mix(cowl, start, 0.675), mix(span, roof, 0.74), h - 0.113],
    [start - 0.061, roof + 0.016, h - 0.049],
    [start + 0.058, roof, h - 0.017],
    [mix(start, finish, 0.48), roof - 0.003, h - 0.006],
    [finish - 0.057, roof, h - 0.022],
    [finish + 0.073, roof + 0.014, h - 0.056],
    [mix(finish, back, 0.55), mix(roof, span, 0.58), mix(h, tail, 0.54) + 0.001],
    [back - 0.092, span - 0.006, tail + 0.075],
    [back + 0.04, span, tail - 0.045],
  ]
  const cage = stations.map(([z, w, top]) => {
    const sill = c.belt(z) - 0.023
    const topSide = Math.max(top - 0.083, sill)
    const shift = z < start ? -0.106 : z > finish ? 0.086 : 0
    const width = span + 0.014 + 0.038 * (suv ? 0 : Math.abs(z - 0.18) / 1.72)
    const half = [
      [width + 0.025, sill - 0.104, z],
      [width + 0.018, sill - 0.016, z],
      [width + 0.01, sill + 0.016, z],
      [mix(width, w, 0.88), topSide - 0.023, z],
      [w, topSide + 0.031, z],
      [w - 0.046, top - 0.023, z + shift * 0.22],
      [w * 0.823, top - 0.006, z + shift * 0.47],
      [w * 0.462, top + 0.012, z + shift * 0.85],
      [0, top + 0.015, z + shift],
    ]
    return half.concat(
      half
        .slice(0, -1)
        .reverse()
        .map(([x, y, z]) => [-x, y, z])
    )
  })
  const n = local ? 2 : 0,
    q = 2 ** n
  const skin = b.grid(glass, cage, n)
  const from = Math.round(3.46 * q),
    to = Math.round(6.63 * q),
    end = skin.length - 1
  const lifted = ([x, y, z], a = 0.009) => [x * 1.008, y + a, z]
  const roofCoat = exotic && local ? satin : paint
  b.grid(
    roofCoat,
    skin.slice(from, to + 1).map((r) => r.slice(4 * q, -4 * q).map((pt) => lifted(pt))),
    0,
    false,
    false,
    roofCoat === paint ? 0xffffff : 0x191d24
  )
  if (local) {
    seats(b, c)
    // Fine heating traces hug the rear glass and end before the seal.
    if (!exotic)
      for (let i = to + 3; i < end - 1; i += 2) {
        const row = skin[i].slice(5 * q, -5 * q)
        b.tube(
          satin,
          row.map(([x, y, z]) => [x, y + 0.002, z + 0.002]),
          0.0012,
          4,
          0x5e4d3f
        )
      }
    // Pick up the exact centre of the subdivided rear glass for the
    // third brake light. The overlay follows the glass at all angles.
    if (gt) {
      c.stopRail = skin.slice(end - 8, end - 4).map((row) => lifted(row[8 * q], 0.014))
      for (const s of [-1, 1])
        b.tube(
          satin,
          c.stopRail.map(([x, y, z]) => [x + s * 0.023, y - 0.005, z]),
          0.022,
          7,
          trim
        )
    }
    for (const i of [from, to])
      b.tube(
        satin,
        skin[i].slice(16, -16).map((p) => lifted(p, 0.013)),
        0.006,
        6,
        trim
      )
    for (const i of [q, Math.round(9.25 * q)])
      b.tube(
        satin,
        skin[i].slice(12, -12).map((p) => lifted(p, 0.006)),
        0.018,
        7,
        dark
      )
    if (!exotic)
      for (let j = to + 2; j < end - 3; j++) {
        b.tube(
          satin,
          skin[j].slice(24, -24).map((p) => lifted(p, 0.005)),
          0.0015,
          4,
          0x262632
        )
      }
  }
  for (const s of [-1, 1]) {
    const at = (i, j) => skin[i][s > 0 ? j : skin[i].length - 1 - j]
    const rail = skin.map((_, i) => at(i, 4 * q))
    b.tube(paint, rail.slice(1, to + 2), suv ? 0.049 : exotic ? 0.03 : 0.034, local ? 10 : 5)
    // Sweep a painted quarter panel from the roof to the rear haunch.
    const pillar = skin.slice(to).map((row, j) => {
      const u = j / (end - to)
      const tip = 4.7 + (suv ? 0.48 : exotic ? 1.78 : 1.03) * u
      const edge = Math.max(1, 4.02 - (suv ? 4.45 : 6.35) * u)
      return Array.from({ length: 8 }, (_, k) => {
        const f = mix(edge, tip, k / 7) * q
        const a = at(j + to, Math.floor(f)),
          e = at(j + to, Math.ceil(f))
        const [x, y, z] = a.map((p, l) => mix(p, e[l], f % 1))
        return [x + s * (0.011 + 0.027 * u), y + 0.012, z]
      })
    })
    b.grid(paint, pillar, 0, false, s < 0)
    if (!local) continue
    const sideRail = skin.map((_, i) => at(i, 2 * q))
    b.tube(satin, sideRail, 0.019, 7, dark)
    if (suv || sedan)
      b.tube(
        alloy,
        sideRail.slice(2, -2).map(([x, y, z]) => [x + 0.016 * s, y + 0.003, z]),
        0.008,
        6,
        0xbac0ca
      )
    const seam = sedan || rally || suv ? skin.findIndex((row) => row[0][2] > 0.147) : to - 1
    b.grid(
      satin,
      [seam - 1, seam, seam + 1].map((i) =>
        Array.from({ length: 12 }, (_, k) => {
          const [x, y, z] = at(i, 6 + k)
          return [x * 1.015, y + 0.009, z]
        })
      ),
      0,
      false,
      s < 0,
      dark
    )
    if (suv || rally)
      b.tube(
        alloy,
        rail.slice(from, to + 1).map(([x, y, z]) => [x * 0.899, y + 0.083, z]),
        0.023,
        8,
        0x9a9faa
      )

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
      carbon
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
      s < 0
    )
    b.grid(satin, [ellipse(-0.609, 0.93), ellipse(-0.604, 0.864), ellipse(-0.602, 0)], 0, true, s < 0, dark)
    b.grid(
      alloy,
      [ellipse(-0.601, 0.792), ellipse(-0.592, 0.41), ellipse(-0.59, 0.005)],
      0,
      true,
      s < 0,
      0xb5c9d6
    )
  }
}

export function deck(b, paint, c, wing, local) {
  const { tail, h, blade, hyper, rally, suv, gt, exotic } = c
  const high = suv || rally
  // Rear deck, engine cover and cooling banks.
  if (local && exotic) {
    const hood = hyper ? satin : paint
    const xyz = (s, j, f) => [
      s * mix(0.64, 0.538, f) * j,
      tail + 0.066 + 0.072 * (1 - f) + 0.043 * (1 - j) - 0.05 * f * f,
      mix(1.16, 2.196, f),
    ]
    const levels = [0, 0.14, 0.35, 0.55, 0.74, 0.92, 1]
    for (const s of [-1, 1]) {
      b.grid(
        satin,
        levels.map((f) => [0, 0.45, 0.96, 1].map((j) => xyz(s, j, f))),
        1,
        false,
        s < 0,
        trim
      )
      for (let i = 0; i < 6; i++) {
        const v = 0.16 + 0.122 * i
        b.grid(
          hood,
          [-0.03, 0.005, 0.055, 0.071].map((d, k) =>
            [0.14, 0.223, 0.71, 0.84].map((j) => {
              const [x, y, z] = xyz(s, j, v + d)
              return [x, y + [0.002, 0.024, 0.029, 0.021][k], z - 0.067 * j]
            })
          ),
          1,
          false,
          s < 0,
          hyper ? 0x30333a : 0xffffff
        )
      }
      b.grid(
        paint,
        levels.map((f) => {
          const z = mix(0.345, 2.178, f),
            y = mix(h - 0.096, tail + 0.01, f),
            x = mix(c.roof - 0.137, 0.673, f)
          return [
            [s * (x - 0.112), y - 0.075, z],
            [s * (x - 0.068), y + 0.018, z],
            [s * x, y + 0.053, z],
            [s * (x + 0.077), y + 0.035, z],
            [s * (x + 0.204), tail - 0.042, z],
          ]
        }),
        1,
        false,
        s < 0
      )
    }
    b.grid(
      hood,
      levels.map((f) =>
        [-1, 0, 1].map((k) => {
          const [x, y, z] = xyz(k, 0.14, f)
          return [x, y + 0.04 - 0.026 * Math.abs(k), z]
        })
      ),
      1,
      false,
      false,
      hyper ? carbon : 0xffffff
    )
  }
  if (local && gt) {
    for (const side of [-1, 1]) {
      const at = (x, t) => [side * x, tail + 0.087 - 0.054 * t + 0.015 * (1 - x), 1.648 + t * 0.426]
      b.grid(
        satin,
        [0, 0.6, 1].map((t) => [0.04, 0.23, 0.458].map((x) => at(x, t))),
        1,
        false,
        false,
        trim
      )
      for (let j = 0; j < 10; j++) {
        const x = 0.06 + j * 0.042
        b.tube(satin, [at(x, 0.036), at(x, 0.56), at(x, 0.96)], 0.012, 6, 0x34373d)
      }
    }
  }
  // Moulded lip follows the full width of the boot, including the corners.
  const rootY = high ? h - 0.052 : tail + 0.001
  const span = high ? c.roof + 0.108 : c.rw - 0.18
  const xs = [-1, -0.963, -0.84, -0.63, -0.38, 0, 0.38, 0.63, 0.84, 0.963, 1]
  const lipZ = high ? (suv ? 1.718 : 1.627) : 2.263
  b.grid(
    high ? satin : paint,
    xs.map((u) => {
      const x = span * u,
        z = lipZ - (high ? 0.053 : 0.157) * u ** 4
      const y = rootY + (high ? -0.038 : 0.009) * u * u
      return [
        [x, y - 0.062, z - 0.208],
        [x, y + 0.003, z - 0.108],
        [x, y + 0.044, z + 0.009],
        [x, y + 0.043, z + 0.058],
        [x, y + 0.019, z + 0.048],
        [x, y - 0.044, z - 0.027],
      ]
    }),
    local ? 2 : 0,
    true,
    false,
    high ? carbon : 0xffffff
  )
  if (!wing) return
  if (!local) {
    const y = rootY + 0.32,
      z = high ? 1.95 : 2.16
    for (const k of [-1, 1])
      b.tube(
        satin,
        [
          [k * 0.49, rootY - 0.04, z - 0.19],
          [k * 0.52, y, z],
        ],
        0.031,
        5,
        trim
      )
    b.grid(
      satin,
      [-1.023, -0.61, 0, 0.61, 1.023].map((x) => [
        [x, y + 0.036 * x * x, z - 0.162],
        [x, y + 0.022 * x * x, z + 0.135],
        [x, y - 0.03, z + 0.131],
        [x, y - 0.04, z - 0.12],
      ]),
      0,
      true,
      false,
      carbon
    )
    return
  }
  const half = gt ? 1.072 : high ? 0.918 : blade ? 1.05 : 0.999
  const height = rootY + (gt ? 0.354 : blade ? 0.265 : high ? 0.126 : hyper ? 0.193 : 0.269)
  const z0 = high ? lipZ : gt ? 1.992 : 2.024
  // Airfoil with a thin trailing edge, paired necks and sculpted end plates.
  const section = (u) => {
    const y = height + u * u * (hyper ? 0.092 : 0.041),
      z = z0 + 0.124 * u * u
    return [
      [-0.153, 0.018],
      [-0.144, 0.039],
      [-0.078, 0.04],
      [0.06, 0.052],
      [0.155, 0.079],
      [0.158, 0.06],
      [0.044, 0.009],
      [-0.042, -0.008],
      [-0.128, -0.004],
    ].map(([dz, dy]) => [half * u, y + dy, z + dz])
  }
  b.grid(satin, xs.map(section), 2, true, false, 0x14161d)
  b.tube(
    alloy,
    xs.map((u) => section(u)[4]),
    0.004,
    6,
    0x65707a
  )
  for (const s of [-1, 1]) {
    const x = s * (gt ? 0.41 : exotic ? 0.55 : 0.492),
      z = z0 + 0.02
    const uprights = [
      [rootY - 0.044, 0.057, 0.132],
      [rootY + 0.057, 0.04, 0.102],
      [mix(rootY, height, 0.52), -0.069, 0.049],
      [height - 0.065, -0.103, 0.035],
      [height - 0.014, -0.079, 0.059],
      [height + 0.024, -0.014, 0.089],
    ]
    b.grid(
      satin,
      uprights.map(([y, dz, w]) => [
        [x - 0.017, y, z + dz - w],
        [x + 0.017, y, z + dz - w],
        [x + 0.017, y, z + dz + w],
        [x - 0.017, y, z + dz + w],
      ]),
      1,
      true,
      s < 0,
      carbon
    )
    const outline = [
      [-0.176, -0.034, 0.059],
      [-0.146, -0.059, 0.124],
      [-0.021, -0.067, 0.138],
      [0.146, 0.016, 0.166],
      [0.181, 0.055, 0.147],
    ]
    b.grid(
      satin,
      outline.map(([dz, lo, hi]) =>
        [
          [-0.014, lo],
          [0.011, lo],
          [0.011, hi],
          [-0.014, hi],
        ].map(([dx, dy]) => [s * (half + dx), height + dy, z0 + 0.124 + dz])
      ),
      1,
      true,
      s < 0,
      0x14161b
    )
    b.tube(
      paint,
      outline.map(([dz, lo, hi]) => [s * (half + 0.008), height + hi, z0 + 0.124 + dz]),
      0.006,
      6
    )
  }
}

// Form rounded bumper corners with a compound draw in plan and side
// elevation. Apply the same tool to the trim, lenses and painted returns,
// leaving the wheel openings and the structural points of the wing intact.
export function rollEnds(chassis, c) {
  const { gt, exotic } = c
  chassis.traverse((mesh) => {
    if (!mesh.geometry) return
    const g = mesh.geometry,
      v = g.attributes.position
    if (mesh.userData.tips) return
    for (let k = 0; k < v.count; k++) {
      const x = v.getX(k),
        y = v.getY(k),
        z = v.getZ(k),
        u = Math.abs(x),
        t = Math.abs(z)
      const front = z < 0
      if (t < 1.818 || (!front && y > c.tail + 0.098)) continue
      const end = front ? -1 : 1
      const reach = smooth(ramp(1.839, 2.33, t)),
        corner = smooth(ramp(0.59, 1.04, u))
      const lo = smooth(ramp(0.48, 0.094, y))
      const high = front ? c.hood - c.drop : c.tail
      const brow = smooth(ramp(high - 0.215, high + 0.045, y))
      const bevel = gt ? 0.099 : exotic ? 0.076 : 0.064
      const retreat =
        reach * (lo * (front ? 0.045 : 0.089) + brow * (front ? bevel : 0.059)) + corner * reach * 0.087
      const waisting = 0.127 * lo + 0.059 * brow + 0.064 * corner
      const mid = smooth(ramp(0.598, 0.178, u))
      const px = x * (1 - reach * waisting * (front ? 1 : 1 - 0.77 * mid))
      const pz = t - retreat * (front ? 1 : 1 - 0.72 * mid)
      const lift = lo * (front ? 0.046 : 0.137) * reach * (0.16 + 0.84 * corner)
      v.setXYZ(k, px, y + lift, end * pz)
    }
    g.computeVertexNormals()
    if (mesh.material.userData.body) {
      // Both grids share positions along the outer return. Average their
      // normals there so metallic highlights wrap around the seam.
      const rim = new Map(),
        normal = g.attributes.normal
      const v1 = new T.Vector3(),
        v2 = new T.Vector3()
      for (let j = 0; j < v.count; j++) {
        if (Math.abs(v.getZ(j)) < 1.95) continue
        const key = [v.getX(j), v.getY(j), v.getZ(j)].map((x) => Math.round(x * 100000)).join('/')
        if (!rim.has(key)) {
          rim.set(key, j)
          continue
        }
        const k = rim.get(key)
        v1.fromBufferAttribute(normal, j)
        v2.fromBufferAttribute(normal, k)
        if (v1.dot(v2) < -0.15) continue
        v1.add(v2).normalize()
        normal.setXYZ(j, v1.x, v1.y, v1.z)
        normal.setXYZ(k, v1.x, v1.y, v1.z)
      }
    }
    g.computeBoundingSphere()
  })
}
