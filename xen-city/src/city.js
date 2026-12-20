import * as T from './three.js'
import { Batch, tex, mat, metal, glass, shade, TAU, PI, add } from './mesh.js'
import { X, Z, Barriers, rng, dist } from './map.js'
import { landmarks } from './landmarks.js'
let rand = rng(779)
const choose = (a) => a[Math.floor(rand() * a.length)]
const white = 0xfffefb,
  cream = 0xede2cf,
  steel = 0x47535e,
  dark = 0x29363c
function ground(color, amount, tiles = false) {
  const map = tex(512, 512, (c, w, h) => {
    c.fillStyle = color
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1300; i++) {
      c.fillStyle = rand() < 0.55 ? 'rgba(255,240,220,.016)' : 'rgba(0,8,20,.024)'
      c.beginPath()
      c.ellipse(rand() * 512, rand() * 512, rand() * 30, rand() * 16, rand(), 0, TAU)
      c.fill()
    }
    const data = c.getImageData(0, 0, w, h)
    for (let i = 0; i < data.data.length; i += 4) {
      let diff = (rand() + rand() - 1) * amount
      for (let j = 0; j < 3; j++) data.data[i + j] += diff
    }
    c.putImageData(data, 0, 0)
    if (tiles) {
      for (let i = 0; i < 512; i += 64)
        for (let j = -32; j < 512; j += 32) {
          const x = i + ((j / 32) % 2) * 32
          c.fillStyle = 'rgba(0,0,0,' + rand() * 0.12 + ')'
          c.fillRect(x, j, 64, 32)
          c.strokeStyle = '#60585380'
          c.strokeRect(x, j, 64, 32)
        }
    }
  })
  return mat({ map, bumpMap: map, bumpScale: tiles ? 0.029 : 0.017, roughness: 0.86 })
}
function windows(style) {
  const lit = []
  const map = tex(512, 512, (c) => {
    c.fillStyle = style ? '#d5d0c7' : '#233849'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 64)
      for (let x = 0; x < 512; x += 32) {
        const n = style ? 4 : 1,
          v = style ? 13 : 2,
          w = 32 - 2 * n,
          h = style ? 40 : 56
        let g = c.createLinearGradient(0, y, 0, y + 64)
        g.addColorStop(0, choose(['#6693ad', '#a7c2ca', '#50798f', '#7896a4']))
        g.addColorStop(1, choose(['#1e3847', '#314b5f', '#486978']))
        c.fillStyle = g
        c.fillRect(x + n, y + v, w, h)
        if (rand() < 0.6) {
          c.fillStyle = 'rgba(9,23,41,.4)'
          c.fillRect(x + n, y + v, w, rand() * h)
        }
        c.fillStyle = '#071c3266'
        c.fillRect(x + n, y + v, w, 4)
        c.fillStyle = '#dceaf033'
        c.fillRect(x + n + 2, y + v, 2, h)
        if (rand() < 0.31) lit.push([x + n, y + v, w, h])
      }
  })
  const emissiveMap = tex(512, 512, (c) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, 512, 512)
    lit.forEach(([x, y, w, h]) => {
      c.fillStyle = choose(['#ffbc6c', '#ffefc4', '#96724d', '#ff9154', '#9ec5da'])
      c.fillRect(x, y + 3, w, h * 0.72)
      c.fillStyle = '#32241d'
      c.fillRect(x + w / 2, y, 2, h)
    })
  })
  return mat({
    map,
    emissiveMap,
    emissive: 0xffffff,
    emissiveIntensity: 0,
    roughness: style ? 0.67 : 0.29,
    metalness: style ? 0.06 : 0.38,
  })
}
function palmMaterial() {
  const map = tex(192, 512, (c, w, h) => {
    c.translate(96, 0)
    for (let side of [-1, 1])
      for (let j = 0; j < 89; j++) {
        const y = j * 5.05,
          reach = side * (0.76 + rand() * 0.24) * (21 + Math.sin(0.4 + (j / 89) * 3.1) * 69)
        const span = rand() * 38 + 22
        c.fillStyle = choose(['#47752c', '#5a893b', '#6c9937', '#a3ae42', '#386231'])
        c.beginPath()
        c.moveTo(0, y)
        c.quadraticCurveTo(reach * 0.78, y + span * 0.23, reach, y + span)
        c.quadraticCurveTo(reach * 0.65, y + span * 0.33 + 5, 0, y + 11)
        c.fill()
      }
    c.fillStyle = '#9d9c4c'
    c.beginPath()
    c.moveTo(-4, 0)
    c.lineTo(0, 512)
    c.lineTo(4, 0)
    c.fill()
  })
  return mat({ map, side: T.DoubleSide, alphaTest: 0.42, roughness: 0.94 })
}
const signs = [
  'KOPI  OMBAK',
  'GARASI',
  'RUMAH  XIN',
  'ARUNA',
  'STUDIO  88',
  'PASAR  SENJA',
  'MENARA  XEN',
  'NUSA  MART',
  'HOTEL  RAYA',
  'LAUT',
  'TAMAN  KOTA',
  'BAY  CLUB',
]
const signMap = tex(1024, 1536, (c) => {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  signs.forEach((name, i) => {
    c.fillStyle = ['#174041', '#20242b', '#68402e', '#c04a25'][i % 4]
    c.fillRect(0, i * 128, 1024, 128)
    c.fillStyle = '#fff3d6'
    c.font = '900 88px sans-serif'
    c.fillText(name, 512, i * 128 + 66, 960)
    c.fillStyle = '#ff873d'
    c.fillRect(0, i * 128 + 120, 1024, 8)
  })
})
const signMat = mat({ map: signMap, emissiveMap: signMap, emissive: 0xffffff, emissiveIntensity: 0.38 })
const night = mat({ emissive: 0xffcd80, emissiveIntensity: 0.3 })
const facades = [windows(0), windows(1)],
  fronds = palmMaterial()
