import { nila, circuit } from './nila.js'
import * as T from './three.js'
import {
  Geo,
  group,
  dispose,
  texture,
  board,
  std,
  add,
  neon,
  chrome,
  glass,
  plain,
  shadow,
  tau,
} from './geo.js'
import {
  edges,
  links,
  signals,
  green,
  X,
  Z,
  places,
  nodes,
  rng,
  clamp,
  dist,
  move,
  nearest,
  onRoad,
} from './network.js'

const W = 0xffffff,
  stone = 0xb2b0ab,
  dark = 0x2b3344
const v = (p, y = 0) => [p.x, p.h + y, p.z]
function strip(g, p, q, l, r, y, c, m, u = 1, t = 1) {
  g.face(v(move(p, l), y), v(move(p, r), y), v(move(q, r), y), v(move(q, l), y), c, m, u, t)
}
function grain(tone, tiled = false) {
  return texture(256, 256, (c, w, h) => {
    const rnd = rng(352)
    c.fillStyle = tone
    c.fillRect(0, 0, w, h)
    const pixels = c.getImageData(0, 0, w, h)
    for (let j = 0; j < pixels.data.length; j += 4) {
      const a = (rnd() - 0.5) * 39
      for (let k = 0; k < 3; k++) pixels.data[j + k] += a
    }
    c.putImageData(pixels, 0, 0)
    if (tiled) {
      c.strokeStyle = '#28243358'
      for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) c.strokeRect(i * 32, k * 32, 32, 32)
    } else {
      for (let i = 0; i < 210; i++) {
        c.fillStyle = i % 2 ? '#00000008' : '#c9bbc909'
        c.fillRect(rnd() * 256, rnd() * 256, rnd() * 8, rnd() * 130)
      }
    }
  })
}
const road = std({ map: grain('#505160'), roughness: 0.62 }),
  paving = std({ map: grain('#c0b9ad', true) })
const paint = std({ map: grain('#eeeeee'), roughness: 0.5 }),
  grass = std({ map: grain('#7c995a') })
