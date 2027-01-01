import * as T from './three.js'
import { Geo, std, texture, add, plain, shadow, tau, chrome, glass } from './geo.js'
import { rng, dist, move, edges, onRoad, places } from './network.js'

function palmTemplate() {
  const b = new Geo(),
    random = rng(7616)
  const fronds = texture(512, 256, (c, w, h) => {
    c.strokeStyle = '#cab74f'
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(0, 128)
    c.lineTo(w, 128)
    c.stroke()
    for (let s of [-1, 1])
      for (let j = 0; j < 65; j++) {
        const t = j / 67,
          x = 512 * t,
          y = 128
        const spread = Math.pow(Math.sin(t * Math.PI), 0.62)
        const l = spread * (86 + random() * 38),
          d = (0.15 + 0.74 * t) * l
        c.fillStyle = ['#8fa653', '#5a8b43', '#477142', '#69954a', '#b6b959'][Math.floor(random() * 5)]
        c.beginPath()
        c.moveTo(x, y - s * 2)
        c.quadraticCurveTo(x + d * 0.42, y + s * l * 0.74, x + d, y + s * l)
        c.quadraticCurveTo(x + d * 0.6 + 4, y + s * l * 0.63, x + 6, y)
        c.fill()
      }
  })
  const bark = texture(128, 512, (c, w, h) => {
    c.fillStyle = '#796351'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = i % 2 ? '#936f50' : '#846649'
      c.fillRect(0, i * 20, w, 17)
      c.fillStyle = '#43392d'
      c.fillRect(0, i * 20, w, 3)
      c.fillStyle = '#ccac80'
      c.fillRect(0, i * 20 + 4, w, 2)
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#ffffff31' : '#170f1540'
      c.fillRect(random() * w, random() * h, 2, random() * 12)
    }
  })
  const trunk = std({ map: bark })
  const leaf = std({
    map: fronds,
    side: T.DoubleSide,
    alphaTest: 0.39,
    roughness: 0.78,
    emissive: 0x112007,
    emissiveIntensity: 0.31,
  })
  const stem = (y, r, a) => [0.008 * y * y + Math.sin(a) * r, y, r * Math.cos(a)]
  const rings = [
    [0, 0.35],
    [0.49, 0.246],
    [1.5, 0.199],
    [3, 0.167],
    [5.4, 0.135],
    [7.23, 0.133],
    [7.85, 0.217],
    [8, 0.159],
  ]
  for (let j = 1; j < rings.length; j++) {
    const [y, r] = rings[j - 1],
      [Y, R] = rings[j]
    for (let k = 0; k < 8; k++) {
      const a = (tau * k) / 8,
        d = (tau * (k + 1)) / 8
      b.face(stem(y, r, a), stem(y, r, d), stem(Y, R, d), stem(Y, R, a), 0xffffff, trunk, 0.32, (Y - y) / 3.7)
    }
  }
  for (let i = 0; i < 17; i++) {
    const a = i * 2.39996,
      r = 2.35 + random() * 1.54,
      trend = i / 17
    const end = trend * 4.6 - 2.48 + random() * 0.61
    const shade = [0x849b71, 0xb6bd7a, 0xe7efc1, 0xfaffdb][Math.floor(trend * 4)]
    const pt = (t, s) => {
      const dir = a + 0.27 * t,
        offset = r * t * (1 - trend ** 4 * 0.47)
      return [
        0.5 + Math.sin(dir) * offset + Math.cos(dir) * s * 0.65,
        7.88 + end * t + Math.sin(t * Math.PI) * 1.16 + s * (0.36 + 0.22 * Math.sin(a)),
        Math.cos(dir) * offset - Math.sin(dir) * s * 0.65,
      ]
    }
    for (let j = 0; j < 6; j++) {
      const t = j / 6,
        q = (j + 1) / 6
      b.face(pt(t, -1), pt(q, -1), pt(q, 1), pt(t, 1), shade, leaf)
      const uv = b.data.get(leaf).uv
      uv.splice(-8, 8, t, 0, q, 0, q, 1, t, 1)
    }
  }
  b.floor(0, 0.017, 0, 3.94, 3.94, 0xffffff, shadow)
  return b.build(new T.Group()).children
}
function streetSign() {
  const map = texture(1024, 256, (c, w, h) => {
    c.fillStyle = '#095451'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#ebf7f0'
    c.fillStyle = '#fff'
    c.lineWidth = 5
    c.strokeRect(10, 10, w - 20, h - 20)
    c.fillRect(525, 22, 4, 208)
    c.font = 'bold 56px sans-serif'
    c.fillText('Tol Samudra', 120, 103, 366)
    c.fillText('Teluk Nila', 661, 103, 328)
    c.fillStyle = '#c1efdc'
    c.font = 'bold 35px sans-serif'
    c.fillText('PUSAT SAGARA', 122, 166)
    c.fillText('PESISIR TIMUR', 664, 166)
    c.lineWidth = 13
    for (const [x, a] of [
      [70, 0],
      [602, Math.PI / 2],
    ]) {
      c.save()
      c.translate(x, 120)
      c.rotate(a)
      c.beginPath()
      c.moveTo(0, 56)
      c.lineTo(0, -47)
      c.moveTo(-32, -13)
      c.lineTo(0, -49)
      c.lineTo(32, -13)
      c.stroke()
      c.restore()
    }
  })
  return std({ map, roughness: 0.56, emissiveMap: map, emissive: 0x969caa, emissiveIntensity: 0.67 })
}
const destinations = streetSign()
function gantry(b, x, z) {
  const p = 0x758189
  for (let i of [-1, 1]) {
    b.pipe([x + i * 10.79, 0, z], [x + i * 10.79, 7.9, z], 0.164, 0.128, p, plain, 10)
    b.box(x + i * 10.79, 0.45, z, 0.56, 0.9, 0.56, 0x8c9090)
    b.pipe([x + i * 10.79, 5.13, z], [x + i * 8.48, 7.5, z], 0.082, 0.082, p, plain, 6, false)
  }
  for (let y of [6.77, 7.67]) b.pipe([x - 10.78, y, z], [x + 10.78, y, z], 0.112, 0.112, p, plain, 8, false)
  for (let i = -10; i < 10; i++)
    b.pipe(
      [x + i, i % 2 ? 6.77 : 7.67, z],
      [x + i + 1, i % 2 ? 7.67 : 6.77, z],
      0.044,
      0.044,
      p,
      plain,
      5,
      false
    )
  b.box(x - 5, 7.23, z + 0.23, 9, 2.28, 0.16, 0x354c50, chrome)
  b.face(
    [x - 9.48, 6.1, z + 0.327],
    [x - 0.52, 6.1, z + 0.327],
    [x - 0.52, 8.35, z + 0.327],
    [x - 9.48, 8.35, z + 0.327],
    0xffffff,
    destinations
  )
  for (let i of [-8, -5, -2]) b.box(x + i, 8.38, z + 0.53, 0.82, 0.107, 0.28, 0xdcdac9)
}
function shelter(b, o, r) {
  const v = (x, y, z) => {
    const p = move(o, r * x, z)
    return [p.x, y, p.z]
  }
  const box = (x, y, z, w, h, d, t, m) => b.box(...v(x, y, z), w, h, d, t, m, -o.yaw)
  box(0, 0.19, 0, 3.46, 0.22, 7.6, 0xafa9a0)
  box(0, 3.42, 0, 3.64, 0.21, 7.64, 0x333d46)
  box(-1.8, 3.41, 0, 0.036, 0.124, 7.42, 0xedd29d)
  for (const z of [-3.32, 0, 3.32]) box(0.94, 1.79, z, 0.18, 3.21, 0.17, 0x293238)
  box(0.97, 1.86, 0, 0.058, 2.34, 6.58, 0x3e616f, glass)
  for (let j = 0; j < 5; j++) box(0.02 + j * 0.127, 0.879, 0, 0.105, 0.126, 5.43, 0xb48758)
  for (const z of [-2, 2]) box(0.3, 0.58, z, 0.41, 0.58, 0.09, 0x4c5156)
  box(0.02, 1.77, 3.22, 1.75, 2.57, 0.14, 0x293543)
  box(0, 1.79, 3.31, 1.56, 2.34, 0.04, 0xd4c495)
  for (let j = 0; j < 6; j++) box(0, 2.45 - j * 0.24, 3.348, 1.26, 0.1, 0.036, j % 2 ? 0x405264 : 0xb15c39)
}
export function boulevard(scene, bucket) {
  const random = rng(777),
    points = []
  const pole = 0x293038
  gantry(bucket(100, 102), 100, 102)
  gantry(bucket(100, -127), 100, -127)
  for (const e of edges) {
    if (![0, 3, 4].includes(e.zone) || e.samples.some((p) => p.h > 0)) continue
    for (let s of [-1, 1]) {
      for (let i = 19; i < e.len - 16; i += 19 + random() * 5) {
        const p = onRoad(e, i),
          o = move(p, s * (e.width + 4.68))
        if (places.some((q) => dist(q, o) < 28)) continue
        const b = bucket(o.x, o.z)
        const h = 0.78 + random() * 0.66,
          yaw = random() * tau
        points.push({ x: o.x, z: o.z, yaw, h, r: 0.88 + random() * 0.29 })
        if (e.zone === 4 && i > 150) continue
        b.floor(o.x, 0.111, o.z, 5.8, 5.2, 0xffffff, shadow)
        b.box(o.x, 0.214, o.z, 2.34, 0.338, 2.49, 0x989283, plain, -o.yaw)
        b.box(o.x, 0.397, o.z, 2.12, 0.061, 2.27, 0x35442e, plain, -o.yaw)
        if (i > 66 && i < 90 && e.zone === 0) shelter(b, move(p, s * (e.width + 6.39), 7), s)
        if (i < 24 || i > e.len - 40 || e.zone === 0) {
          for (let j = 0; j < 3; j++) {
            const q = move(p, s * (e.width + 0.63), j * 2.53)
            b.pipe([q.x, 0.09, q.z], [q.x, 0.894, q.z], 0.086, 0.081, pole, plain, 6)
            b.pipe([q.x, 0.685, q.z], [q.x, 0.75, q.z], 0.088, 0.088, 0xf1dba8, plain, 6, false)
          }
        }
        if (random() < 0.46) {
          const q = move(o, -s * 0.51, -2.17)
          b.pipe([q.x, 0, q.z], [q.x, 0.966, q.z], 0.264, 0.337, 0x385152, plain, 9)
          b.pipe([q.x, 0.969, q.z], [q.x, 1.04, q.z], 0.354, 0.34, pole, plain, 9)
        }
      }
    }
  }
  // Palms on the outside of the coastal expressway sit on structural planters.
  const flyover = edges.find((e) => e.id === 'D0J')
  for (let i = 19; i < flyover.len - 18; i += 16 + random() * 5) {
    if (i > 196 && i < 375) continue
    const p = onRoad(flyover, i)
    for (let s of [-1, 1]) {
      const a = move(p, s * (flyover.width + 2.55))
      const b = bucket(a.x, a.z)
      b.box(a.x, a.h - 1.06, a.z, 5.41, 2.32, 5.77, 0x8a8e90, plain, -a.yaw)
      b.box(a.x, a.h + 0.19, a.z, 4.45, 0.32, 4.92, 0x43583f, plain, -a.yaw)
      points.push({ x: a.x, y: a.h + 0.3, z: a.z, yaw: random() * tau, h: 0.85 + random() * 0.4, r: 0.93 })
    }
  }
  // The same three geometry buffers are reused along every boulevard.
  const matrix = new T.Object3D()
  const trees = palmTemplate().map((m) => {
    const batch = add(scene, new T.InstancedMesh(m.geometry, m.material, points.length))
    batch.castShadow = m.castShadow
    batch.receiveShadow = m.receiveShadow
    batch.frustumCulled = false
    return batch
  })
  let last = { x: Infinity, z: Infinity },
    quality = -1
  return (p, level) => {
    if (quality === level && dist(last, p) < 9) return
    quality = level
    last = { x: p.x, z: p.z }
    let i = 0
    for (const t of points) {
      if (dist(p, t) > [134, 192, 265][level]) continue
      matrix.position.set(t.x, t.y ?? 0.193, t.z)
      matrix.scale.set(t.r, t.h, t.r)
      matrix.rotation.y = t.yaw
      matrix.updateMatrix()
      for (const batch of trees) batch.setMatrixAt(i, matrix.matrix)
      i++
    }
    for (const batch of trees) {
      batch.count = i
      batch.instanceMatrix.needsUpdate = true
    }
  }
}
