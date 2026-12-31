// Software perspective for browsers without WebGL 2. Uses the same physics, locations and saves.
import { arena, signals, green, dist, move, edges, places, rng, nearest } from './network.js'
import { palette } from './drive.js'
import { pins } from './map.js'
const hue = (n) => '#' + palette[n].toString(16).padStart(6, '0')
export function liteView(canvas, g) {
  const c = canvas.getContext('2d'),
    { p, s } = g
  const rnd = rng(258),
    scene = []
  for (const e of edges) {
    for (let i = 0; i < e.samples.length - 1; i++) {
      const q = e.samples[i],
        b = e.samples[i + 1]
      const point = (a, v) => move(a, v)
      const strip = (l, r) => [point(q, l), point(q, r), point(b, r), point(b, l)]
      const lot = places.find((v) => v.edge === e && Math.abs(v.s - q.s) < 21)
      const w = e.width,
        L = -w - (lot?.side < 0 ? 11 : 0),
        R = w + (lot?.side > 0 ? 11 : 0)
      scene.push({
        q,
        base: strip(L, R),
        paint:
          i % 2
            ? [strip(-0.14, 0.14), strip(L, L + 0.19), strip(R - 0.19, R)]
            : [
                strip(-0.14, 0.14),
                strip(-w * 0.5 - 0.1, -w * 0.5 + 0.1),
                strip(w * 0.5 - 0.1, w * 0.5 + 0.1),
              ],
      })
      if (i % 5 === 0)
        for (let j of [-1, 1]) {
          const loc = move(q, (e.zone === 0 ? 32 : 24) * j)
          if (nearest(loc, true).d < 18 || loc.x > 372 || places.some((t) => dist(t, loc) < 24)) continue
          scene.push({
            q: loc,
            tree: e.zone !== 0 && e.zone !== 4,
            tall: e.zone === 0 ? 17 + rnd() * 61 : 6 + rnd() * 4,
            mix: rnd(),
          })
        }
    }
  }
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function resize() {
    const k = Math.min(devicePixelRatio, [0.75, 1, 1.5][s.quality])
    canvas.width = innerWidth * k
    canvas.height = innerHeight * k
  }
  function car(x, y, a, t, brake, wing = false, blink = 0, light = 0) {
    const tone = hue(t)
    c.save()
    c.translate(x, y)
    c.scale(a, a)
    if (light) rect(-1.12, -0.075, 2.24, 0.11, ['', '#12ceff', '#bd39ff', '#ff244e'][light])
    rect(-1.05, -0.18, 2.1, 0.2, '#080c1d91')
    for (let i of [-1, 1]) rect(i * 0.84 - 0.14, -0.46, 0.28, 0.45, '#121426')
    rect(-0.97, -0.84, 1.94, 0.63, tone)
    c.beginPath()
    c.moveTo(-0.91, -0.79)
    c.lineTo(-0.68, -1.3)
    c.lineTo(0.68, -1.3)
    c.lineTo(0.91, -0.79)
    c.closePath()
    c.fillStyle = '#1b2946'
    c.fill()
    c.strokeStyle = tone
    c.lineWidth = 0.07
    c.stroke()
    if (wing) rect(-1, -0.94, 2, 0.08, '#101226')
    rect(-0.9, -0.73, 1.8, 0.18, '#1b1d30')
    for (let i of [-1, 1])
      rect(
        i * 0.58 - 0.29,
        -0.7,
        0.58,
        brake ? 0.137 : 0.078,
        i === blink && g.clock % 1 < 0.54 ? 'orange' : brake ? '#ff5069' : '#f6163e',
      )
    rect(-0.81, -0.36, 1.62, 0.11, '#19192e')
    rect(-0.21, -0.52, 0.42, 0.13, '#dfe1fa')
    c.restore()
  }
  function render() {
    const w = canvas.width,
      h = canvas.height,
      yaw = p.yaw + g.camYaw,
      eye = move({ ...p, yaw }, 0, s.cam && s.cam !== 3 ? 1 : -7)
    const sky = s.hour < 6 || s.hour >= 18,
      zoom = (g.zoom || 1) * Math.min(h * 0.97, w * 0.9) * (s.cam === 1 ? 1.17 : 1),
      alt = s.cam && s.cam !== 3 ? 1.5 : 3.25
    const horizon = h * (s.cam && s.cam !== 3 ? 0.43 : 0.34) - g.camPitch * h * 0.6 + p.tilt * zoom
    const co = Math.cos(yaw),
      si = Math.sin(yaw)
    const gradient = c.createLinearGradient(0, 0, 0, Math.max(1, horizon * 1.12))
    gradient.addColorStop(0, sky ? '#0e1330' : g.weather === 3 ? '#334469' : '#4a66bd')
    gradient.addColorStop(1, sky ? '#54467c' : g.weather === 3 ? '#a8afd0' : '#ffbf9e')
    rect(0, 0, w, h, gradient)
    for (let i = 0; i < 42; i++) {
      let x = w * (i / 20 - ((((yaw / 6.283) % 1) + 1) % 1))
      c.beginPath()
      c.moveTo(x - w * 0.2, horizon)
      c.lineTo(x, horizon - h * (0.085 + 0.05 * Math.sin(i * 12.24)))
      c.lineTo(x + w * 0.2, horizon)
      c.fillStyle = sky ? '#2f3051' : '#8c86a6'
      c.fill()
    }
    rect(
      0,
      horizon,
      w,
      h,
      sky ? '#23283b' : g.zone === 5 || g.zone === 3 || g.zone === 1 ? '#40869d' : '#495b53',
    )
    const proj = (q) => {
      const dx = q.x - eye.x,
        dz = q.z - eye.z
      const depth = dx * si - dz * co,
        scale = zoom / Math.max(0.75, depth)
      return {
        x: w / 2 + scale * (dx * co + dz * si),
        y: horizon + (p.h + alt - q.h) * scale,
        a: scale,
        d: depth,
      }
    }
    const poly = (points, color) => {
      const list = points.map(proj)
      if (list.every((v) => v.d < 0.75)) return
      c.beginPath()
      for (let v of list) c.lineTo(v.x, v.y)
      c.fillStyle = color
      c.fill()
    }
    const visible = []
    function put(o, q = o.q) {
      if (Math.abs(q.x - p.x) > 290 || Math.abs(q.z - p.z) > 290) return
      const u = proj(q)
      if (u.d > -7 && u.d < 285 && Math.abs(u.x - w * 0.5) < w * 0.55 + u.a * 27) visible.push({ o, ...u })
    }
    for (let o of scene) put(o)
    for (let v of places) put({ lot: v }, v)
    for (let q of signals) put({ light: q }, q)
    for (let q of g.traffic) if (!q.hidden) put({ bot: q }, q)
    if (g.race?.ghost && dist(p, g.race.ghost) > 3) put({ bot: { color: 4, ghost: true } }, g.race.ghost)
    if (g.race?.rival) put({ bot: { color: 3 } }, g.race.rival)
    if (g.mark) put({ mark: g.mark }, g.mark)
    visible.sort((a, b) => b.d - a.d)
    for (let { o, x, y, a, d } of visible) {
      if (o.base) {
        poly(o.base, sky ? '#303147' : '#555968')
        o.paint.forEach((parts, i) => poly(parts, i === 0 ? '#ffd779' : '#f1eaff'))
      }
    }
    if (dist(p, arena) < 210) {
      const arc = (j, r) => ({
        ...arena,
        x: arena.x + Math.sin(j * 0.09817477) * r,
        z: arena.z + Math.cos(j * 0.09817477) * r,
      })
      for (let j = 0; j < 64; j++) {
        const ring = (a, b, color) => poly([arc(j, a), arc(j, b), arc(j + 1, b), arc(j + 1, a)], color)
        ring(0, 58, sky ? '#29283c' : '#494b60')
      }
      for (let j = 0; j < 64; j++) {
        const col = j % 4 < 2 ? '#60eafa' : '#f050b8'
        for (const r of [23, 55]) poly([arc(j, r), arc(j, r + 1), arc(j + 1, r + 1), arc(j + 1, r)], col)
      }
    }
    for (let { o, x, y, a, d } of visible) {
      if (d < 1) continue
      if (o.bot) {
        if (o.bot.ghost) c.globalAlpha = 0.5
        car(x, y, a, o.bot.color, o.bot.v < 2)
        c.globalAlpha = 1
        continue
      }
      if (o.mark) {
        let D = g.race ? 8 : 2
        rect(x - D * a, y - 5 * a, 2 * D * a, a * 0.24, '#69efff')
        for (let j of [-1, 1]) rect(x + D * a * j, y - 5 * a, 0.16 * a, 5 * a, '#69efff')
        continue
      }
      if (o.lot) {
        rect(x - 2 * a, y - a * 0.12, a * 4, a * 0.2, pins[o.lot.kind])
        rect(x - 2 * a, y - a * 3, a * 4, a * 0.7, pins[o.lot.kind])
        continue
      }
      if (o.light) {
        rect(x - a * 0.6, y - 7 * a, 1.2 * a, 2 * a, '#12141f')
        rect(
          x - a * 0.32,
          y - 6.4 * a,
          0.64 * a,
          0.64 * a,
          green(o.light, g.clock, Math.abs(co) > 0.7) ? '#2dfda6' : '#ff344a',
        )
        continue
      }
      if (o.tree) {
        rect(x, y - a * 6, 0.45 * a, a * 6, '#664646')
        rect(x - 2 * a, y - 8 * a, 4.5 * a, 3.2 * a, '#245046')
      } else if (o.tall) {
        rect(
          x - 9 * a,
          y - o.tall * a,
          18 * a,
          o.tall * a,
          sky ? '#292b41' : o.mix > 0.52 ? '#5d627b' : '#9895a4',
        )
        for (let j = 1; j < o.tall / 4; j++)
          rect(x - 8 * a, y - j * 4 * a, 16 * a, 2.4 * a, sky && j % 3 === 1 ? '#bc8e6a' : '#303c59')
      }
    }
    if (p.lights) {
      c.fillStyle = '#fff4bb44'
      c.beginPath()
      c.moveTo(w * 0.47, h * 0.8)
      c.lineTo(w * 0.32, horizon + h * 0.08)
      c.lineTo(w * 0.68, horizon + h * 0.08)
      c.lineTo(w * 0.53, h * 0.8)
      c.fill()
    }
    if (!s.cam || s.cam === 3)
      car(
        w * 0.5,
        horizon + (zoom * alt) / 7,
        zoom / 7,
        g.current().color,
        p.brake,
        g.current().wing,
        p.blink,
        g.current().neon,
      )
    if (s.cam === 2) {
      rect(0, h * 0.76, w, h * 0.24, '#131624')
      rect(0, h * 0.78, w, h * 0.01, '#7478ef')
      c.beginPath()
      c.arc(w * 0.5, h * 0.942, h * 0.179, 0, Math.PI * 2)
      c.strokeStyle = '#070711'
      c.lineWidth = h * 0.04
      c.stroke()
      c.fillStyle = '#62eaff'
      c.font = `bold ${h * 0.04}px Arial`
      c.textAlign = 'center'
      c.fillText(Math.round(Math.abs(p.v) * 3.6) + '  ' + (p.gear < 0 ? 'R' : p.gear), w * 0.5, h * 0.86)
    }
    if (g.weather === 3)
      for (let k = 0; k < 180; k++) rect((k * 743.42) % w, (k * 89.7 + g.clock * 650) % h, 1, 16, '#eff5ff69')
  }
  resize()
  return { render, resize }
}