function curtain(i) {
  const draw = (c, w, h, light) => {
    const rnd = rng(i + 8)
    c.fillStyle = light ? '#000' : ['#34465d', '#727889', '#173048', '#906c5a'][i]
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 8; j++)
      for (let k = 0; k < 6; k++) {
        const x = k * 43,
          y = j * 32,
          lit = rnd() < 0.27,
          tmp = rnd()
        c.fillStyle = light
          ? lit
            ? tmp < 0.6
              ? '#ffbb67'
              : '#86ceff'
            : '#000'
          : tmp > 0.6
            ? '#536b82'
            : '#2d4056'
        c.fillRect(x + 3, y + 3, 38, i === 1 ? 21 : 26)
        c.fillStyle = light ? '#040405' : '#2c3a4b'
        c.fillRect(x + 20, y + 3, 1, 26)
        if (!light) {
          c.fillStyle = '#d2d6ed88'
          c.fillRect(x, y, 42, 2)
        }
      }
  }
  return std({
    map: texture(256, 256, (...a) => draw(...a, false)),
    emissiveMap: texture(256, 256, (...a) => draw(...a, true)),
    emissive: W,
    metalness: 0.25,
    roughness: 0.36,
  })
}
const facades = [0, 1, 2, 3].map(curtain)
function palm(b, x, z, h = 9, y = 0) {
  b.pipe([x, y, z], [x + 0.46, y + h, z], 0.28, 0.13, 0x74543a, plain, 6, false)
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4,
      r = 2.45 + (j % 4) * 0.46
    const pt = (d, height, m) => [
      x + 0.46 + Math.sin(a) * d + m * Math.cos(a),
      y + h + height,
      z + Math.cos(a) * d - m * Math.sin(a),
    ]
    const c = [0x207052, 0x477f36, 0x84ad42][j % 3]
    for (let s of [-1, 1]) {
      const A = pt(0, 0, 0),
        B = pt(r * 0.53, 0.73, 0.49 * s),
        C = pt(r, -0.35 - j * 0.124, 0),
        D = pt(r * 0.52, 1, 0)
      b.face(A, B, C, D, c)
      b.face(D, C, B, A, c)
    }
  }
  b.floor(x, y + 0.01, z, 4, 4, W, shadow)
}
function fir(b, x, y, z, h) {
  b.box(x, y + h * 0.28, z, 0.42, h * 0.6, 0.42, 0x545135)
  for (let k = 0; k < 3; k++)
    b.pipe(
      [x, y + h * (0.18 + k * 0.18), z],
      [x, y + h * (0.74 + 0.16 * k), z],
      h * (0.24 - k * 0.04),
      0.04,
      [0x1c4740, 0x266042, 0x3d764c][k],
      plain,
      6,
      false,
    )
}
function billboard(b, p, w, height, y, text, bg, fg) {
  const q = (r, Y) => v(move(p, r), Y)
  b.face(q(-w / 2, y), q(w / 2, y), q(w / 2, y + height), q(-w / 2, y + height), W, board(text, bg, fg))
}
const shopNames = [
  'SAGARA',
  'LUMEN',
  'KOPI 99',
  'SORA',
  'VELO',
  'ARUNA FM',
  'METRO',
  'NOIR',
  'BAY HOTEL',
  'HORIZON',
  'PLAZA',
  'STUDIO',
]
function tower(b, x, z, w, d, h, style, kind, angle = 0) {
  const skin = facades[style % 4]
  const tier = (x, z, w, d, y, h) => {
    b.box(x, y + h / 2, z, w, h, d, W, skin, angle, w / 19, h / 25)
    b.box(x, y + h + 0.17, z, w + 0.7, 0.47, d + 0.7, 0xd0cfc6, plain, angle)
  }
  b.floor(x, 0.025, z, w + 22, d + 22, W, shadow)
  b.box(x, 2.9, z, w + 2, 5.8, d + 2, 0x49596b, glass, angle)
  b.box(x, 5.68, z, w + 3, 0.34, d + 3, 0xbab9bc, plain, angle)
  for (let s of [-1, 1])
    for (let k = -2; k <= 2; k++) {
      b.box(x + k * w * 0.216, 2.7, z + s * (d / 2 + 1.08), 0.51, 5.5, 0.45, stone)
      b.box(x + s * (w / 2 + 1.12), 2.7, z + k * d * 0.216, 0.42, 5.5, 0.54, stone)
    }
  if (kind === 0) {
    tier(x, z, w, d, 5.85, h * 0.51)
    tier(x, z, w * 0.77, d * 0.77, 6 + h * 0.51, h * 0.32)
    tier(x, z, w * 0.49, d * 0.49, 6.2 + h * 0.83, h * 0.17)
    b.pipe([x, h + 6, z], [x, h + 16, z], 0.5, 0.1, dark)
  } else if (kind === 1) {
    for (let i = 0; i < 4; i++) {
      tier(x, z, w - 0.7 * i, d - 0.7 * i, 6 + (h * i) / 4, h / 4)
      b.box(x, 5.93 + (h * i) / 4, z, w + 1, 0.18, d + 1, style % 2 ? 0x66e2ff : 0xffcd86, neon)
    }
  } else if (kind === 2) {
    tier(x, z, w * 0.62, d, 5.8, h)
    tier(x - w * 0.33, z, w * 0.28, d * 0.83, 5.8, h * 0.69)
    for (let s of [-1, 1]) b.box(x + s * w * 0.297, 6 + h / 2, z, 1.76, h + 2, d + 0.41, stone)
  } else {
    tier(x, z, w, d, 5.83, h)
    for (let i = 0; i < Math.min(12, h / 4); i++) b.box(x, 9 + i * 3.88, z, w + 1, 0.3, d + 1, 0xe3dbd2)
  }
  b.box(x, h + 6.6, z, 6, 1.7, 7, dark)
  const txt = shopNames[style % shopNames.length]
  billboard(b, { x, z: z + d / 2 + 1.41, h: 0, yaw: 0 }, 10, 2.22, 3.05, txt)
  billboard(b, { x: x + w / 2 + 1.48, z, h: 0, yaw: -Math.PI / 2 }, 10, 2.22, 3.05, txt)
}
function home(b, x, z, style) {
  const wall = [0xf1e6da, 0xd2dbda, 0xefba8c, 0xd3cbad][style],
    h = style % 2 ? 6.6 : 3.65
  b.box(x, h / 2, z, 20, h, 15, wall)
  for (let side of [-1, 1]) {
    b.box(x - 4, 1.9, z + side * 7.56, 8, 2.41, 0.16, 0x335369, glass)
    b.box(x + 4, 1.56, z + side * 7.57, 2.2, 3.09, 0.19, 0x76503a)
    if (h > 5) b.box(x, h - 1.53, z + side * 7.57, 17, 1.75, 0.17, 0x597687, glass)
    b.box(x + side * 10.1, 2.1, z, 0.23, 1.83, 10, 0x48647a, glass)
    const y = h + 0.1,
      d = z + side * 8.21
    const corners = [
      [x - 11, y, d],
      [x + 11, y, d],
      [x + 8, y + 3, z],
      [x - 8, y + 3, z],
    ]
    b.face(...(side > 0 ? corners : corners.reverse()), style % 2 ? 0x524851 : 0xad5d42)
    b.face(
      [x + side * 11, y, z + side * 8.21],
      [x + side * 11, y, z - side * 8.21],
      [x + side * 8, y + 3, z],
      [x + side * 8, y + 3, z],
      0x99543b,
    )
  }
  b.box(x + 5, 0.26, z + 11, 9, 0.5, 5, stone)
  b.floor(x, 0.038, z, 34, 27, W, shadow)
}

