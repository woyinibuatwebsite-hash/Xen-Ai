import { interiors, daylight, atlasFace, nightWindows } from './district.js'
import * as T from './three.js'
import { texture, std, plain, glass, shadow, chrome, tau } from './geo.js'
import { rng, mix } from './network.js'

const W = 0xffffff,
  iron = 0x293039
// Share a single atlas across the retail district. Use the same URL in
// the preload and the offline builder so photo mode also works offline.
const shops = new T.Texture()
shops.colorSpace = T.SRGBColorSpace
shops.anisotropy = 8
const image = new Image()
image.onload = () => {
  shops.image = image
  shops.needsUpdate = true
}
image.src = 'assets/arcade.webp'
const retail = std({ map: shops, emissiveMap: shops, emissive: W, emissiveIntensity: 0.38, roughness: 0.42 })
const cove = std({ emissive: 0xffbb6a, emissiveIntensity: 0.38, roughness: 0.34 })
const styles = [
  ['#203b4a', '#54798a', '#112737', '#6f8c96', 0xcacabf],
  ['#475253', '#8b999e', '#253038', '#cdb797', 0xe1dacd],
  ['#0d2330', '#356070', '#172e34', '#558294', 0x71868e],
  ['#51433b', '#8f8073', '#302823', '#a88a6d', 0xc59874],
  ['#324754', '#547082', '#233340', '#95a2a2', 0xe3e1d9],
  ['#36454a', '#6f7b7e', '#212733', '#ceac83', 0x7a6661],
]
function facade(s, id) {
  const deco = id === 1 || id === 3,
    n = deco ? 6 : 8
  const draw = (lit) => (c, w, h) => {
    const random = rng(id + 114)
    const dx = w / n,
      dy = h / 8
    c.fillStyle = lit ? '#000' : s[2]
    c.fillRect(0, 0, w, h)
    for (let row = 0; row < 8; row++)
      for (let col = 0; col < n; col++) {
        const x = col * dx,
          y = row * dy,
          inset = deco ? 9 : 2,
          cover = random(),
          tint = random()
        const light = random() < (row === 2 ? 0.68 : 0.33)
        const l = x + inset,
          r = dx - inset * 2,
          t = y + (deco ? 10 : 4),
          height = deco ? dy - 19 : dy - 9
        const grad = c.createLinearGradient(x, y, x, y + dy)
        if (lit) {
          if (!light) continue
          const tone = tint < 0.15 ? '#9fcdff' : tint > 0.84 ? '#fff1c9' : '#ffbb70'
          grad.addColorStop(0, tone)
          grad.addColorStop(1, '#301e14')
          c.fillStyle = grad
          c.fillRect(l, t, r, height)
          c.fillStyle = '#151316aa'
          c.fillRect(l, t + height * 0.68, r, height * 0.32)
          c.fillStyle = tone
          c.fillRect(l + 5, t + 6, r - 10, 2)
        } else {
          if (deco) {
            c.fillStyle = id === 3 ? '#b28c71' : '#c1beb6'
            c.fillRect(x, y, dx, dy)
            c.fillStyle = '#00000026'
            c.fillRect(x, y, dx, 2)
            c.fillRect(x, y, 2, dy)
            c.fillStyle = '#192733'
            c.fillRect(l - 3, t - 3, r + 6, height + 5)
          }
          grad.addColorStop(0, s[0])
          grad.addColorStop(0.28, s[1])
          grad.addColorStop(0.87, s[0])
          grad.addColorStop(1, s[2])
          c.fillStyle = grad
          c.fillRect(l, t, r, height)
          c.fillStyle = tint < 0.25 ? '#02070f55' : tint > 0.74 ? '#fff9e621' : '#e1e9ed09'
          c.fillRect(l, t, r, height)
          if (tint < 0.14) {
            c.fillStyle = s[3]
            c.fillRect(l + 1, t + 4, r * 0.23, height - 5)
          }
          c.fillStyle = '#080d18ad'
          c.fillRect(l, t, r, 5)
          c.fillStyle = '#141e24'
          c.fillRect(x, y + dy - 3, dx, 3)
          c.fillStyle = '#dae1df8a'
          c.fillRect(x, y + dy - 3, dx, 1.5)
          c.fillStyle = '#00000064'
          c.fillRect(l, t + height - 14, r, 2)
          c.fillStyle = '#ffffff5c'
          c.fillRect(l + 1, t, 1, height)
          c.fillRect(l, t + height - 1, r, 1)
        }
        if (cover > 0.57) {
          c.fillStyle = lit ? '#553d29bb' : '#c6c5be73'
          const len = (cover - 0.56) * 1.9 * height
          c.fillRect(l, t, r, len)
          c.fillStyle = '#101d2750'
          for (let i = 1; i < len; i += 3) c.fillRect(l, t + i, r, 1)
        }
        c.fillStyle = lit ? '#080604' : '#14232d'
        c.fillRect(x + dx / 2 - 1, t, 2, height)
        c.fillRect(l, t + height * 0.21, r, 1.5)
      }
  }
  return interiors(
    std({
      map: texture(512, 768, draw(false)),
      emissiveMap: texture(512, 768, draw(true)),
      emissive: W,
      metalness: deco ? 0.07 : 0.51,
      roughness: deco ? 0.68 : 0.19,
      envMapIntensity: 0.65,
    }),
    deco
  )
}
export const facades = styles.map(facade)
export function lightCity(night) {
  daylight(night)
  nightWindows(night)
  for (const mat of facades) mat.emissiveIntensity = night * 1.05 + 0.025
  retail.emissiveIntensity = 0.22 + night * 0.61
  cove.emissiveIntensity = 0.3 + night * 2.4
}

