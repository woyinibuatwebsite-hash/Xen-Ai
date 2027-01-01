import { hillside } from './highland.js'
import { lightPool } from './pavement.js'
import * as T from './three.js'
import { Geo, std, plain, chrome, neon, texture, board, add } from './geo.js'
import { links, move, rng, nearest, places, dist, onRoad, clamp, mix } from './network.js'
import { tower } from './architecture.js'
import { sheltered } from './trips.js'

const W = 0xffffff,
  iron = 0x26323e
const both = (opts) =>
  new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false, vertexColors: true, ...opts })
const glow = both({
  map: texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (let [r, a] of [
      [0, 0.68],
      [0.09, 0.45],
      [0.36, 0.14],
      [0.65, 0.072],
      [1, 0],
    ])
      g.addColorStop(r, 'rgba(255,255,255,' + a + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  }),
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
})
glow.forceSinglePass = true
const tunnelMats = [false, true].map((day) =>
  both({
    map: texture(512, 384, (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      const rand = rng(7)
      for (let [v, col] of [
        [0, day ? '#747373' : '#2c3441'],
        [0.26, day ? '#c3c0b6' : '#57667a'],
        [0.85, day ? '#999482' : '#414859'],
        [1, '#1d222b'],
      ])
        grad.addColorStop(v, col)
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 7; j++) {
          c.fillStyle = 'rgba(15,26,34,' + rand() * 0.13 + ')'
          c.fillRect(i * 43, j * 56, 43, 56)
          c.strokeStyle = '#10162839'
          c.strokeRect(i * 43, j * 56, 43, 56)
        }
      c.fillStyle = day ? '#fa5e12' : '#fff2b3'
      c.fillRect(0, 182, w, day ? 66 : 30)
      c.fillRect(0, 255, w, 5)
      c.fillStyle = '#161921'
      c.fillRect(0, 318, w, 66)
      c.fillStyle = '#bfcbd7'
      c.fillRect(0, 323, w, 4)
      c.fillStyle = '#1c27309b'
      c.fillRect(0, 0, 5, h)
      for (let i = 0; i < 200; i++) {
        c.fillStyle = '#16141309'
        c.fillRect(rand() * w, rand() * h, rand() * 3, rand() * 100)
      }
    }),
  })
)
const roof = both({
  map: texture(256, 256, (c, w, h) => {
    c.fillStyle = '#2f3844'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#13181d'
    for (let i = 0; i < 32; i++) c.fillRect(i * 8, 0, 2, h)
    c.fillStyle = '#151b21'
    c.fillRect(0, 0, w, 8)
    c.fillStyle = '#626773'
    c.fillRect(0, 7, w, 3)
  }),
})
const laneMark = both({})
const point = (p, r, y, f = 0) => {
  const a = move(p, r, f)
  return [a.x, a.h + y, a.z]
}
function panel(g, p, l, r, lo, hi, mat, col = W) {
  g.face(point(p, l, lo), point(p, r, lo), point(p, r, hi), point(p, l, hi), col, mat)
}
function band(g, p, q, l, r, y, h, tint, mat) {
  g.face(point(p, l, y), point(q, l, y), point(q, r, h), point(p, r, h), tint, mat)
}
export function tunnelSection(g, e, p, q, i) {
  const w = e.width + 0.25
  const day = e.id === 'D0J',
    wall = tunnelMats[+day]
  const k = day ? 0xff8834 : 0xf9fbff
  for (const side of [-1, 1]) {
    const x = side * w
    band(g, p, q, x, x, -0.35, 4.85, W, wall)
    band(g, p, q, x, x * 0.8, 4.85, 6.11, 0x8c98aa, roof)
    band(g, p, q, x * 0.8, 0, 6.11, 6.55, 0x94a1b3, roof)
    for (const frac of [0.33, 0.73]) {
      const y = frac === 0.33 ? 6.24 : 5.99
      band(g, p, q, x * frac - 0.32, x * frac + 0.32, y, y, iron, laneMark)
      if (i % 2 === 0 || day) {
        const a = onRoad(e, mix(p.s, q.s, 0.12)),
          b = onRoad(e, mix(p.s, q.s, 0.88))
        for (const d of [-0.11, 0.11])
          band(g, a, b, x * frac + d - 0.078, x * frac + d + 0.078, y - 0.047, y - 0.047, W, laneMark)
        if (frac === 0.73) panel(g, a, x * frac - 2.3, x * frac + 2.3, y - 0.91, y + 0.94, glow, 0x98b6dc)
      }
    }
    band(g, p, q, x - side * 0.33, x - side * 0.29, 0.84, 0.91, k, laneMark)
    if (i % 3 === 0) {
      // Paired lacquered chevrons guide traffic through the bend in both directions.
      const o = move(p, x - side * 0.63)
      for (const dir of [0, Math.PI]) {
        const a = { ...o, yaw: o.yaw + dir }

        panel(g, a, -0.53, 0.53, 1.25, 2.54, laneMark, 0xe33419)
        const z = side * (dir ? -1 : 1)
        for (let n of [-1, 1]) {
          const pt = (u, y) => point(a, u * z, y, -0.043)
          g.face(
            pt(-0.39, 1.89),
            pt(0.035, 1.89),
            pt(0.45, 1.89 + 0.57 * n),
            pt(0.03, 1.89 + 0.57 * n),
            W,
            laneMark
          )
        }
      }
    }
    if (i % 8 === 0) {
      g.pipe(
        point(p, x - 0.14 * side, 0.4),
        point(p, x - 0.14 * side, 4.84),
        0.13,
        0.13,
        iron,
        plain,
        6,
        false
      )
      g.pipe(point(p, x, 4.8), point(p, x * 0.79, 6.1), 0.13, 0.13, iron, plain, 6, false)
      g.pipe(point(p, x * 0.79, 6.1), point(p, 0, 6.54), 0.13, 0.13, iron, plain, 6, false)
    }
  }
  if (i % 2 === 0) {
    const a = onRoad(e, p.s - 5.95),
      b = onRoad(e, p.s + 5.95)
    // Reflected fixture light on the sloped floor.
    band(g, a, b, -w, w, 0.102, 0.102, 0x738cac, glow)
    for (const d of [-0.53, 0.53]) band(g, a, b, d * w - 4, d * w + 4, 0.108, 0.108, 0x768496, glow)
  }
  if (i % 14 === 4) {
    for (let d of [-0.72, -0.27, 0.27, 0.72]) {
      const x = d * w
      panel(g, p, x - 0.58, x + 0.58, 4.58, 5.72, laneMark, 0x101b27)
      for (let side of [-1, 1]) {
        const o = { ...p, yaw: p.yaw + (side < 0 ? Math.PI : 0) }
        const a = x * side
        const pt = (u, y) => point(o, a + u, y, -0.042)
        const col = a < 0 ? 0x49ff94 : 0xff4839
        for (let f of [-1, 1]) {
          const y = a < 0 ? 4.82 : 5.54
          g.face(pt(-0.07 * f, y), pt(0.11 * f, y), pt(0.45 * f, 5.17), pt(0.23 * f, 5.17), col, laneMark)
        }
        if (a < 0) g.face(pt(-0.067, 4.94), pt(0.067, 4.94), pt(0.067, 5.52), pt(-0.067, 5.52), col, laneMark)
        else
          for (let f of [-1, 1])
            g.face(pt(0.32 * f, 4.83), pt(0.18 * f, 4.83), pt(-0.14 * f, 5.18), pt(0, 5.18), col, laneMark)
      }
    }
    g.pipe(point(p, -w, 5.72), point(p, w, 5.72), 0.105, 0.105, iron, plain, 4, false)
  }
}
const concrete = std({
  map: texture(256, 256, (c, w, h) => {
    const r = rng(235)
    c.fillStyle = '#b2afac'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 5600; i++) {
      c.fillStyle = r() > 0.5 ? '#23232411' : '#cfcdd218'
      c.fillRect(r() * w, r() * h, 1 + r() * 2, r() * 4)
    }
    c.strokeStyle = '#23252755'
    c.strokeRect(0, 0, w, h)
    for (let i of [14, 242])
      for (let j of [14, 242]) {
        c.fillStyle = '#5558587d'
        c.fillRect(i, j, 5, 5)
      }
  }),
})
function viaduct(bucket) {
  // Twin tracks over the existing boulevard. Piers stay between the two sidewalks.
  const z = 60
  for (let x = -400; x < 360; x += 40) {
    const g = bucket(x, z)
    g.box(x + 20, 11.94, z, 40, 1.13, 18.5, 0xd5d4d1, concrete, 0, 9, 1)
    if (![100, -140, -380, 340].includes(x + 20)) {
      for (let s of [-1, 1]) {
        g.pipe(
          [x + 20, 0, z + s * 10.84],
          [x + 20, 8.3, z + s * 10.84],
          0.76,
          0.77,
          0xb7bbc2,
          concrete,
          9,
          false
        )
        g.pipe(
          [x + 20, 7.47, z + s * 10.84],
          [x + 20, 10.38, z + s * 7.1],
          0.83,
          1.1,
          0xded8cf,
          concrete,
          8,
          false
        )
      }
      g.box(x + 20, 10.75, z, 3.9, 1.22, 16, 0xb0b6bb, concrete)
    }
    for (const s of [-1, 1]) {
      g.box(x + 20, 10.98, z + s * 5.8, 40, 1.17, 3.4, 0xacaeb4, concrete, 0, 8, 1)
      g.box(x + 20, 13.22, z + s * 8.99, 40, 1.58, 0.59, 0xe2ded4, concrete, 0, 9, 1)
      g.box(x + 20, 12.71, z + s * 9.35, 40, 0.19, 0.21, 0xe38142, neon)
      g.box(x + 20, 13.92, z + s * 9.35, 40, 0.125, 0.21, 0xdee4e2, chrome)
      for (let rail of [0, 1, 2])
        g.box(x + 20, 14.06 + rail * 0.41, z + s * 9.04, 40, 0.086, 0.09, 0x565752, chrome)
      for (let k = 0; k < 8; k++) {
        const a = x + k * 5
        g.box(a, 14.47, z + s * 9.04, 0.078, 1.4, 0.086, iron)
        if (k % 2 === 0) g.box(a, 11.12, z + s * 8.42, 3.55, 0.16, 0.36, 0xfff7db, neon)
      }
    }
    g.box(x, 16.52, z, 0.14, 0.18, 18.5, iron)
    for (const s of [-7, -5, -2, 2, 5, 7]) {
      g.box(x + 20, 16.31, z + s, 40, 0.05, 0.05, iron)
      if (Math.abs(s) === 7) g.box(x, 14.3, z + s, 0.22, 4.1, 0.22, iron)
    }
  }
}