function roadWork(bucket, e) {
  const w = e.width,
    high = e.zone === 5 || e.zone === 1 || e.zone === 2 || e.h > 0 || e.id === 'D0J' || e.id === 'NA4'
  const bays = places.filter((a) => a.edge === e)
  const wall = (s, p, q) => bays.every((v) => v.side !== s || Math.abs((p.s + q.s) * 0.5 - v.s) > 26)
  const tunnel = e.id === 'KA0'
  for (let i = 0; i < e.samples.length - 1; i++) {
    const p = e.samples[i],
      q = e.samples[i + 1],
      g = bucket(p.x, p.z)
    const atNode = p.s < 11 || p.s > e.len - 15
    strip(g, p, q, -w, w, 0.05, 0xffffff, road, 1, 1)
    if (e.id === 'PQ' && Math.abs((p.s + q.s) * 0.5 - 120) < 59) continue
    if (e.zone === 5 && !atNode) circuit(g, e, p, q, i, strip, paint)
    if (!atNode) {
      strip(g, p, q, -0.14, 0.14, 0.077, 0xffbd47, paint)
      if (i % 2 === 0)
        for (let s of [-1, 1])
          if (w >= 8.8) strip(g, p, q, s * w * 0.5 - 0.072, s * w * 0.5 + 0.072, 0.081, 0xffffff, paint)
    }
    for (let s of [-1, 1]) {
      const side = s * w,
        open = !wall(s, p, q)
      if (!atNode && !open) strip(g, p, q, side - 0.5, side - 0.31, 0.082, W, paint)
      if (open)
        strip(g, p, q, Math.min(side, s * (w + 12)), Math.max(side, s * (w + 12)), 0.044, 0xe6e4ee, road)
      if (!atNode && !open) {
        if (high) {
          const a = move(p, side),
            b = move(q, side)
          g.face(v(a, -1.3), v(b, -1.3), v(b, 0.71), v(a, 0.71), stone, plain)
          g.face(v(b, -1.3), v(a, -1.3), v(a, 0.71), v(b, 0.71), stone, plain)
          g.pipe(v(a, 0.74), v(b, 0.74), 0.115, 0.115, 0xa2a9be, plain, 4, false)
          if (i % 3 === 0) g.box(a.x, a.h + 0.88, a.z, 0.14, 0.22, 0.22, 0xffba58, neon)
        } else {
          strip(g, p, q, Math.min(side, side + 4 * s), Math.max(side, side + 4 * s), 0.102, W, paving)
          g.pipe(
            v(move(p, side), 0.08),
            v(move(q, side), 0.08),
            0.14,
            0.14,
            i % 2 === 0 ? 0xb4bec8 : 0x424756,
            plain,
            4,
            false,
          )
        }
      }
      if (
        !(tunnel && p.s > 152 && p.s < 524) &&
        i % 7 === 0 &&
        i % 14 === (s === 1 ? 0 : 7) &&
        !atNode &&
        !open
      ) {
        const o = move(p, s * (w + 0.5)),
          l = move(p, s * (w - 2.6))
        g.pipe(v(o), v(o, 8.7), 0.139, 0.07, dark, plain, 6, false)
        g.pipe(v(o, 8.67), v(l, 9.14), 0.092, 0.092, dark, plain, 5, false)
        g.box(l.x, l.h + 9, l.z, 1.84, 0.13, 0.46, 0xffe4ac, neon, -p.yaw)
      }
    }
    if (high && p.h > 2 && i % 8 === 0) {
      g.box(p.x, p.h - 1.3, p.z, w * 2, 1.46, 3.7, 0x787f88, plain, -p.yaw)
      g.pipe([p.x, -8, p.z], v(p, -1.5), 1.75, 2.1, stone)
    }
    if (tunnel && p.s > 160 && p.s < 515) {
      const pt = (p, j) => v(move(p, Math.cos((j * Math.PI) / 10) * 11.7), Math.sin((j * Math.PI) / 10) * 9.8)
      for (let j = 0; j < 10; j++) {
        const a = pt(p, j),
          b = pt(p, j + 1),
          c = pt(q, j + 1),
          d = pt(q, j)
        g.face(a, b, c, d, 0x393e4e)
        g.face(d, c, b, a, 0x555d69)
        if (i % 4 === 0) g.pipe(a, b, 0.18, 0.18, 0x98a8bf, plain, 4, false)
        if (j === 3 || j === 7) g.pipe(a, d, 0.098, 0.098, 0xffe7ac, neon, 4, false)
      }
    }
  }
}
function suspension(b) {
  for (let x of [-180, -440]) {
    for (let s of [-1, 1]) {
      const low = [x, 19, -970 + 12.1 * s],
        peak = [x, 99, -970 + 1.5 * s]
      b.pipe(low, peak, 1.9, 1.03, 0xc5d1eb, plain, 8)
      b.pipe([x, 20, -970 + 12.96 * s], [x, 99, -970 + 2.47 * s], 0.26, 0.18, 0xa691ff, neon)
      for (let j = -7; j <= 7; j++)
        if (j) {
          b.pipe(
            [x, 99 - Math.abs(j) * 2, -970 + 2.9 * s],
            [x + j * 16, 22, -970 + 10.76 * s],
            0.114,
            0.11,
            0xd8eaff,
            plain,
            5,
            false,
          )
        }
    }
    b.box(x, 100, -970, 3.52, 2.8, 6, 0xe0e4ef)
  }
}
function station(b, p) {
  const yaw = p.yaw + (p.side * Math.PI) / 2,
    front = { ...move(p, 11.3 * p.side), yaw }
  const center = move(p, 16.3 * p.side),
    color = {
      garage: 0x67edef,
      fuel: 0xffb837,
      shop: 0x96f5a3,
      dealer: 0xcf90ff,
      taxi: 0xffd646,
      park: 0x5faaff,
    }[p.kind]
  if (p.kind !== 'park') {
    b.box(center.x, p.h + 3.11, center.z, 21, 6.42, 9, 0x415266, glass, -yaw)
    b.box(center.x, p.h + 6.54, center.z, 22, 0.49, 10, 0xe6dfce, plain, -yaw)
    b.box(center.x, p.h + 5.67, center.z, 21.5, 0.21, 9.55, color, neon, -yaw)
    if (p.kind === 'fuel') {
      const canopy = move(p, 1 * p.side)
      b.box(canopy.x, p.h + 5.72, canopy.z, 21, 0.54, 11, 0x314b62, plain, -yaw)
      b.box(canopy.x, p.h + 5.45, canopy.z, 21, 0.09, 11, color, neon, -yaw)
      for (let k of [-1, 1]) {
        const q = move(p, p.side * 5.9, 8 * k)
        b.box(q.x, p.h + 2.8, q.z, 0.67, 5.6, 0.66, 0xdee0e1)
        b.box(q.x, p.h + 1.02, q.z, 1.2, 2.04, 1.6, 0xc94c2c)
      }
    }
    billboard(b, front, 12, 2.5, 3, p.name.toUpperCase())
  }
  const sign = move(p, 5.6 * p.side, 10)
  b.pipe(v(sign, -2), v(sign, 5.5), 0.133, 0.13, dark)
  for (const side of [0, Math.PI]) {
    const q = { ...sign, yaw: p.yaw + side }
    billboard(
      b,
      move(q, 0, -0.15),
      4.6,
      1.23,
      4.33,
      p.kind === 'park' ? 'P  /  PARKIR' : p.name.toUpperCase(),
      '#101e36',
    )
  }
  const edge = p.edge
  for (let z = -5; z < 5; z++) {
    const a = onRoad(edge, p.s + z),
      c = onRoad(edge, p.s + z + 1)
    for (let r of [-2.55, 2.55])
      strip(
        b,
        a,
        c,
        edge.width * p.side + 4 * p.side + r - 0.1,
        edge.width * p.side + 4 * p.side + r + 0.1,
        0.118,
        color,
        neon,
      )
    if (z === -5 || z === 4)
      strip(b, a, c, p.side * (edge.width + 4) - 2.52, p.side * (edge.width + 4) + 2.52, 0.115, color, neon)
  }
}
function terrain(scene) {
  const rnd = rng(12046),
    g = new Geo(),
    patches = []
  // Slopes are fitted to the same sampled centreline as the driving physics.
  function sample(x, z) {
    const d = nearest({ x, z }, true)
    const ridge = 52 + 31 * Math.sin(x * 0.009) + 26 * Math.sin(z * 0.012) + 14 * Math.sin((x + z) * 0.023)
    const fall = clamp((-x - 500) / 280, 0, 1)
    let y = fall * ridge - 3
    if (d && d.edge.zone !== 1 && d.d < 64) {
      const angle = Math.min(1, Math.max(0, (d.d - 25) / 39))
      y = (1 - angle) * (d.h - 1.5) + angle * y
    }
    if (d?.edge.zone === 1 && d.d < 57) y = Math.min(y, d.h - 3 + Math.max(0, d.d - 29) * 0.63)
    return [x, y, z]
  }
  for (let x = -1740; x < -408; x += 144)
    for (let z = -1190; z < 920; z += 144) {
      let rows = []
      for (let i = 0; i <= 12; i++) {
        const row = []
        for (let j = 0; j <= 12; j++) {
          const pt = sample(x + i * 12, z + j * 12)
          row.push(pt)
          if (i && j) {
            const a = rows[i - 1][j],
              b = pt,
              c = row[j - 1],
              d = rows[i - 1][j - 1]
            const col =
              Math.abs(d[1] - b[1]) > 11
                ? 0x60665c
                : [0x47663f, 0x577747, 0x58714b, 0x526b42][Math.floor(rnd() * 4)]
            g.face(a, b, c, d, col)
            if (rnd() < 0.24 && pt[1] > 0 && (nearest({ x: pt[0], z: pt[2] }, true)?.d ?? 100) > 29)
              fir(g, pt[0], pt[1] - 1, pt[2], 6 + rnd() * 8)
          }
        }
        rows.push(row)
      }
      patches.push({ x: x + 72, z: z + 72, root: g.build(scene, false) })
    }
  return (p, level) => {
    const cutoff = [455, 594, 800][level]
    for (const t of patches) t.root.visible = dist(t, p) < cutoff
  }
}

