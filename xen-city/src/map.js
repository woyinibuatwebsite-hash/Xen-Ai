// Coordinates are metres. North is -Z and east is +X.
export const X = [-240, -160, -80, 0, 80, 160],
  Z = [-240, -160, -80, 0, 80, 160, 240]
export const limits = { left: -253, right: 209, top: -253, bottom: 253 }
export const spawn = { x: 167.6, z: 130 }
export const parking = [
  { x: 165.1, z: 128.3 },
  { x: 169.8, z: 128.6 },
]
export const spots = [
  { x: 149, z: 137, name: 'Rumah Xin', icon: 'home' },
  { x: 149, z: 113, name: 'Garasi', icon: 'garage' },
  { x: 151, z: 33, name: 'Kopi Ombak', icon: 'cup' },
  { x: 170, z: -80, name: 'Dermaga', icon: 'anchor' },
  { x: 7, z: -46, name: 'Taman Kota', icon: 'leaf' },
  { x: -86, z: -124, name: 'Menara Xen', icon: 'tower' },
  { x: -151, z: 38, name: 'Pasar Senja', icon: 'shop' },
  { x: 40, z: 152, name: 'Studio 88', icon: 'pin' },
  { x: 170, z: 210, name: 'Pantai Selatan', icon: 'sun' },
  { x: 185, z: 61, name: 'Bianglala', icon: 'wheel' },
  { x: 187, z: -158, name: 'Mercusuar', icon: 'tower' },
  { x: -208, z: 152, name: 'Taman Barat', icon: 'leaf' },
]
export const jobs = [
  {
    title: 'Pesanan pertama',
    steps: [
      [2, 'Ambil kopi di Kopi Ombak'],
      [3, 'Antar kopi ke Dermaga'],
    ],
    pay: 65000,
  },
  {
    title: 'Kabar dari pusat kota',
    steps: [
      [4, 'Ambil dokumen di Taman Kota'],
      [5, 'Antar ke Menara Xen'],
    ],
    pay: 85000,
  },
  {
    title: 'Cetak kilat',
    steps: [
      [6, 'Ambil poster di Pasar Senja'],
      [7, 'Kirim ke Studio 88'],
    ],
    pay: 100000,
  },
  {
    title: 'Tur pesisir',
    steps: [
      [8, 'Kunjungi Pantai Selatan'],
      [3, 'Lewati Dermaga'],
      [1, 'Kembali ke Garasi'],
    ],
    pay: 120000,
  },
  {
    title: 'Taksi senja',
    needs: 1,
    steps: [
      [7, 'Jemput kru studio dengan mobil'],
      [6, 'Singgah di pasar dengan mobil'],
      [9, 'Antar kru ke bianglala'],
    ],
    pay: 165000,
  },
  {
    title: 'Kurir roda dua',
    needs: 2,
    steps: [
      [6, 'Ambil paket dengan motor'],
      [5, 'Bawa ke menara dengan motor'],
      [2, 'Antar paket ke kedai kopi'],
    ],
    pay: 145000,
  },
  {
    title: 'Kartu pos Aruna',
    photo: true,
    steps: [
      [9, 'Foto di dekat bianglala'],
      [3, 'Foto di dermaga'],
      [10, 'Foto di dekat mercusuar'],
    ],
    pay: 180000,
  },
  {
    title: 'Festival keliling',
    steps: [
      [11, 'Ambil tiket di Taman Barat'],
      [4, 'Bagikan di Taman Kota'],
      [8, 'Mampir ke Pantai Selatan'],
      [9, 'Bawa sisa tiket ke bianglala'],
    ],
    pay: 215000,
  },
]
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const ease = (x, y, r, dt) => x + (y - x) * (1 - Math.exp(-r * dt))
export const delta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function rng(seed = 721) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const area = (p) =>
  p.x > 173
    ? 'Pantai Aruna'
    : p.x > 149
      ? 'Jl. Samudra'
      : p.z < -90
        ? 'Pusat Kota'
        : p.x < -100
          ? 'Kota Lama'
          : p.z > 96
            ? 'Bukit Senja'
            : p.x < 6 && p.x > -85 && p.z < 3 && p.z > -85
              ? 'Taman Kota'
              : 'Aruna Tengah'