// The cables, shades and lamp caps share each sector's static buffers.
function lanterns(bucket) {
  for (const x of [100, -140]) {
    for (const origin of [-159, 89]) {
      for (let k = 0; k <= 7; k++) {
        const z = origin + 26 * k
        const g = bucket(x, z)
        const y = (a) => 9.94 - 2.53 * (1 - Math.pow(a / 14, 2))
        const at = (a, h = 0) => [x + a, y(a) + h, z + 0.21 * a]
        for (let side of [-1, 1]) {
          const a = side * 14
          g.pipe(at(a, -9.94), at(a, 0.35), 0.135, 0.085, iron, plain, 6, false)
          if (k !== 7) {
            for (const off of [0, 0.42, 0.68]) {
              const q = at(a, off)
              g.pipe(q, [q[0], q[1], q[2] + 26], 0.033, 0.033, iron, plain, 4, false)
            }
          }
        }
        for (let i = -7; i < 7; i++) {
          const a = i * 2
          g.pipe(at(a), at(a + 2), 0.024, 0.024, iron, plain, 4, false)
          if (k % 2 === 0 || i % 2 === 0) continue
          const col = (k + i) % 4 ? 0xff4625 : 0xff713a
          g.pipe(at(a), at(a, -0.27), 0.053, 0.053, iron)
          g.pipe(at(a, -0.26), at(a, -0.44), 0.21, 0.39, col, neon, 8, false)
          g.pipe(at(a, -0.44), at(a, -0.86), 0.39, 0.39, col, neon, 8, false)
          g.pipe(at(a, -0.86), at(a, -1.08), 0.39, 0.21, 0xdc2f21, neon, 8, false)
          g.pipe(at(a, -1.08), at(a, -1.16), 0.2, 0.2, 0xffbc5d, neon, 8)
          g.pipe(at(a, -1.16), at(a, -1.46), 0.043, 0.067, 0xe43318, plain, 5, false)
          g.face(
            at(a - 1.69, -2.24),
            at(a + 1.69, -2.24),
            at(a + 1.69, 0.97),
            at(a - 1.69, 0.97),
            0xe84227,
            glow
          )
        }
      }
    }
  }
}
const bannerMap = texture(384, 1024, (c, w, h) => {
  const grad = c.createLinearGradient(0, 0, w, h)
  grad.addColorStop(0, '#ff5228')
  grad.addColorStop(0.55, '#9b1242')
  grad.addColorStop(1, '#251338')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#f1aa74'
  c.lineWidth = 5
  c.strokeRect(16, 16, w - 32, h - 32)
  c.fillStyle = '#ffdfa7'
  c.textAlign = 'center'
  c.font = 'bold 61px sans-serif'
  c.fillText('SAGARA', 192, 97)
  for (let j = 0; j < 16; j++) {
    c.beginPath()
    c.arc(192, 224, 45 + 6 * j, 0, Math.PI * 2)
    c.stroke()
  }
  c.fillStyle = '#fff4db'
  c.font = '900 143px sans-serif'
  ;[...'MALAM'].forEach((l, i) => c.fillText(l, 192, 447 + i * 127))
})
const banners = std({
  map: bannerMap,
  emissive: W,
  emissiveMap: bannerMap,
  emissiveIntensity: 0.82,
  side: T.DoubleSide,
})
function urban(bucket) {
  viaduct(bucket)
  lanterns(bucket)
  for (let x of [-140, 100])
    for (let s of [-1, 1])
      for (let z of [-63, 26, 207]) {
        const b = bucket(x, z)
        const a = x + s * 20
        if (places.some((o) => dist(o, { x: a, z }) < 26)) continue
        b.box(a, 13, z, 3.79, 10.34, 0.52, iron)
        for (let k of [-1, 1]) {
          b.face(
            [a - 1.78 * k, 8, z + 0.28 * k],
            [a + 1.78 * k, 8, z + 0.28 * k],
            [a + 1.78 * k, 18, z + 0.28 * k],
            [a - 1.78 * k, 18, z + 0.28 * k],
            W,
            banners
          )
          for (let h of [8.2, 17.8]) b.box(a + s * 3, h, z, 6, 0.17, 0.22, iron)
        }
      }
}
function highway(bucket, defer) {
  const rand = rng(613)
  for (const [id, chain] of [
    ['D0J', [60, 169, 408, 513]],
    ['KA0', [590, 725]],
    ['C0J', [110, 295, 408]],
    ['JK', [100, 580, 768]],
  ]) {
    const e = links[id]
    for (let i = 1; i < e.samples.length - 3; i++) {
      const p = e.samples[i],
        q = e.samples[i + 1]
      if (sheltered({ ...p, edge: e }) || p.s < 24 || p.s > e.len - 24) continue
      const b = bucket(p.x, p.z)
      for (let side of [-1, 1]) {
        const x = side * (e.width + 0.18)
        if ((id === 'D0J' && side === 1) || (id === 'JK' && side === -1) || (id === 'KA0' && side === 1)) {
          band(b, p, q, x, x, 0.76, 2.47, 0x596875, roof)
          band(b, p, q, x - side * 0.08, x - side * 0.08, 1.34, 1.44, 0x75949d, laneMark)
          b.pipe(point(p, x, 0.72), point(p, x, 2.48), 0.09, 0.09, 0x98a0a2, chrome, 4, false)
          b.pipe(point(p, x, 2.45), point(q, x, 2.45), 0.067, 0.067, 0x969fa8, chrome, 4, false)
        }
        if (i % 4 === 0 && id !== 'JK') {
          const ax = e.width + 0.49
          b.pipe(point(p, ax * side, 0), point(p, ax * side, 9.32), 0.149, 0.079, iron, plain, 6, false)
          b.pipe(
            point(p, ax * side, 9.2),
            point(p, (ax - 3.96) * side, 9.98),
            0.101,
            0.081,
            iron,
            plain,
            5,
            false
          )
          lightPool(b, move(p, (ax - 3.9) * side), true)
          const h = point(p, (ax - 3.9) * side, 9.91)
          b.box(...h, 1.9, 0.117, 0.55, 0xcbfbff, neon, -p.yaw)
          const d = (ax - 3.9) * side
          panel(b, p, d - 3.4, d + 3.4, 7.08, 12.8, glow, 0x9bdaff)
        }
      }
    }
    for (let s of chain) {
      const p = onRoad(e, s),
        b = bucket(p.x, p.z)
      for (let side of [-1, 1]) {
        const x = (e.width + 0.4) * side
        b.pipe(point(p, x, -0.96), point(p, x, 8.76), 0.2, 0.19, iron, plain, 7)
        const o = { ...p, yaw: p.yaw + (side === 1 ? Math.PI : 0) }
        const label =
          id === 'D0J'
            ? side === 1
              ? 'PESISIR TIMUR'
              : 'TOL SAMUDRA'
            : id === 'KA0'
              ? side === 1
                ? 'PUNCAK KALA'
                : 'PUSAT SAGARA'
              : 'TOL SAMUDRA'
        panel(b, o, -8.42, -0.34, 6, 8.35, board('↑  ' + label, '#145a55'))
        panel(b, o, 0.36, 8.4, 6, 8.35, board('XEN   /   03', '#1d4766'))
      }
      for (let h of [5.85, 8.51])
        b.pipe(point(p, -e.width - 0.46, h), point(p, e.width + 0.46, h), 0.14, 0.14, 0x637887, chrome)
    }
  }
  // Development below both approaches of the expressway.
  for (let id of ['KA0', 'D0J', 'C0J', 'JK']) {
    const e = links[id]
    for (let s = id === 'KA0' ? 536 : 66; s < e.len - 35; s += 53 + rand() * 13) {
      for (const side of [-1, 1]) {
        if ((id === 'D0J' && side > 0) || (id === 'JK' && s > 210 && s < 708)) continue
        let { x, z } = move(onRoad(e, s), side * (49 + rand() * 18))
        const d = nearest({ x, z }, true)
        if ((d && d.d < 34) || z > -455 || x < -838) continue
        const h = 35 + rand() * 86,
          style = Math.floor(rand() * 6),
          kind = Math.floor(rand() * 4)
        defer(x, z, (b) => {
          b.box(x, -1.47, z, 59, 2.92, 59, 0x434e57)
          tower(b, x, z, 28, 31, h, style, kind, [])
          b.box(x, 6.42, z + 15.8, 26, 0.28, 0.56, style % 2 ? 0x5ddaf3 : 0xf45443, neon)
        })
      }
    }
  }
  for (const id of ['KA0', 'D0J']) {
    const e = links[id]
    for (const [s, rev] of id === 'KA0'
      ? [
          [159, false],
          [519, true],
        ]
      : [
          [208, false],
          [363, true],
        ]) {
      const p = onRoad(e, s, rev),
        g = bucket(p.x, p.z),
        w = e.width
      for (let side of [-1, 1]) {
        g.box(...point(p, (w + 2.4) * side, 3.4), 4.3, 9.43, 4.5, 0xcccaca, concrete, -p.yaw, 2, 3)
        g.box(...point(p, (w + 0.4) * side, 2.21), 0.54, 4.82, 5.61, 0xf8872a, neon, -p.yaw)
      }
      g.box(...point(p, 0, 7.37), 2 * w + 10, 2.5, 5.42, 0xd5d7da, concrete, -p.yaw, 8, 1)
      const a = move(p, 0, -2.75)
      panel(
        g,
        a,
        -3.85,
        3.85,
        6.48,
        8.26,
        board(id === 'KA0' ? 'KALA   /   01' : 'SAMUDRA   /   02', '#192838')
      )
    }
  }
}