const asphalt = ground('#484c53', 40),
  paving = ground('#c5b9a5', 31, true),
  sand = ground('#f3d39c', 47),
  grass = ground('#6d9139', 61)
function sign(b, x, y, z, i, w, front = false) {
  const left = front ? [x - w * 0.5, z] : [x, z + w * 0.5],
    right = front ? [x + w * 0.5, z] : [x, z - w * 0.5],
    h = w / 13
  const at = (p, v) => [p[0], y + v, p[1]]
  b.quad(
    at(left, -h),
    at(right, -h),
    at(right, h),
    at(left, h),
    white,
    signMat,
    0.999,
    0.082,
    (11 - i) / 12 + 0.001,
  )
}
function palm(b, wall, x, z, h) {
  const dx = (rand() - 0.5) * 1.65,
    dz = (rand() - 0.5) * 1.65
  wall.pole(x, z, 0.24, h)
  const a = [x, 0, z],
    mid = [x + dx * 0.36, h * 0.53, z + dz * 0.36],
    head = [x + dx, h, z + dz]
  b.tube(a, mid, 0.24, 0.156, 0x77604b)
  b.tube(mid, head, 0.156, 0.132, 0x917353)
  b.tube([x + dx, h - 0.55, z + dz], head, 0.24, 0.33, 0x61472d)
  b.floor(x, 0.02, z, 2, 2, white, shade)
  for (let k = 0; k < 13; k++) {
    const ang = k * 2.4 + rand() * 0.43,
      sa = Math.sin(ang),
      ca = Math.cos(ang)
    const len = (2.3 + rand() * 1.48) * Math.min(1, h / 6),
      drop = (k / 12) * 2.9
    function p(t, d) {
      const reach = len * t * (1 - drop * 0.078),
        width = (0.73 * d * len) / 3
      return [
        head[0] + sa * reach + ca * width,
        h + len * t * (1.3 - 0.21 * drop - t * (0.62 + drop * 0.32)),
        head[2] + ca * reach - sa * width,
      ]
    }
    for (let i = 0; i < 4; i++) {
      const f = i / 4,
        g = f + 0.25
      b.quad(p(g, -1), p(g, 1), p(f, 1), p(f, -1), k < 6 ? 0xf9ffcf : 0xb3bf91, fronds, 1, 0.25, 1 - g)
    }
  }
}
function lamp(b, wall, x, z, side) {
  wall.pole(x, z, 0.13, 6)
  b.tube([x, 0, z], [x, 6.8, z], 0.105, 0.063, steel)
  b.tube([x, 6.8, z], [x + side * 1.55, 7.6, z], 0.065, 0.052, steel)
  b.box(x + side * 1.9, 7.6, z, 1.06, 0.16, 0.37, dark)
  b.box(x + side * 1.9, 7.5, z, 0.91, 0.052, 0.3, cream, night)
  b.tube([x, 0, z], [x, 0.6, z], 0.21, 0.146, dark)
}
function tower(b, wall, x, z, w, d, h, style, id) {
  const tone = choose([0xf1e6d5, 0xedeae7, 0xb6c1c0, 0xbeaca1, 0xebc699])
  const facade = facades[style],
    tint = choose([0xfffffb, 0xe1f3ff, 0xffeccd, 0xffe5d8, 0xe2f6ed])
  wall.add(x, z, w, d, h)
  b.box(x, 2, z, w, 4, d, 0x506472, glass)
  for (let side of [-1, 1]) {
    for (let i = 0; i <= 6; i++) {
      b.box(x + side * w * 0.5, 2, z + (i / 6 - 0.5) * d, 0.18, 4, 0.19, tone)
      b.box(x + (i / 6 - 0.5) * w, 2, z + side * d * 0.5, 0.18, 4, 0.19, tone)
    }
  }
  b.box(x, 4, z, w + 1.25, 0.55, d + 1.25, tone)
  b.box(
    x,
    (h + 4) / 2,
    z,
    w,
    h - 4,
    d,
    tint,
    facade,
    0,
    Math.round(w / 2) / 16,
    Math.round((h - 4) / 3.25) / 8,
  )
  b.box(x, h + 0.14, z, w + 0.38, 0.38, d + 0.38, tone)
  b.box(x, h + 1.4, z, w * 0.45, 2.5, d * 0.47, steel)
  const stripe = style ? 4 : 10
  for (let i = 1; i < h / stripe - 1; i++) b.box(x, h - i * stripe, z, w + 0.72, 0.27, d + 0.72, tone)
  if (!style)
    for (let s of [-1, 1])
      for (let t of [-1, 1]) b.box(x + w * 0.49 * s, h * 0.51, z + d * 0.49 * t, 0.59, h, 0.57, tone)
  if (h > 55) {
    b.box(x, h + 3, z, 3, 5, 3, tone)
    b.tube([x, h + 5, z], [x, h + 15, z], 0.22, 0.088, steel)
    b.box(x, h + 15, z, 0.3, 0.4, 0.3, 0xff7145, night)
  }
  if (id !== undefined) sign(b, x + w / 2 + 0.22, 3.25, z, id, Math.min(d * 0.74, 9))
  else if (rand() < 0.68) sign(b, x, 3.15, z + d / 2 + 0.22, choose([3, 7, 8, 9, 11]), 8, true)
  b.floor(x, 0.019, z, w * 1.64, d * 1.64, white, shade)
}
function villa(b, wall, x, z, id) {
  const garage = id === 1
  wall.add(x, z, 18, 18, 8)
  b.box(x, 2, z, 18, 4, 18, 0xdbcbbb)
  b.box(x - 1, 5.7, z, 16, 3.6, 17, 0xe0dcca)
  b.box(x - 1, 5.74, z, 16.1, 2.63, 16.55, 0x536e75, glass)
  b.box(x, 7.57, z, 19, 0.35, 19, dark)
  b.box(x + 0.6, 4, z, 19, 0.29, 19, dark)
  b.box(x + 9.03, 1.8, z, 0.11, 3.45, 14, garage ? 0x424953 : 0x547888, glass)
  if (garage) for (let i = 1; i <= 16; i++) b.box(x + 9.11, i * 0.18, z, 0.08, 0.044, 14, 0x839396)
  else b.box(x + 9.1, 1.55, z, 0.18, 3.1, 2, 0x744635)
  for (let j = -8; j <= 8; j++) {
    if (j % 2 === 0) b.box(x + 7.12, 5.8, z + j, 0.13, 3, 0.11, 0x302e2d)
    if (Math.abs(j) > 5) b.box(x + 9.1, 1.82, z + j, 0.32, 3.8, 0.51, 0x925b36)
  }
  sign(b, x + 10.15, 3.75, z, id, 7.7)
  b.box(x + 8.45, 4.46, z, 0.11, 0.84, 16.6, 0x83a2ac, glass)
  b.box(x + 8.45, 4.9, z, 0.19, 0.1, 16.6, dark)
  for (let i of [-1, 1]) b.box(x + 9.22, 2.45, z + i * 5, 0.24, 0.42, 0.2, white, night)
}
function park(b, wall, x, z) {
  b.floor(x, 0.009, z, 58, 58, white, grass, 10, 10)
  b.floor(x, 0.012, z, 64, 4, white, paving, 10, 1)
  b.floor(x, 0.013, z, 4, 64, white, paving, 1, 10)
  b.tube([x, 0, z], [x, 0.65, z], 6.75, 6.75, cream, undefined, 32)
  b.tube([x, 0.65, z], [x, 0.69, z], 6.31, 6.31, 0x49bfc3, glass, 32)
  b.tube([x, 0.65, z], [x, 4, z], 0.7, 0.44, cream)
  b.tube([x, 3.8, z], [x, 4.4, z], 0.62, 2.4, cream, undefined, 24)
  wall.pole(x, z, 6.75, 1.4)
  for (let dx of [-21, -9, 9, 21])
    for (let dz of [-22, -11, 11, 22]) {
      const a = x + dx,
        c = z + dz
      if (rand() > 0.52) palm(b, wall, a, c, 5 + rand() * 5)
      else {
        b.tube([a, 0, c], [a, 4, c], 0.32, 0.18, 0x71543a)
        wall.pole(a, c, 0.35, 4)
        for (let i = 0; i < 5; i++)
          b.ball(
            a + Math.sin(i * 4) * 1.8,
            4.7 + rand() * 2,
            c + Math.cos(i * 4) * 1.7,
            2.41,
            1.95,
            2.34,
            choose([0x487334, 0x567e39, 0x709348]),
          )
        b.floor(a, 0.016, c, 10, 10, white, shade)
      }
    }
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      let a = x + 14 * i,
        c = z + 3 * j
      for (let k = 0; k < 4; k++) b.box(a, 0.52, c + k * 0.16, 3, 0.087, 0.145, 0x925937)
      b.box(a, 0.88, c + 0.25 + j * 0.32, 3, 0.49, 0.11, 0x9c643e)
      for (let k of [-1, 1]) b.box(a + k, 0.28, c + 0.25, 0.15, 0.55, 0.48, dark)
      wall.add(a, c + 0.25, 3, 0.8, 1)
    }
}
function roads(b, wall) {
  b.floor(-40, -0.013, 0, 428, 508, white, asphalt, 60, 71)
  const line = 0xeae8de
  for (const x of X)
    for (const z of Z) {
      if (z < 240) {
        for (let i = 0; i < 11; i++) b.floor(x, 0.002, z + 10 + 6 * i, 0.153, 3.05, 0xffca63)
        for (let s of [-1, 1]) {
          b.floor(x + s * 5.48, 0.003, z + 40, 0.115, 66, line)
          lamp(b, wall, x + s * 6.45, z + 40 + 19 * s, -s)
        }
        for (let i = 0; i < 11; i++)
          for (const t of [7.5, 72.5]) b.floor(x + i - 5, 0.005, z + t, 0.53, 1.78, line)
      }
      if (x < 160) {
        for (let i = 0; i < 11; i++) b.floor(x + 10 + 6 * i, 0.002, z, 3.05, 0.153, 0xffca63)
        for (let s of [-1, 1]) b.floor(x + 40, 0.003, z + s * 5.48, 66, 0.115, line)
        for (let i = 0; i < 11; i++)
          for (const t of [7.5, 72.5]) b.floor(x + t, 0.005, z + i - 5, 1.78, 0.53, line)
      }
    }
  for (const z of Z.slice(0, -1))
    for (const x of X.slice(0, -1)) {
      b.floor(x + 40, 0, z + 40, 68, 68, white, paving, 12, 12)
      for (let s of [-1, 1]) {
        b.box(x + 40 + s * 33.94, 0.022, z + 40, 0.18, 0.1, 68, cream)
        b.box(x + 40, 0.022, z + 40 + s * 33.94, 68, 0.1, 0.18, cream)
      }
    }
  for (const x of [-250, 170]) b.floor(x, 0, 0, 8, 508, white, paving, 1, 84)
  for (const z of [-250, 250]) b.floor(-40, 0, z, 412, 8, white, paving, 67, 1)
  for (let z = -250; z <= 250; z += 2) b.box(166, 0.02, z, 0.2, 0.12, 1.99, z % 4 ? cream : 0x333b43)
  for (let z = -253; z < 253; z += 4) {
    b.box(-253, 1, z, 0.47, 2, 4, cream)
    if (z < 160) for (let s of [-1, 1]) b.box(z, 1, s * 253, 4, 2, 0.47, cream)
  }
}
function coast(b, wall) {
  b.floor(192, -0.01, 0, 36, 508, white, sand, 6, 85)
  b.floor(191, -0.28, 0, 43, 508, white, sand, 6, 85)
  for (let z = -244; z <= 249; z += 14) {
    if (Math.abs(z - 128) > 7 && Math.abs(z + 80) > 6) palm(b, wall, 172.45, z, 6 + rand() * 4)
    if (rand() > 0.44) {
      const x = 180 + rand() * 7,
        h = 5 + rand() * 5
      if (Math.abs(z + 3 - 49) > 7) palm(b, wall, x, z + 3, h)
    }
  }
  for (let j = -10; j <= 10; j++) {
    let x = 196 + rand() * 5,
      z = j * 23,
      color = choose([0xf65b38, 0xffb721, 0x089695, 0xebebdd])
    if (j === 2 || j === -7) continue
    b.tube([x, 0, z], [x, 2.52, z], 0.056, 0.043, cream)
    b.tube([x, 2.01, z], [x, 2.62, z], 1.8, 0.13, color, undefined, 12)
    wall.pole(x, z, 0.12, 2)
    for (let s of [-1, 1]) b.box(x, 0.25, z + s * 1.5, 1.9, 0.15, 0.7, cream)
  }
  for (let i = 0; i < 22; i++) {
    const x = 174 + 1.62 * i
    b.box(x, 0.021, -80, 1.6, 0.077, 6, 0xb98c63)
    for (let s of [-1, 1]) {
      b.box(x, 0.45, -80 + s * 3, 0.18, 1.2, 0.18, cream)
      b.box(x, 1, -80 + s * 3, 1.64, 0.11, 0.11, 0x765233)
    }
  }
  for (let s of [-1, 1]) wall.add(191, -80 + s * 3, 35, 0.23, 1.1)
  for (let z of [104, 154, 52, 6, -41, -116, -167]) {
    b.tube([173, 0, z], [173, 6, z], 0.058, 0.047, steel)
    for (let i = 0; i < 2; i++)
      b.box(173, 5.66 - i * 0.56, z + 1.02, 0.034, 0.56, 2, i ? white : 0xc72825, undefined, [0, -0.1, 0])
    wall.pole(173, z, 0.08, 6)
  }
  // A distant cable bridge and sailboats frame the bay.
  for (let i = -1; i <= 1; i++) {
    const x = 329 + i * 98
    b.box(x, 8, -201, 99, 1.25, 7, 0xa29e95)
    b.box(x, 15, -201, 2, 36, 4, cream)
    for (let j = -7; j <= 7; j++) b.tube([x, 33, -201], [x + j * 6.9, 8, -201], 0.105, 0.105, cream)
  }
  for (let j = 0; j < 12; j++) {
    const x = 229 + rand() * 87,
      z = rand() * 410 - 197
    b.tube([x, -0.69, z], [x, 0.42, z], 1.04, 2.06, white)
    b.tube([x, 0, z], [x, 7, z], 0.06, 0.045, dark)
    b.quad([x, 0.58, z + 2.85], [x, 0.58, z], [x, 7, z], [x, 6.9, z + 0.05], white)
  }
}
export function city(scene) {
  rand = rng(779)
  const walls = new Barriers(),
    blocks = [],
    lots = []
  let batch = new Batch()
  roads(batch, walls)
  coast(batch, walls)
  const scenery = landmarks(scene, walls)
  batch.finish(scene)
  for (let x of X.slice(0, -1))
    for (let z of Z.slice(0, -1)) {
      let b = new Batch(),
        mid = { x: x + 40, z: z + 40 }
      let garden = (x === -80 && z === -80) || (x === -240 && z === 80) || (x === 0 && z === -240)
      if (garden) park(b, walls, mid.x, mid.z)
      else {
        for (const u of [22, 58])
          for (const v of [22, 58]) {
            let a = x + u,
              c = z + v
            if (x === 80 && u === 58 && z === 80) {
              villa(b, walls, 137, v === 58 ? 137 : 113, v === 58 ? 2 : 1)
              lots.push([137, v === 58 ? 137 : 113, 18, 18])
              continue
            }
            let shore = x === 80 && u === 58
            let special = shore && z === 0 && v === 22
            let h = (z < 0 ? 15 : 6) + Math.floor(rand() * (z < 0 && x > -240 ? 21 : 8)) * 3.2
            if (shore && z >= 0) h = 7.6 + 3.2 * Math.floor(rand() * 2)
            let id = special ? 0 : shore ? choose([3, 7, 8, 9, 11]) : undefined
            if (special) c = 33
            if (shore && z === 0 && v === 58) c = 62
            if (x === -160 && z === -160 && u === 58 && v === 22) {
              h = 108
              id = 6
            }
            if (x === -160 && z === 0 && u === 22 && v === 22) id = 5
            if (x === 0 && z === 80 && u === 58 && v === 58) id = 4
            let w = shore ? 19 : 18 + Math.floor(rand() * 6),
              d = special ? 23 : 18 + Math.floor(rand() * 6)
            tower(b, walls, a, c, w, d, h, h >= 40 ? 0 : 1, id)
            lots.push([a, c, w, d])
          }
      }
      for (let k = 0; k < 4; k++) {
        if (x === 80 && z === 80 && k === 2) continue
        const a = x + 70.7,
          c = z + 12 + k * 17
        if (!(x === 80 && z === 0 && k === 1)) palm(b, walls, a, c, 6 + rand() * 4.5)
      }
      if (x !== 80) for (let i = 0; i < 3; i++) palm(b, walls, x + 12 + i * 23, z + 9.4, 6 + rand() * 3)
      blocks.push({ ...mid, garden, obj: b.finish(scene) })
    }
  // Mountain ridges on the far side of the bay
  const ridge = new Batch()
  for (let k = 0; k < 2; k++) {
    const point = (a, high) => {
      const t = (a * TAU) / 145,
        r = 505 + k * 105
      return [
        r * Math.sin(t),
        high ? 25 + 11 * Math.sin(t * 9) + 13 * Math.cos(t * 6) + rand() * 8 + k * 19 : -3,
        r * Math.cos(t),
      ]
    }
    let p = point(0, true)
    for (let i = 0; i < 145; i++) {
      const n = point(i + 1, true)
      ridge.quad(point(i + 1, false), point(i, false), p, n, k ? 0x344461 : 0x476358)
      p = n
    }
  }
  ridge.finish(scene, false, false)
  const lights = []
  let elapsed = 0
  for (let i = 0; i < 3; i++) lights.push(add(scene, new T.PointLight(0xffbc77, 0, 15, 1.75)))
  return {
    walls,
    lots,
    blocks,
    tick(p, { night: n, wet }, level, dt = 0) {
      elapsed += dt
      scenery(elapsed, p, n, level)
      for (let m of facades) m.emissiveIntensity = n * 1.65
      night.emissiveIntensity = 0.2 + n * 3
      asphalt.roughness = 0.52 - 0.36 * wet
      asphalt.metalness = 0.08 + 0.24 * wet
      for (let b of blocks) b.obj.visible = dist(p, b) < [164, 247, 390][level]
      for (let i = 0; i < 3; i++) {
        let l = lights[i],
          z = Math.round((p.z - 20) / 40) * 40 - 20 + i * 40
        l.position.set(Math.round(p.x / 80) * 80 + (Math.floor(z / 40) % 2 ? 4.7 : -4.7), 5.7, z)
        l.intensity = level === 0 ? 0 : 81 * n
      }
    },
  }
}
