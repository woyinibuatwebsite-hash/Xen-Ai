import { sheltered } from './trips.js'
import { weatherFX } from './weather.js'
import * as T from './three.js'
import { texture, add, Geo, neon } from './geo.js'
import { vehicle } from './motor.js'
import { move, dist, dir, delta, clamp, mix, edges } from './network.js'

const haze = texture(64, 64, (c) => {
  const a = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [k, v] of [
    [0, 1],
    [0.3, 0.6],
    [0.65, 0.17],
    [1, 0],
  ])
    a.addColorStop(k, 'rgba(255,255,255,' + v + ')')
  c.fillStyle = a
  c.fillRect(0, 0, 64, 64)
})
function pool(scene, n, size, color) {
  const geo = new T.BufferGeometry(),
    attr = new T.BufferAttribute(new Float32Array(3 * n), 3)
  geo.setAttribute('position', attr)
  const mat = new T.PointsMaterial({
    size,
    color,
    map: haze,
    transparent: true,
    depthWrite: false,
    opacity: 0.4,
    blending: T.AdditiveBlending,
    toneMapped: false,
  })
  const points = add(scene, new T.Points(geo, mat))
  points.frustumCulled = false
  return {
    attr,
    points,
    mat,
    show(k) {
      geo.setDrawRange(0, k)
      points.visible = k > 0
      attr.needsUpdate = true
    },
  }
}
export function effects(scene, g) {
  const { s, p } = g
  const ghost = vehicle(scene, 0, { color: 1 })
  const glass = new T.MeshBasicMaterial({
    color: 0x87faff,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
    toneMapped: false,
  })
  ghost.root.traverse((m) => {
    if (m.isMesh) m.material = glass
  })
  const mat = new T.MeshBasicMaterial({
    map: haze,
    transparent: true,
    opacity: 0.86,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
  const glow = add(scene, new T.Mesh(new T.PlaneGeometry(5.5, 7), mat))
  const skid = new T.BufferGeometry(),
    streak = new T.BufferAttribute(new Float32Array(36 * 192), 3)
  skid.setAttribute('position', streak)
  const rubber = add(
    scene,
    new T.Mesh(
      skid,
      new T.MeshBasicMaterial({
        color: 0x110e1e,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    )
  )
  rubber.frustumCulled = false
  skid.setDrawRange(0, 0)
  const sparks = pool(scene, 14, 1.34, 0xff2c45)
  const white = pool(scene, 64, 1.78, 0xdbf2ff),
    red = pool(scene, 64, 1.59, 0xff2323),
    stop = pool(scene, 64, 2.22, 0xff2721)
  function trafficLamps(night, wet) {
    let a = 0,
      b = 0,
      k = 0
    for (const t of [...g.traffic, ...(g.onlinePeers?.values() || [])]) {
      if (t.hidden || dist(t, p) > [95, 147, 232][s.quality]) continue
      const length = [2.25, 2.26, 2.29, 2.17, 2.15, 2.27][t.style]
      const towards = (p.x - t.x) * Math.sin(t.yaw) - (p.z - t.z) * Math.cos(t.yaw)
      if (dist(p, t) < 2) continue
      const vertical = t.slope || 0
      for (const side of [-0.73, 0.73]) {
        const h = move(t, side, length),
          l = move(t, side, -length)
        if (a < 64 && towards > 0 && t.lights !== false)
          white.attr.setXYZ(
            a++,
            h.x,
            t.h + [0.58, 0.67, 0.86, 0.58, 0.68, 0.54][t.style] + vertical * length,
            h.z
          )
        if (towards > 0) continue
        const y = t.h + [0.82, 0.86, 1.02, 0.79, 0.89, 0.8][t.style] - vertical * length
        if (t.brake && k < 64) stop.attr.setXYZ(k++, l.x, y, l.z)
        else if (b < 64) red.attr.setXYZ(b++, l.x, y, l.z)
      }
    }
    white.mat.opacity = 0.1 + 0.59 * night + 0.21 * wet
    red.mat.opacity = 0.13 + 0.48 * night + 0.18 * wet
    stop.mat.opacity = 0.85
    white.show(a)
    red.show(b)
    stop.show(k)
  }
  const lamps = pool(scene, 120, 4.8, 0xffcb96),
    posts = []
  for (const e of edges)
    for (let i = 7; i < e.samples.length; i += 7) {
      const a = e.samples[i]
      if (a.s > e.len - 15 || sheltered({ edge: e, s: a.s }) || (e.id === 'PQ' && Math.abs(a.s - 120) < 59))
        continue
      posts.push(move(a, (i % 14 ? -1 : 1) * (e.width - 2.6)))
    }
  let cursor = 0,
    filled = 0,
    prev = null
  const atmosphere = weatherFX(scene, posts)
  const geo = new Geo()
  for (let side of [-1, 1]) {
    const a = [0, 0, -0.82],
      b = [side * 0.92, 0, 0.34],
      c = [side * 0.92, 0, 0.72],
      d = [0, 0, -0.41]
    geo.face(a, b, c, d, 0x73eaff, neon)
    geo.face(d, c, b, a, 0x73eaff, neon)
  }
  const first = geo.build(scene, false),
    arrows = [first]
  for (let j = 1; j < 10; j++) arrows.push(add(scene, first.clone()))
  function guide() {
    for (let o of arrows) o.visible = false
    if (g.tour || !g.gps.length || g.race || !g.mark || !s.guide) return
    let gap = 7 + ((g.clock * 5) % 12),
      n = 0
    for (let j = 2; j < g.gps.length && n < 10; j++) {
      const a = g.gps[j - 1],
        b = g.gps[j],
        len = dist(a, b)
      if (len < 0.01) continue
      const yaw = dir(a, b)
      while (gap < len && n < 10) {
        let q = arrows[n++],
          t = gap / len
        q.position.set(mix(a.x, b.x, t), mix(a.h, b.h, t) + 0.21, mix(a.z, b.z, t))
        q.rotation.set(Math.atan2(b.h - a.h, len), -yaw, 0, 'YXZ')
        q.visible = dist(p, q.position) > 4
        gap += 12
      }
      gap -= len
    }
  }
  function tracks() {
    const sliding = Math.abs(p.slip) > 0.13 && p.v > 5
    if (!sliding) {
      prev = null
      return
    }
    const d = prev ? dist(p, prev) : 0
    if (d > 0 && d < 0.38) return
    if (d >= 0.38 && d < 5) {
      let k = cursor * 12
      for (let a of [-0.92, 0.92]) {
        const l = move(prev, a - 0.105, -1.46),
          r = move(prev, a + 0.105, -1.46)
        const L = move(p, a - 0.105, -1.46),
          R = move(p, a + 0.105, -1.46)
        for (const m of [l, r, R, l, R, L]) streak.setXYZ(k++, m.x, m.h + 0.132, m.z)
      }
      filled = Math.min(192, filled + 1)
      skid.setDrawRange(0, filled * 12)
      streak.needsUpdate = true
      cursor = (cursor + 1) % 192
    }
    prev = { ...p }
  }
  return (night, wet) => {
    guide()
    const q = g.race?.ghost
    ghost.root.visible = !!q && dist(q, p) > 3 && dist(q, p) < 260
    if (ghost.root.visible) ghost.update(q, 0, g.clock)
    const color = g.current().neon
    glow.visible = !!color
    if (color) {
      mat.color.setHex([0, 0x12ceff, 0xbd39ff, 0xff244e][color])
      mat.opacity = 0.67 + night * 0.28
      glow.position.set(p.x, p.h + 0.156, p.z)
      glow.rotation.set(-Math.PI / 2 + p.tilt, -p.yaw, 0, 'YXZ')
    }
    tracks()
    atmosphere(g, night, wet)
    trafficLamps(sheltered(g.road) ? 1 : night, wet)
    let k = 0
    if (!s.cam || s.cam === 3) {
      for (const i of [-0.61, 0.61]) {
        const o = move(p, i, -2.36)
        sparks.attr.setXYZ(k++, o.x, p.h + 0.73 - 2.3 * p.tilt, o.z)
        if (wet > 0.4 || night > 0.25)
          for (let n = 0; n < 4; n++) {
            const t = move(o, 0, -0.5 * n)
            sparks.attr.setXYZ(k++, t.x, p.h + 0.085, t.z)
          }
      }
    }
    sparks.mat.opacity = (p.brake ? 0.56 : 0.215) * (0.18 + 0.82 * Math.max(wet, night))
    sparks.show(k)
    let j = 0
    if (night > 0.04)
      for (const o of posts) {
        if (Math.abs(o.x - p.x) > 205 || Math.abs(o.z - p.z) > 205) continue
        lamps.attr.setXYZ(j++, o.x, o.h + 8.9, o.z)
        if (j === 120) break
      }
    lamps.mat.opacity = night * 0.55
    lamps.show(j)
  }
}