const lake = { x: -1089, z: 105, w: 192, d: 107, h: 75.4 }
export function basin(x, z, base, near) {
  const u = (x - lake.x) / lake.w,
    v = (z - lake.z) / lake.d
  const r = Math.hypot(u, v)
  if (r > 1.26 || (near && near.d < 24)) return base
  const fade = clamp((1.26 - r) * 6, 0, 1) * clamp(((near?.d ?? 80) - 24) / 19, 0, 1)
  const height = lake.h - 8 + clamp((r - 0.77) / 0.29, 0, 1) * 14 + 1.4 * Math.sin(0.08 * x + 0.032 * z)
  return mix(base, height, fade)
}
function autumnMap() {
  return texture(512, 768, (c, w, h) => {
    const rand = rng(7412)
    const crowns = []
    function branch(x, y, a, len, thick, depth) {
      let dx = x + Math.cos(a) * len,
        dy = y + Math.sin(a) * len
      c.strokeStyle = depth > 3 ? '#655143' : '#634136'
      c.lineWidth = thick
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(dx, dy)
      c.stroke()
      if (depth < 4) crowns.push([dx, dy, 8 + 10 * depth])
      if (!depth) return
      for (let j of [-1, 1]) {
        branch(
          dx,
          dy,
          clamp(a + 0.23 * j + rand() * 0.57 * j, -2.85, -0.25),
          len * (0.68 + rand() * 0.15),
          thick * 0.72,
          depth - 1
        )
      }
    }
    for (let i = 0; i < 3; i++) branch(254, 766, -1.66 + rand() * 0.327 - 0.094, 146 + rand() * 40, 10, 6)
    crowns.sort((a, b) => b[1] - a[1])
    for (let [x, y, r] of crowns) {
      if (x < 26 || x > w - 26 || y < 42 || rand() < 0.16) continue
      const sun = 0.83 + 0.48 * rand()
      for (let i = 0; i < 75; i++) {
        let a = rand() * 6.283,
          l = Math.sqrt(rand()) * r,
          u = x + l * Math.cos(a),
          v = y + l * Math.sin(a) * 1.32
        if (u < 5 || u > w - 9) continue
        const value = (46 + rand() * 27 + (y - v) * 0.58) * sun
        c.fillStyle = 'hsl(' + Math.round(32 + rand() * 23) + ',88%,' + Math.min(77, value) + '%)'
        c.fillRect(u, v, 1.6 + rand() * 5, 1.8 + rand() * 6)
      }
    }
    for (let i = 0; i < 62; i++) {
      c.fillStyle = rand() < 0.6 ? '#c5b49a' : '#493131'
      c.fillRect(248 + rand() * 7, 545 + rand() * 220, rand() * 9, 1 + rand() * 6)
    }
  })
}
const leaves = autumnMap()
const trees = std({
  map: leaves,
  emissive: 0xffab56,
  emissiveMap: leaves,
  emissiveIntensity: 0.074,
  alphaTest: 0.39,
  side: T.DoubleSide,
  roughness: 1,
})
function tree(g, x, h, z, size, col, angle) {
  const w = size * 0.32
  for (let k = 0; k < 3; k++) {
    const a = angle + (k * Math.PI) / 3,
      dx = w * Math.cos(a),
      dz = w * Math.sin(a)
    g.face(
      [x - dx, h, z - dz],
      [x + dx, h, z + dz],
      [x + dx, h + size, z + dz],
      [x - dx, h + size, z - dz],
      col,
      trees
    )
  }
}
function ridges(bucket, rand) {
  // The close foothills sit below the snowy skyline. Keep sampled roads clear.
  let prev
  for (let i = 0; i <= 120; i++) {
    const x = -1650 + i * 10
    const peak = 89 + 14 * Math.sin(x * 0.017) + 11 * Math.sin(x * 0.047) + 5 * rand()
    const row = []
    for (let j = 0; j < 11; j++) {
      const t = j / 10,
        z = -253 + t * 127 + 6 * Math.sin(0.056 * x)
      const d = nearest({ x, z }, true)
      let y = -12 + (peak + 12) * Math.sin(t * Math.PI) + rand() * 5
      if (d && d.d < 65) y = Math.min(y, d.h - 6 + Math.max(0, d.d - 30) * 1.2)
      const pt = [x, y, z]
      row.push(pt)
      if (!prev || !j) continue
      bucket(x, z).face(
        prev[j],
        pt,
        row[j - 1],
        prev[j - 1],
        [0x66786c, 0x536966, 0x708585][Math.floor(rand() * 3)],
        hillside
      )
    }
    prev = row
  }
}
function lakeCountry(scene, bucket, home) {
  const rand = rng(308)
  const water = add(
    scene,
    new T.Mesh(
      new T.CircleGeometry(1, 80),
      new T.ShaderMaterial({
        uniforms: { t: { value: 0 }, night: { value: 0 } },
        vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec3 p; uniform float t,night;
   void main(){
    vec3 d=normalize(p-cameraPosition);
    float wave=sin(p.z*2.53+t*1.46+sin(p.x*.28))*sin(p.z*.92-t*.71+p.x*.13)/(1.+3.*fwidth(p.z));
    float shine=pow(1.-abs(d.y),4.);
    vec3 col=mix(vec3(.08,.32,.37),vec3(.03,.16,.23),night);
    col+=wave*.036+shine*mix(vec3(.28,.39,.45),vec3(.06,.11,.18),night);
    col+=vec3(.03,.39,.22)*night*pow(max(0.,sin(8.*d.x+wave*.18+.34*sin(t*.12))),5.)*shine;
    gl_FragColor=vec4(col,1.);
   }`,
      })
    ),
    lake.x,
    lake.h,
    lake.z
  )
  water.scale.set(lake.w, lake.d, 1)
  water.rotation.x = -Math.PI / 2
  ridges(bucket, rand)
  for (let [id, gap] of [
    ['MN', 8],
    ['KM', 15],
    ['C2C3', 31],
    ['C1C2', 30],
  ]) {
    const e = links[id],
      urban = e.zone === 0
    for (let s = 22; s < e.len - 19; s += gap + rand() * 6) {
      const p = onRoad(e, s)
      for (let side of [-1, 1]) {
        if (places.some((a) => a.side === side && dist(a, p) < 30)) continue
        if (id === 'MN' && s > 191 && s < 548 && side < 0) continue
        const r = urban ? 16 + rand() * 2 : e.width + 3 + rand() * 7
        const a = move(p, r * side)
        const b = bucket(a.x, a.z)
        tree(
          b,
          a.x,
          p.h - (urban ? 0.12 : 2.24),
          a.z,
          urban ? 9.2 + rand() * 3.4 : 11 + rand() * 12,
          urban
            ? [0x8e9951, 0xb08250, 0xc29255, 0x829865][Math.floor(s / 29) % 4]
            : [0xffbc66, 0xe99142, 0xfffcbe, 0xffdd91][Math.floor(rand() * 4)],
          rand() * Math.PI
        )
        if (!urban && id === 'MN') {
          for (let n = 0; n < 9; n++) {
            const o = move(p, (e.width - 0.28 - rand() * 1.85) * side, rand() * 6.4)
            b.floor(o.x, p.h + 0.16, o.z, 0.145, 0.088, 0xe99232, plain, rand() * 3)
          }
        }
      }
    }
  }
  for (let i = 0; i < 52; i++) {
    let a = Math.PI * (1.02 + rand() * 0.94),
      r = 1.025 + rand() * 0.135
    const x = lake.x + Math.cos(a) * lake.w * r,
      z = lake.z + Math.sin(a) * lake.d * r
    if ((nearest({ x, z }, true)?.d ?? 100) < 26) continue
    const b = bucket(x, z)
    const sz = 1.3 + rand() * 4.53
    b.pipe([x, 71, z], [x + 1, 76 + rand() * 2, z - 1], sz * 1.7, sz * 0.75, 0x64707c, plain, 6)
    if (i % 2) tree(b, x, 75, z, 9 + rand() * 13, 0xf4bd62, rand() * 3.14)
  }
  for (const [x, z] of [
    [-1172, 8],
    [-1128, -3],
    [-1018, 6],
    [-946, 41],
  ]) {
    const b = bucket(x, z)
    const g = new Geo()
    home(g, x, z, 0)
    for (const [mat, data] of g.data) {
      let pos = data.position
      for (let i = 1; i < pos.length; i += 3) pos[i] += 79
      if (!b.data.has(mat)) b.data.set(mat, data)
      else {
        const target = b.data.get(mat)
        const n = target.position.length / 3
        for (let key of ['position', 'uv', 'color']) target[key].push(...data[key])
        target.index.push(...data.index.map((i) => i + n))
      }
    }
    b.box(x, 74, z, 29, 10, 24, 0x6f7166, concrete, 0, 8, 2)
    b.box(x, 80.94, z + 7.69, 7.8, 2.1, 0.12, 0xffce84, neon)
    b.pipe([x + 6, 76, z + 12], [x + 6, 76, z + 29], 0.56, 0.56, 0x6d533e, plain, 4)
  }
  return (p, t, night) => {
    water.visible = dist(p, lake) < 470
    water.material.uniforms.t.value = t
    water.material.uniforms.night.value = night
  }
}
export function scenery(scene, bucket, defer, home) {
  urban(bucket)
  highway(bucket, defer)
  return lakeCountry(scene, bucket, home)
}
