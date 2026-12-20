import * as T from './three.js'
import { Batch, add, group, lit, TAU, metal, glass } from './mesh.js'
import { dist } from './map.js'
import { tokens } from './activities.js'

const ivory = 0xffefcb,
  coral = 0xea452b,
  cyan = 0x34e9ff,
  ink = 0x20354a
export const wheelSpeed = TAU / 42
// Upright gondolas share geometry. The two circular trusses are a single batch.
function observationWheel(scene, walls) {
  const base = group(scene, 190, 0, 49)
  const spin = group(base, 0, 18.6, 0)
  const foot = new Batch(),
    ring = new Batch(),
    seats = []
  const v = (r, t, z) => [r * Math.cos(t), r * Math.sin(t), z]
  foot.box(0, 0.36, 0, 18, 0.76, 7, ink)
  foot.box(0, 0.78, 0, 18.3, 0.12, 7.15, ivory)
  foot.box(0, 0.51, 0, 18.1, 0.12, 7.1, coral, lit)
  walls.add(190, 49, 18.3, 7.15, 0.88)
  for (const side of [-1, 1]) {
    for (const dir of [-1, 1]) {
      foot.tube([dir * 7, 0, side * 2.85], [0, 18.6, side * 2.52], 0.53, 0.31, ivory, metal)
      walls.pole(190 + dir * 7, 49 + side * 2.85, 0.54, 3.5)
    }
    foot.tube([-4.8, 6, side * 2.77], [4.8, 6, side * 2.77], 0.23, 0.23, ivory)
    for (let i = 0; i < 48; i++) {
      const a = (i * TAU) / 48,
        b = ((i + 1) * TAU) / 48,
        z = side * 1.25
      for (const r of [13.25, 15.1]) ring.tube(v(r, a, z), v(r, b, z), 0.115, 0.115, ivory, metal, 6)
      ring.tube(v(13.25, a, z), v(15.1, b, z), 0.06, 0.06, ivory, undefined, 5)
      ring.tube(v(15.25, a, z), v(15.25, b, z), 0.073, 0.073, i % 6 < 3 ? cyan : 0xff7939, lit, 5)
      if (i % 2 === 0) {
        ring.tube([0, 0, z], v(15.1, a, z), 0.068, 0.068, i % 4 ? coral : ivory, undefined, 6)
        if (side > 0) ring.tube(v(15.1, a, -z), v(15.1, a, z), 0.082, 0.082, ink)
      }
    }
  }
  foot.tube([0, 18.6, -2.8], [0, 18.6, 2.8], 0.69, 0.69, ink, metal)
  ring.tube([0, 0, -1.83], [0, 0, 1.83], 1.9, 1.9, coral, undefined, 28)
  for (let s of [-1, 1])
    ring.tube([-0.76, s * 0.95, 1.88], [0.76, -s * 0.95, 1.88], 0.21, 0.21, ivory, lit)
  foot.finish(base)
  ring.finish(spin, false)
  const cabins = [coral, 0x0ca3ba, 0xfdb941, 0x16365b].map((color) => {
    const b = new Batch()
    b.box(0, -1.36, 0, 1.78, 1.75, 1.85, color)
    b.box(0, -1.14, 0, 1.81, 0.98, 1.89, ink)
    b.box(0, -0.55, 0, 1.94, 0.17, 2, ivory)
    for (let s of [-1, 1]) {
      b.box(0, -0.19, s * 0.65, 0.1, 0.62, 0.11, ink)
      b.box(0, -1.9, s * 0.93, 1.36, 0.095, 0.035, ivory, lit)
    }
    b.box(0, -1.12, 0, 0.085, 1.14, 1.9, ivory)
    return b.finish(spin, false)
  })
  for (let i = 0; i < 24; i++) {
    const seat = i < 4 ? cabins[i] : add(spin, cabins[i % 4].clone())
    seat.position.set(...v(15.1, (TAU * i) / 24, 0))
    seats.push(seat)
  }
  return (t, p, level) => {
    base.visible = dist(p, { x: 190, z: 49 }) < [145, 235, 340][level]
    if (!base.visible) return
    spin.rotation.z = t * wheelSpeed
    for (const seat of seats) seat.rotation.z = -spin.rotation.z
  }
}