export function world(scene) {
  const groups = new Map(),
    sides = [],
    rnd = rng(315)
  function bucket(x, z) {
    const i = Math.floor((x + 20) / 165),
      j = Math.floor((z + 20) / 165),
      key = i * 100 + j
    if (!groups.has(key)) groups.set(key, { x: i * 165 + 62, z: j * 165 + 62, geom: new Geo(), jobs: [] })
    return groups.get(key).geom
  }
  function defer(x, z, fn) {
    bucket(x, z)
    const id = Math.floor((x + 20) / 165) * 100 + Math.floor((z + 20) / 165)
    groups.get(id).jobs.push(fn)
  }
  function clear(x, z, r) {
    const p = { x, z }
    return places.every((q) => dist(p, q) > r + 17) && (nearest(p, true)?.d ?? Infinity) > r + 11
  }
  const ground = new Geo()
  ground.floor(-48, -0.067, 227, 842, 1422, W, grass, 0, 72, 125)
  ground.floor(388, -0.19, 191, 51, 1433, 0xe4c992)
  ground.floor(-524, -0.38, 157, 176, 1235, 0x789455)
  ground.floor(-1113, -2, -932, 752, 434, 0x658257)
  // Distant ridges fall away behind the water and town.
  for (let i = 0; i < 68; i++) {
    const t = (tau * i) / 68,
      x = -510 + (Math.cos(t) > 0 ? 2690 : 2050) * Math.cos(t),
      z = 1900 * Math.sin(t)
    ground.pipe([x, -18, z], [x + 18, 71 + 160 * rnd(), z], 328, 24, 0x405970, plain, 9)
  }
  ground.build(scene, false)
  const updateTerrain = terrain(scene)
  for (const e of edges) roadWork(bucket, e)
  suspension(bucket(-300, -970))
  for (const n of Object.values(nodes)) {
    const b = bucket(n.x, n.z)
    if (n.h > 0) b.box(n.x, n.h - 0.52, n.z, 22, 1, 22, 0x454752)
    else b.floor(n.x, 0.062, n.z, 20, 20, W, road, 0, 1, 2)
    if (!signals.includes(n)) continue
    for (let i = 0; i < 4; i++) {
      const yaw = (i * Math.PI) / 2,
        p = { ...n, yaw },
        vert = i % 2 === 0
      const base = move(p, -11.3, -12.3),
        head = move(p, -4, -12.3)
      b.pipe(v(base), v(base, 7.6), 0.14, 0.098, dark)
      b.pipe(v(base, 7.56), v(head, 7.56), 0.092, 0.08, dark)
      b.box(head.x, 6.65, head.z, 0.71, 1.83, 0.48, 0x101520, plain, -yaw)
      const unit = group(scene)
      const loc = move(head, 0, -0.26)
      const lamp = new T.MeshBasicMaterial({ toneMapped: false })
      const bulb = add(unit, new T.Mesh(new T.SphereGeometry(0.24, 8, 6), lamp), loc.x, 6.98, loc.z)
      sides.push({ n, vert, bulb, unit, lamp })
      if (
        !n.links.some(
          (l) => Math.abs(deltaAngle(yaw, Math.atan2(n.x - nodes[l.to].x, nodes[l.to].z - n.z))) < 0.22,
        )
      )
        continue
      for (let j = 0; j < 17; j++) {
        const o = move(p, j - 8, -12.55)
        b.floor(o.x, 0.098, o.z, 0.57, 2.4, 0xedebd9, paint, -yaw)
      }
      const line = move(p, -4.7, -15)
      b.floor(line.x, 0.098, line.z, 9.4, 0.32, W, paint, -yaw)
    }
  }
  function deltaAngle(a, b) {
    return Math.atan2(Math.sin(a - b), Math.cos(a - b))
  }
  for (let p of places) station(bucket(p.x, p.z), p)
  // District blocks get varying footprints, setbacks and a garden at the centre.
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++) {
      const x = X[i],
        z = Z[j],
        dx = X[i + 1] - x,
        dz = Z[j + 1] - z
      const b = bucket(x + 110, z + 120)
      if (j < 3) b.floor(x + dx / 2, -0.016, z + dz / 2, dx - 20, dz - 20, W, paving, 0, 32, 32)
      for (let k = 0; k < 4; k++)
        for (let l = 0; l < 4; l++) {
          const a = x + 43 + ((dx - 86) * k) / 3,
            c = z + 43 + ((dz - 86) * l) / 3
          const w = 25 + rnd() * 14,
            d = 26 + rnd() * 12,
            h = 14 + rnd() ** 1.65 * (i === 1 || i === 2 ? 113 : 57),
            id = Math.floor(12 * rnd()),
            kind = Math.floor(4 * rnd())
          if (!clear(a, c, 25)) continue
          if (j === 3) {
            defer(a, c, (g) => home(g, a, c, id % 4))
            continue
          }
          if (k > 0 && k < 3 && l > 0 && l < 3) {
            if (k === 1 && l === 1) {
              const mx = x + dx / 2,
                mz = z + dz / 2
              b.floor(mx, 0.025, mz, 76, 75, W, grass, 0, 12, 12)
              b.pipe([mx, 0, mz], [mx, 6, mz], 21, 28, stone, plain, 14)
              b.pipe([mx, 6, mz], [mx, 12, mz], 27, 15, 0x4598bd, glass, 14)
            }
            continue
          }
          defer(a, c, (g) => tower(g, a, c, w, d, h, id, kind))
        }
    }
  for (const x of X)
    for (let z = -400; z < 836; z += 26) {
      for (let k of [-1, 1]) {
        const a = x + 16.25 * k
        if (!clear(a, z, 3)) continue
        const h = 7 + rnd() * 6
        defer(a, z, (b) => palm(b, a, z, h))
      }
    }
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 18; i++) {
      const x = -358 + i * 37,
        z = 609 + j * 45
      if (!clear(x, z, 17)) continue
      const id = Math.floor(rnd() * 4)
      defer(x, z, (b) => {
        home(b, x, z, id)
        fir(b, x - 12, 0, z + 7, 8)
      })
    }
  // Landmarks: paired spires, Amerta water tank, port cranes, mountain observatory.
  const city = bucket(21, -70)
  for (const x of [12, 48]) {
    city.pipe([x, 8, -60], [x, 167, -60], 17, 10, 0xa0c7ff, facades[0], 10)
    city.pipe([x, 166, -60], [x, 197, -60], 6, 0.32, 0x9aa1c1, chrome, 10)
    city.pipe([x, 12, -47], [x, 162, -50], 0.64, 0.35, 0x9bebff, neon)
  }
  city.box(30, 98, -60, 40, 6, 10, 0x2d536c, glass)
  const tank = bucket(-43, 659)
  for (let s of [-1, 1])
    for (let k of [-1, 1])
      tank.pipe([-43 + s * 6, 0, 659 + k * 6], [-43 + s * 4, 21, 659 + k * 4], 0.49, 0.42, dark)
  tank.pipe([-43, 19, 659], [-43, 28, 659], 7, 7, 0xfdc481, plain, 16)
  tank.pipe([-43, 28, 659], [-43, 32, 659], 8, 0.19, 0x784239, plain, 16)
  for (let j = 0; j < 4; j++) {
    const z = -440 + j * 53,
      x = 414,
      b = bucket(x, z)
    b.box(x, -0.83, z, 72, 1.7, 53, 0x575a63)
    b.box(x, 20, z, 4, 40, 4, 0xe97139)
    b.box(x + 9, 32, z, 71, 2.1, 2, 0xf39243)
    for (let s of [-1, 1]) b.pipe([x, 40, z], [x + 9 + s * 32, 33, z], 0.19, 0.19, dark)
    for (let k = 0; k < 6; k++)
      b.box(
        x - 22 + (k % 2) * 8,
        2.6,
        z + 14 - Math.floor(k / 2) * 12,
        6,
        5,
        10,
        [0x466490, 0xc55337, 0x3c838c][k % 3],
      )
  }
  const obs = bucket(-1402, -420)
  obs.pipe([-1402, 0, -420], [-1402, 166, -420], 12, 5, stone)
  obs.pipe([-1402, 166, -420], [-1402, 173, -420], 3, 21, 0xeae5f9, plain, 22)
  obs.pipe([-1402, 166, -420], [-1402, 180, -420], 0.67, 0.38, 0xc34233)
  for (let i = 0; i < 19; i++) {
    let x = 495 + rnd() * 457,
      z = -340 + rnd() * 1030
    if (Math.abs(z - 60) < 37 || Math.abs(z - 300) < 37 || x > 680) continue
    const b = bucket(x, z)
    b.pipe([x, -2.6, z], [x, 0.68, z], 3, 5, 0xeae4d4, plain)
    b.pipe([x, 0.4, z], [x, 19, z], 0.094, 0.08, dark)
    b.face([x, 0.78, z], [x, 0.78, z + 7], [x, 18, z], [x, 18, z], 0xebe6ce)
  }
  for (let i = 0; i < 44; i++) {
    const x = 384 + rnd() * 14,
      z = -195 + i * 22
    if (Math.abs(z - 60) < 16 || Math.abs(z - 300) < 16) continue
    const b = bucket(x, z)
    b.pipe([x, -0.2, z], [x, 2.52, z], 0.06, 0.048, dark)
    b.pipe([x, 2, z], [x, 2.88, z], 2.21, 0.08, i % 2 ? 0xffad47 : 0xf9eacf)
  }
  const spin = nila(scene, bucket, road, tower)
  const all = [...groups.values()]
  for (const cell of all) {
    cell.root = cell.geom.build(scene)
    delete cell.geom
  }
  function update(p, level, clock, night, wet) {
    spin(p, clock, level)
    updateTerrain(p, level)
    for (const c of all) {
      let d = dist(c, p)
      c.root.visible = d < [325, 445, 665][level]
      if (c.jobs.length && !c.details && d < [295, 395, 555][level]) {
        const b = new Geo()
        for (const fn of c.jobs) fn(b)
        c.details = b.build(c.root)
      }
      if (c.details && d > [520, 710, 920][level]) {
        dispose(c.details)
        c.details = null
      }
      if (c.details) c.details.visible = d < [295, 395, 555][level]
    }
    for (let f of facades) f.emissiveIntensity = night * 1.89
    road.roughness = 0.74 - wet * 0.53
    road.metalness = 0.056 + wet * 0.36
    for (let l of sides) {
      l.unit.visible = dist(p, l.n) < 235
      if (!l.unit.visible) continue
      const on = green(l.n, clock, l.vert)
      l.bulb.position.y = on ? 6.19 : 7.12
      l.lamp.color.setHex(on ? 0x24ff96 : 0xff2847)
    }
  }
  return update
}