const nearest = (arr, n) => arr.reduce((a, b) => (Math.abs(a - n) < Math.abs(b - n) ? a : b))
export function road(p) {
  let x = clamp(p.x, X[0], X.at(-1)),
    z = clamp(p.z, Z[0], Z.at(-1)),
    u = nearest(X, x),
    v = nearest(Z, z)
  return Math.abs(u - x) < Math.abs(v - z) ? { x: u, z } : { x, z: v }
}
// All junctions connect in both directions. Enumerate legal elbows between road projections.
export function route(p, q) {
  const a = road(p),
    b = road(q)
  const paths = []
  if (X.includes(a.x) && Z.includes(b.z)) paths.push([{ x: a.x, z: b.z }])
  if (Z.includes(a.z) && X.includes(b.x)) paths.push([{ x: b.x, z: a.z }])
  if ((a.x === b.x && X.includes(a.x)) || (a.z === b.z && Z.includes(a.z))) paths.push([])
  if (X.includes(a.x) && X.includes(b.x))
    for (const z of Z)
      paths.push([
        { x: a.x, z },
        { x: b.x, z },
      ])
  if (Z.includes(a.z) && Z.includes(b.z))
    for (const x of X)
      paths.push([
        { x, z: a.z },
        { x, z: b.z },
      ])
  let best = [],
    length = Infinity
  for (const mid of paths) {
    let path = [a, ...mid, b],
      len = path.slice(1).reduce((s, n, i) => s + dist(n, path[i]), 0)
    if (len < length) {
      best = path
      length = len
    }
  }
  return dist(p, q) < 19 ? [p, q] : [p, ...best, q]
}
// Broad phase by neighbourhood. Narrow phase is circle vs rectangles and circles.
export class Barriers {
  grid = new Map()
  cells(x, z, w, d, visit) {
    for (let i = Math.floor((x - w) / 20); i <= Math.floor((x + w) / 20); i++)
      for (let j = Math.floor((z - d) / 20); j <= Math.floor((z + d) / 20); j++) visit(i * 100 + j)
  }
  add(x, z, w, d, h = 12, r = 0) {
    let box = { x, z, w: w / 2, d: d / 2, h, r }
    this.cells(x, z, box.w, box.d, (key) => {
      if (!this.grid.has(key)) this.grid.set(key, [])
      this.grid.get(key).push(box)
    })
  }
  pole(x, z, r, h) {
    this.add(x, z, r * 2, r * 2, h, r)
  }
  push(p, r, base = 0) {
    const prevX = p.x,
      prevZ = p.z
    this.cells(p.x, p.z, r, r, (k) => {
      for (const o of this.grid.get(k) || []) {
        if (base > o.h) continue
        const dx = p.x - o.x,
          dz = p.z - o.z,
          rr = o.r + r
        const ax = o.r ? dx : dx - clamp(dx, -o.w, o.w),
          az = o.r ? dz : dz - clamp(dz, -o.d, o.d)
        const len2 = ax * ax + az * az
        if (len2 >= rr * rr) continue
        if (len2 > 1e-10) {
          const m = rr / Math.sqrt(len2) - 1
          p.x += ax * m
          p.z += az * m
        } else if (o.w - Math.abs(dx) < o.d - Math.abs(dz)) p.x = o.x + Math.sign(dx || 1) * (o.w + r)
        else p.z = o.z + Math.sign(dz || 1) * (o.d + r)
      }
    })
    p.x = clamp(p.x, limits.left + r, limits.right - r)
    p.z = clamp(p.z, limits.top + r, limits.bottom - r)
    return Math.hypot(prevX - p.x, prevZ - p.z) > 0.00001
  }
}