// Extruded floor plans with independently modelled corners, setbacks,
// sloping curtain walls, balcony lips and service penthouses.
function perimeter(x, z, w, d, r, steps = 3, rotation = 0) {
  const ring = []
  for (let j = 0; j < 4; j++) {
    const cx = (w / 2 - r) * (j === 0 || j === 3 ? 1 : -1),
      cz = (d / 2 - r) * (j < 2 ? 1 : -1)
    for (let k = 0; k <= steps; k++) {
      const a = tau * 0.25 * (j + k / steps)
      const i = cx + r * Math.cos(a),
        v = cz + r * Math.sin(a)
      ring.push([
        x + Math.cos(rotation) * i + Math.sin(rotation) * v,
        z + Math.cos(rotation) * v - Math.sin(rotation) * i,
      ])
    }
  }
  return ring
}
function band(b, lo, hi, y, h, tint, m = plain, scale = 0, stories = 1, cap = false) {
  let u = 0
  for (let k = 0; k < lo.length; k++) {
    const next = (k + 1) % lo.length,
      [ax, az] = lo[k],
      [bx, bz] = lo[next],
      [cx, cz] = hi[next],
      [dx, dz] = hi[k]
    const p = [ax, y, az],
      q = [bx, y, bz],
      r = [cx, y + h, cz],
      s = [dx, y + h, dz]
    const span = scale ? Math.hypot(ax - bx, az - bz) / scale : 1
    b.face(q, p, s, r, tint, m, span, stories)
    if (scale) {
      const uv = b.data.get(m).uv
      for (let i = uv.length - 8; i < uv.length; i += 2) uv[i] += u
      u += span
    }
    if (cap && k > 0 && next !== 0)
      b.face(r, s, [hi[0][0], y + h, hi[0][1]], [hi[0][0], y + h, hi[0][1]], tint)
  }
}
function shopRow(b, x, z, side, span, depth, id, baseColor) {
  const a = (side * Math.PI) / 2,
    s = Math.sin(a),
    c = Math.cos(a)
  const point = (t, y, d) => [x + c * t + s * d, y, z + c * d - s * t]
  const box = (t, y, d, w, h, r, color, m) => b.box(...point(t, y, d), w, h, r, color, m, a)
  const shade = point(0, 0.034, depth + 0.7)
  b.floor(...shade, span * 1.57, 12.83, W, shadow, a)
  const D = depth + 0.04,
    count = Math.max(2, Math.round(span / 10)),
    w = (span - 1) / count
  for (let k = 0; k < count; k++) {
    const i = (id + 3 * k + side * 2) % 8,
      l = -span / 2 + 0.5 + k * w,
      r = l + w
    const u = (i % 2) * 0.5,
      v = 0.75 - Math.floor(i / 2) * 0.25
    const corner = [point(l, 0.1, D), point(r, 0.1, D), point(r, 4.99, D), point(l, 4.99, D)]
    if ((i + k + side * 3 + Math.abs(Math.floor(x / 50))) % 3 === 0 || (k === 1 && id % 2)) {
      atlasFace(b, 4 + ((id + k + side + Math.abs(Math.floor(z))) % 4), corner)
      box(l + w * 0.52, 2.04, D + 0.048, 0.058, 3.88, 0.083, iron)
      for (const dir of [-1, 1])
        box(l + w * 0.52 + dir * 0.108, 1.79, D + 0.142, 0.038, 0.82, 0.04, 0xbaac90, chrome)
    } else {
      b.face(...corner, W, retail)
      const uv = b.data.get(retail).uv
      uv.splice(-8, 8, u + 0.004, v + 0.003, u + 0.496, v + 0.003, u + 0.496, v + 0.247, u + 0.004, v + 0.247)
    }
    box(l + w * 0.5, 0.17, D + 0.07, w - 0.17, 0.22, 0.16, iron)
    if (i === 4 || i === 2 || i === 7) {
      const tint = i === 2 ? 0x2f514c : i === 4 ? 0x95302a : 0x635247
      const a = point(l + 0.24, 4.01, D + 0.12),
        d = point(r - 0.24, 4.01, D + 0.12)
      const f = point(l + 0.24, 3.52, D + 1.7),
        g = point(r - 0.24, 3.52, D + 1.7)
      b.face(f, g, d, a, tint)
      b.face(a, d, g, f, tint)
      box(l + w * 0.5, 3.42, D + 1.7, w - 0.48, 0.23, 0.073, tint)
      box(l + w * 0.5, 3.29, D + 1.7, w - 0.48, 0.024, 0.078, 0xffe2ac)
    }
    box(l, 2.53, D + 0.145, 0.31, 5.05, 0.49, baseColor)
    box(l, 2.53, D + 0.404, 0.095, 4.92, 0.023, iron)
    box(l + w * 0.5, 4.97, D + 0.82, w - 0.08, 0.154, 1.74, id % 2 ? 0x232b32 : 0x594b43)
    box(l + w * 0.5, 4.879, D + 1.41, w - 0.3, 0.031, 0.063, 0xffdfa7, cove)
    if (k === count - 1) box(r, 2.53, D + 0.145, 0.37, 5.05, 0.48, baseColor)
    if ((i === 0 || i === 5 || i === 4) && w > 7) {
      box(l + 0.9, 3.55, D + 0.76, 0.15, 1.01, 1.36, iron)
      box(l + 0.9, 3.55, D + 0.99, 0.17, 0.82, 0.82, 0xfce2bd, cove)
      box(l + 0.9, 4.13, D + 0.98, 0.058, 0.34, 0.058, iron)
    }
  }
  box(0, 0.046, D + 0.73, span, 0.145, 1.73, 0xaaa6a1)
}
export function tower(b, x, z, w, d, h, style, kind, fronts = [0, 1, 2, 3]) {
  const id = style % 6,
    skin = facades[id],
    trim = styles[id][4]
  const number = Math.floor(Math.abs(3.19 * x + 17.61 * z) + style) % 8
  const round = kind === 1 || kind === 3
  const pw = Math.min(46, w + 10),
    pd = Math.min(46, d + 10)
  b.floor(x, 0.03, z, pw + 37, pd + 37, W, shadow)
  b.floor(x, 0.028, z, pw * 1.32, pd * 1.32, W, shadow)
  b.box(x, 2.525, z, pw, 5.07, pd, 0x94a8be, facades[2], 0, 2, 0.125)
  for (const i of fronts) shopRow(b, x, z, i, i % 2 ? pd : pw, (i % 2 ? pw : pd) / 2, number, trim)
  function slab(y, w, d, r, h, col, m = plain, angle = 0) {
    const p = perimeter(x, z, w, d, r, r > 3 ? 4 : 1, angle)
    band(b, p, p, y, h, col, m, 0, 1, true)
  }
  slab(5, pw + 3.6, pd + 3.6, 1.88, 0.33, trim)
  slab(5.33, pw + 0.5, pd + 0.5, 0.9, 0.81, iron)
  slab(6.14, pw + 1, pd + 1, 1, 0.18, trim)
  for (const i of fronts) {
    const a = (Math.PI * i) / 2,
      span = i % 2 ? pd : pw,
      depth = (i % 2 ? pw : pd) * 0.5 + 0.26
    for (let k = 0; k < 9; k++) {
      const q = span * (k - 4) * 0.099
      b.box(
        x + Math.sin(a) * depth + Math.cos(a) * q,
        5.74,
        z + Math.cos(a) * depth - Math.sin(a) * q,
        span * 0.064,
        0.48,
        0.094,
        0x3e4651,
        chrome,
        a
      )
    }
  }
  // Low podiums and setbacks break up the skyline at pedestrian level.
  const floors = Math.max(4, Math.round(h / 3.52))
  let y = 6.31,
    topWidth = w,
    topDepth = d
  function rise(n, W0, D0, W1, D1, r, angle0 = 0, angle1 = 0) {
    const hh = n * 3.52
    const from = perimeter(x, z, W0, D0, r, round ? 4 : 1, angle0)
    const to = perimeter(x, z, W1, D1, Math.min(r, 0.49 * Math.min(W1, D1)), round ? 4 : 1, angle1)
    band(b, from, to, y, hh, W, skin, id === 1 || id === 3 ? 17 : 21, n / 8, true)
    if (kind === 0 || kind === 2) {
      for (let j = 0; j < from.length; j += 2) {
        const k = (j + from.length - 1) % from.length
        const span = Math.hypot(from[k][0] - from[j][0], from[k][1] - from[j][1])
        const n = Math.max(2, Math.ceil(span / (kind === 0 ? 4.1 : 6.7)))
        for (let f = 0; f < n; f++) {
          const q = f / n
          const a = mix(from[j][0], from[k][0], q),
            v = mix(from[j][1], from[k][1], q)
          if (kind === 0) b.box(a, y + hh / 2, v, 0.31, hh + 0.5, 0.48, trim)
          else
            b.pipe(
              [a, y, v],
              [mix(to[j][0], to[k][0], q), y + hh, mix(to[j][1], to[k][1], q)],
              0.19,
              0.166,
              trim,
              plain,
              4,
              false
            )
        }
      }
    }
    y += hh
    slab(y - 0.04, W1 + 1.32, D1 + 1.32, r + 0.5, 0.37, trim, plain, angle1)
    topWidth = W1
    topDepth = D1
  }
  if (kind === 0) {
    const main = Math.ceil(0.61 * floors),
      mid = Math.ceil((floors - main) * 0.65)
    rise(main, w, d, w, d, 1.9)
    rise(mid, w * 0.81, d * 0.83, w * 0.81, d * 0.83, 1.66)
    if (floors > main + mid) rise(floors - main - mid, w * 0.49, d * 0.53, w * 0.49, d * 0.53, 1.22)
    b.pipe([x, y, z], [x, y + 13, z], 0.29, 0.078, 0xa2a3a5, chrome)
    b.box(x, y + 13, z, 0.22, 0.31, 0.22, 0xff4021, cove)
  } else if (kind === 1) {
    // Soft oval footprint. Cantilevered ribbon balconies change width.
    const r = Math.min(w, d) * 0.38
    rise(floors, w, d, w, d, r)
    const stride = floors > 14 ? 2 : 1
    for (let k = 1; k < floors; k += stride) {
      const v = 6.31 + k * 3.52,
        extend = 2.04 + Math.sin(k * 0.71) * 0.92
      slab(v, w + extend, d + extend, r + 0.6, 0.24, trim)
      if (k < 8) {
        const a = perimeter(x, z, w + extend - 0.3, d + extend - 0.3, r + 0.48, 4)
        band(b, a, a, v + 0.21, 0.85, 0x49626a, glass)
        band(b, a, a, v + 1.06, 0.069, 0xc2c3bb, chrome)
      }
    }
  } else if (kind === 2) {
    const main = Math.ceil(0.34 * floors)
    rise(main, w + 3, d + 3, w + 3, d + 3, 2.8)
    rise(floors - main, w, d, w * 0.62, d * 0.74, Math.min(w, d) * 0.2)
    slab(y + 0.33, topWidth + 0.27, topDepth + 0.27, 2.45, 0.14, 0xffeacd, cove)
  } else {
    const count = floors > 13 ? 5 : 3,
      per = Math.floor(floors / count)
    for (let i = 0; i < count; i++) {
      const a = i * 0.108
      const r = Math.min(w, d) * 0.28
      rise(i === count - 1 ? floors - i * per : per, w, d, w, d, r, a, a + 0.108)
    }
  }
  b.box(x, y + 1.23, z, topWidth * 0.55, 2.2, topDepth * 0.52, 0x5a5d61)
  for (const k of [-1, 1]) b.pipe([x + k * 2, y + 2, z], [x + k * 2, y + 3, z], 1.6, 1.8, 0x969899, plain, 10)
}