function lighthouse(scene, walls) {
  const base = group(scene, 194, 0, -158),
    b = new Batch()
  walls.pole(194, -158, 3.4, 23)
  for (let j = 0; j < 5; j++) {
    b.tube(
      [0, 4 * j, 0],
      [0, 4 * j + 4, 0],
      3.4 - 0.33 * j,
      3.4 - 0.33 * (j + 1),
      j % 2 ? coral : ivory,
      undefined,
      26,
    )
    if (j > 0)
      for (let s of [-1, 1]) b.box(s * (3.32 - 0.33 * j), 4 * j + 1.5, 0, 0.19, 1.34, 0.61, ink, glass)
  }
  b.box(-3.25, 1.65, 0, 0.42, 3.32, 1.98, ink)
  b.tube([0, 19.8, 0], [0, 20.45, 0], 2.1, 3.2, ink, undefined, 26)
  b.tube([0, 20.45, 0], [0, 23.4, 0], 1.55, 1.55, 0xffeaa2, lit, 24)
  b.tube([0, 23.4, 0], [0, 25.35, 0], 2.36, 0.2, coral, undefined, 26)
  b.tube([0, 25, 0], [0, 27.5, 0], 0.1, 0.05, ink)
  for (let i = 0; i < 20; i++) {
    const a = (TAU * i) / 20,
      z = Math.sin(a),
      x = Math.cos(a)
    b.tube([x * 3, 20.36, z * 3], [x * 3, 21.46, z * 3], 0.048, 0.048, ink)
    b.tube(
      [x * 3, 21.46, z * 3],
      [3 * Math.cos(a + TAU / 20), 21.46, 3 * Math.sin(a + TAU / 20)],
      0.052,
      0.052,
      ink,
    )
    if (i % 2 === 0) b.tube([x * 1.64, 20.42, z * 1.64], [x * 1.64, 23.5, z * 1.64], 0.1, 0.1, ink)
  }
  b.finish(base)
  const beacon = group(base, 0, 22, 0)
  const beam = new T.MeshBasicMaterial({
    color: 0xffebad,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  b.tube([1.6, 0, 0], [58, -5, 0], 0.81, 6, 0xffffff, beam, 24)
  b.finish(beacon, false, false)
  return (t, n) => {
    beacon.rotation.y = t * 0.64
    beam.opacity = n * 0.115
    beacon.visible = n > 0.03
  }
}

export function landmarks(scene, walls) {
  const wheel = observationWheel(scene, walls),
    tower = lighthouse(scene, walls)
  const lamp = add(scene, new T.SpotLight(0xfff4de, 0, 38, 0.53, 0.69, 1.67))
  scene.add(lamp.target)
  return (t, p, night, level) => {
    wheel(t, p, level)
    tower(t, night)
    lamp.intensity = p.driving ? (level === 0 ? 95 : 310) * night : 0
    if (lamp.intensity > 0) {
      const l = p.driving === 1 ? 2.3 : 1.3
      lamp.position.set(p.x + Math.sin(p.yaw) * l, 0.83, p.z - Math.cos(p.yaw) * l)
      lamp.target.position.set(p.x + Math.sin(p.yaw) * 16, -0.74, p.z - Math.cos(p.yaw) * 16)
    }
  }
}

export function streetEffects(scene, sim, state) {
  const b = new Batch()
  const gate = group(scene)
  for (let s of [-1, 1]) {
    b.box(s * 6.29, 2.44, 0, 0.21, 4.88, 0.22, cyan, lit)
    b.box(s * 6.23, 0.25, 0, 0.72, 0.5, 0.74, ink)
    b.box(s * 5.98, 2.47, 0, 0.13, 4.94, 0.15, ivory, lit)
    for (let i = 0; i < 3; i++)
      for (let k of [-1, 1])
        b.tube([s * 5.64, 1.5 + i + k * 0.36, 0], [s * 5.1, 1.5 + i, 0], 0.105, 0.105, cyan, lit)
  }
  b.box(0, 4.88, 0, 12.78, 0.22, 0.29, cyan, lit)
  b.box(0, 0.051, 0, 12, 0.03, 0.31, cyan, lit)
  b.finish(gate, false, false)
  const coin = group(scene)
  for (let s of [-1, 1]) b.tube([-0.27, s * 0.32, 0], [0.27, -s * 0.32, 0], 0.084, 0.084, 0xffe390, lit)
  b.finish(coin, false, false)
  add(
    coin,
    new T.Mesh(new T.TorusGeometry(0.61, 0.066, 6, 28), new T.MeshBasicMaterial({ color: 0xff9821 })),
  )
  const coins = tokens.map((o, i) => (i ? add(scene, coin.clone()) : coin))
  const flames = sim.rides.map((ride, i) => {
    for (let x of i ? [0.21] : [-0.7, 0.7]) {
      const z = i ? 0.99 : 2.1,
        y = i ? 0.42 : 0.31
      b.tube([x, y, z], [x, y, z + 0.97], 0.13, 0.009, 0x32bfff, lit)
      b.tube([x, y, z], [x, y, z + 0.54], 0.138, 0.016, 0xdeffff, lit)
    }
    return b.finish(ride.root, false, false)
  })
  let t = 0
  return (dt, photo = false) => {
    t += dt
    const target = sim.events.gate()
    gate.visible = !!target && !photo
    if (gate.visible) {
      gate.position.set(target.x, 0, target.z)
      gate.rotation.y = target.across ? Math.PI / 2 : 0
    }
    coins.forEach((o, i) => {
      const pt = tokens[i]
      o.visible =
        !photo && !state.career.coins.includes(i) && dist(pt, sim.player) < [38, 66, 88][state.level]
      if (!o.visible) return
      o.position.set(pt.x, 1.34 + 0.17 * Math.sin(t * 2.7 + i), pt.z)
      o.rotation.y = t * 2.3 + i
    })
    flames.forEach((o, i) => {
      o.visible = sim.player.driving === i + 1 && sim.player.boosting
      o.scale.y = 1 + 0.174 * Math.sin(t * 49)
    })
  }
}
