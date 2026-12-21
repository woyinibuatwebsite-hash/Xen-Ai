import { Geo, group, plain, neon, chrome, glass, tau, board } from './geo.js'
import { arena, move, dist, rng } from './network.js'
const aqua = 0x48f4ff,
  pink = 0xff4596,
  silver = 0x9fa6cb,
  night = 0x161835
// Causeway arches, LED curbs and checkpoint stripes follow the road spline.
export function circuit(b, e, a, z, i, strip, paint) {
  const w = e.width
  const bridge = e.a[0] === 'D'
  for (let side of [-1, 1]) {
    const q = move(a, side * (w - 0.43)),
      t = move(z, side * (w - 0.43))
    if (i % 2 === 0 && !bridge)
      strip(
        b,
        a,
        z,
        side * w - (side > 0 ? 1.18 : -0.12),
        side * w - (side > 0 ? 0.12 : -1.18),
        0.1,
        i % 4 === 0 ? pink : 0xebeaff,
        paint,
      )
    if (bridge && a.s > 226 && a.s < 342) continue
    b.pipe(
      [q.x, q.h + 0.72, q.z],
      [t.x, t.h + 0.72, t.z],
      0.085,
      0.085,
      side < 0 ? aqua : pink,
      neon,
      4,
      false,
    )
    if (!bridge && i % 10 === 1) b.box(q.x, q.h + 1.35, q.z, 0.22, 1.25, 0.22, aqua, neon)
  }
  if (bridge && i % 4 === 0 && a.s > 99 && a.s < 218) {
    const curve = (j, y = 0) => {
      const q = move(a, Math.cos((j * Math.PI) / 12) * (w + 1.2))
      return [q.x, q.h + y + Math.sin((j * Math.PI) / 12) * 13.5, q.z]
    }
    for (let j = 0; j < 12; j++) {
      b.pipe(curve(j), curve(j + 1), 0.34, 0.34, night, plain, 6, false)
      b.pipe(curve(j, -0.55), curve(j + 1, -0.55), 0.17, 0.17, i % 8 ? pink : aqua, neon, 5, false)
    }
  }
}
function deck(b, road) {
  const { x, z, h, radius: r } = arena
  const at = (i, d, y) => [x + Math.sin((i * tau) / 112) * d, h + y, z + Math.cos((i * tau) / 112) * d]
  // Asphalt is tiled, with an open north and south exit.
  for (let i = 0; i < 112; i++) {
    const ring = (lo, hi, y, col, mat = neon) =>
      b.face(at(i, lo, y), at(i, hi, y), at(i + 1, hi, y), at(i + 1, lo, y), col, mat)
    const col = i % 8 < 4 ? pink : aqua
    for (let k = 0; k < 6; k++) ring(k * 10, (k + 1) * 10, 0.07, 0xe0dcff, road)
    ring(7, 7.32, 0.102, aqua)
    ring(39.5, 39.7, 0.105, 0xbcb5e5)
    if (i % 2 === 0) ring(23.5, 24.1, 0.1, col)
    if (Math.abs(Math.sin(((i + 0.5) * tau) / 112)) * r < 12) continue
    ring(56, 57.6, 0.11, col)
    b.face(at(i, r, -9), at(i, r, 1), at(i + 1, r, 1), at(i + 1, r, -9), night, plain)
    b.face(at(i, r, 1), at(i, r, -9), at(i + 1, r, -9), at(i + 1, r, 1), night, plain)
    b.pipe(at(i, r, 1), at(i + 1, r, 1), 0.16, 0.16, col, neon, 4, false)
    if (i % 8 === 0) {
      // Concave panels facing drivers on the deck.
      const ad =
        i % 16 ? board('NEON   COAST', '#23133b', '#ff91d0') : board('XEN   /   DRIVE', '#111e35', '#6dfaff')
      b.face(at(i + 2, r, 1.23), at(i - 2, r, 1.23), at(i - 2, r, 4.45), at(i + 2, r, 4.45), 0xffffff, ad)
      b.pipe(at(i - 2, r, 4.48), at(i + 2, r, 4.48), 0.075, 0.075, i % 16 ? pink : aqua, neon, 4, false)
      for (let o of [-2, 2]) b.pipe(at(i + o, r, 0), at(i + o, r, 4.5), 0.11, 0.11, silver, plain, 5, false)

      b.pipe(at(i, r + 0.45, 0), at(i, r + 0.45, 10), 0.22, 0.13, silver, plain, 5, false)
      b.pipe(at(i, r + 0.45, 5), at(i, r + 0.45, 10), 0.22, 0.16, col, neon, 5, false)
      b.pipe(at(i, r, 10), at(i, r - 2, 10), 0.16, 0.16, 0xf4faff, neon)
    }
  }
  b.pipe([x, -6, z], [x, h - 0.12, z], 58, 60, 0x454566, plain, 64)
}
function ferris(scene, b) {
  const x = 968,
    z = 180,
    y = 59,
    root = group(scene, x, y, z),
    frame = new Geo(),
    cars = []
  const at = (j, d = 44, side = 0) => [side, Math.cos((j * tau) / 28) * d, Math.sin((j * tau) / 28) * d]
  b.pipe([x, -2, z], [x, 6.9, z], 40, 43, 0x292a49, plain, 32)
  for (let s of [-1, 1])
    for (let d of [-1, 1]) {
      b.pipe([x + 11 * s, 6, z + d * 22], [x + 5 * s, y, z], 1.48, 1, silver, chrome)
      b.pipe([x + 12.4 * s, 6, z + d * 22], [x + 6 * s, y, z], 0.28, 0.22, pink, neon)
    }
  frame.pipe([-10, 0, 0], [10, 0, 0], 5, 5, aqua, neon, 16)
  for (let j = 0; j < 28; j++) {
    for (let side of [-3, 3]) {
      frame.pipe(at(j, 44, side), at(j + 1, 44, side), 0.49, 0.49, j % 2 ? pink : aqua, neon)
      frame.pipe(at(j, 39, side), at(j + 1, 39, side), 0.22, 0.22, 0xfce8ff, neon)
      frame.pipe(at(j, 44, side), at(j + 0.5, 39, side), 0.28, 0.28, silver)
      frame.pipe(at(j, 44, side), at(0, 0, -side), 0.17, 0.15, 0x9683e5, neon, 4, false)
    }
    const c = group(root, ...at(j)),
      cab = new Geo()
    cab.box(0, -1.9, 0, 5.7, 3.64, 4.1, 0x485081, glass)
    for (let h of [-3.6, -0.5]) cab.box(0, h, 0, 5.9, 0.59, 4.3, j % 2 ? aqua : pink, neon)
    cab.build(c, false)
    cars.push(c)
  }
  frame.build(root, false)
  return (p, clock, level) => {
    root.visible = dist(p, { x, z }) < [325, 450, 665][level]
    if (root.visible) {
      root.rotation.x = clock * 0.089
      for (const c of cars) c.rotation.x = -root.rotation.x
    }
  }
}
export function nila(scene, bucket, road, tower) {
  const b = bucket(775, 180)
  deck(b, road)
  const wheel = ferris(scene, bucket(884, 180))
  const random = rng(179)
  // The inner harbour has its own skyline and covered pits.
  for (let k = 0; k < 2; k++)
    for (let j = 0; j < 7; j++) {
      let x = 978 + j * 44,
        z = k ? 344 : 53,
        t = bucket(x, z)
      t.box(x, 1, z, 47, 11, 105, 0x57596b)
      let h = 26 + random() * 90
      tower(t, x, z, 32, 36, h, j % 4, j % 4)
      for (let m of [-1, 1]) t.box(x + 16.3 * m, h * 0.5, z, 0.32, h, 1.25, k ? aqua : pink, neon)
    }
  for (let x = 860; x <= 1160; x += 20) {
    const b = bucket(x, 439)
    b.box(x, 1, 439, 20.2, 12, 40, 0x444363)
    for (let i = 0; i < 7; i++)
      b.box(x, 7 + i * 1.12, 450 - i * 2.15, 20.2, 2, 2.22, i % 2 ? 0x504890 : 0x48486b)
    b.box(x, 15, 431, 1, 16, 1, night)
    b.box(x, 23, 439, 20.12, 0.96, 23, 0x97a4bf)
    b.box(x, 22.4, 450, 20.2, 0.4, 0.63, pink, neon)
  }
  // New start/finish gantry, far side of the drift deck.
  for (let d of [-1, 1]) {
    b.box(775 + d * 12.5, 12, 94, 0.83, 10, 0.85, night)
    b.box(775 + d * 12.17, 12, 94, 0.25, 10, 0.25, aqua, neon)
    const z = 94 + d * 0.64,
      a = 11 * d
    b.face(
      [775 - a, 15, z],
      [775 + a, 15, z],
      [775 + a, 19, z],
      [775 - a, 19, z],
      0xffffff,
      board('NILA   /   CIRCUIT', '#171831', '#9dfaff'),
    )
  }
  b.box(775, 17, 94, 26, 4.25, 1.2, 0x231e40)
  for (let i = 0; i < 22; i++)
    for (let j = 0; j < 2; j++)
      b.floor(764.5 + i, 7.13, 94 + j, 0.99, 1, (i + j) % 2 ? 0x111321 : 0xf4faff, plain)
  return wheel
}
