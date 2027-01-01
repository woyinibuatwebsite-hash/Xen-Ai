// Software perspective for browsers without WebGL 2. Uses the same physics, locations and saves.
import { arena, signals, green, dist, move, edges, places, rng, nearest } from './network.js'
import { palette } from './drive.js'
import { pins } from './map.js'
import { market } from './district.js'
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
        walk:
          (e.zone === 0 || e.zone === 4) && !lot && i > 1 && i < e.samples.length - 3
            ? [strip(L - 12, L), strip(R, R + 12), strip(L - 0.27, L), strip(R, R + 0.27)]
            : null,
        paint:
          i % 2
            ? [strip(-0.14, 0.14), strip(L, L + 0.19), strip(R - 0.19, R)]
            : [
                strip(-0.14, 0.14),
                strip(-w * 0.5 - 0.1, -w * 0.5 + 0.1),
                strip(w * 0.5 - 0.1, w * 0.5 + 0.1),
              ],
      })
      if ((e.zone === 0 || e.zone === 4) && i % 3 === 0 && !lot && i > 1 && i < e.samples.length - 3) {
        for (const side of [-1, 1]) {
          const loc = move(q, (w + 1.3) * side)
          if (nearest(loc, true).d < w - 0.5) continue
          scene.push({ q: loc, post: true })
          if (i % 2) scene.push({ q: move(q, (w + 4.7) * side, 6), tree: true })
        }
      }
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
  // Limit draw calls on browsers without WebGL. These are cached once per
  // glass and lighting preset, never once per floor per frame.
  const facades = new Map()
  function building(kind, dark) {
    const id = kind + (dark ? 5 : 0)
    if (facades.has(id)) return facades.get(id)
    const strip = document.createElement('canvas')
    strip.width = 240
    strip.height = 960
    const r = strip.getContext('2d'),
      dice = rng(17 + kind)
    const base = r.createLinearGradient(0, 0, 0, 960)
    base.addColorStop(0, dark ? '#223248' : ['#bac9d9', '#bcc8d4', '#899ba9', '#a0afbf'][kind])
    base.addColorStop(0.68, dark ? '#132136' : '#536576')
    base.addColorStop(1, dark ? '#090e1d' : '#273947')
    r.fillStyle = base
    r.fillRect(0, 0, 240, 960)
    const tint = ['#6e909c', '#b8a89c', '#234862', '#90bccc'][kind]
    const cols = kind % 2 ? 10 : 8,
      col = 240 / cols
    for (let j = 0; j < 20; j++) {
      r.fillStyle = dark ? '#111628' : kind === 1 ? '#c2b9b1' : '#324253'
      r.fillRect(0, j * 48, 240, kind === 1 ? 10 : 3)
      for (let i = 0; i < cols; i++) {
        let shade = dice(),
          glow = shade > (dark ? 0.67 : 0.93)
        const x = col * i,
          y = j * 48
        r.fillStyle = glow ? (dice() > 0.67 ? '#fff2d4' : '#ffd098') : tint
        r.globalAlpha = glow ? 0.81 : shade * 0.35
        r.fillRect(x + 1, y + 6, col - 2, 37)
        r.globalAlpha = 0.55
        r.fillStyle = '#0c1a29'
        r.fillRect(x, y, 2, 48)
        r.fillRect(x + col * 0.5, y + 4, 1.45, 39)
        r.fillRect(x, y + 41, col, 7)
        r.fillRect(x, y + 15, col, 1.4)
        if (glow) r.fillRect(x + 5, y + 34, col - 10, 8)
        r.globalAlpha = 1
      }
    }
    let sheen = r.createLinearGradient(0, 0, 240, 0)
    sheen.addColorStop(0, '#151c2c73')
    sheen.addColorStop(0.06, '#ffffff26')
    sheen.addColorStop(0.55, '#909aba04')
    sheen.addColorStop(0.9, '#ffffff18')
    sheen.addColorStop(1, '#282f3d80')
    r.fillStyle = sheen
    r.fillRect(0, 0, 240, 960)
    facades.set(id, strip)
    return strip
  }
  const grove = document.createElement('canvas')
  grove.width = 164
  grove.height = 230
  const b = grove.getContext('2d'),
    greenery = rng(118)
  b.fillStyle = '#4d3930'
  b.fillRect(79, 77, 8, 158)
  for (let j = 0; j < 300; j++) {
    let angle = greenery() * Math.PI * 2,
      radius = Math.sqrt(greenery())
    const x = 82 + Math.cos(angle) * radius * 67,
      y = 85 + Math.sin(angle) * radius * 69
    b.fillStyle = y + 0.43 * x + greenery() * 42 < 115 ? '#739758' : greenery() > 0.45 ? '#284c3c' : '#416344'
    b.beginPath()
    b.arc(x, y, 3 + greenery() * 11, 0, Math.PI * 2)
    b.fill()
  }
  const cars = new Image()
  cars.src = 'assets/fleet.webp'

  function resize() {
    const k = Math.min(devicePixelRatio, [0.75, 1, 1.5][s.quality])
    canvas.width = innerWidth * k
    canvas.height = innerHeight * k
  }
  function car(
    x,
    y,
    a,
    t,
    brake,
    wing = false,
    blink = 0,
    light = 0,
    style = 0,
    front = false,
    lamps = false,
    lean = 0
  ) {
    const tone = hue(t)
    c.save()
    c.translate(x, y)
    c.scale(a, a)
    c.rotate(Math.max(-0.14, Math.min(0.14, lean || 0)))
    const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1.44)
    shadow.addColorStop(0, '#060816f5')
    shadow.addColorStop(0.61, '#050819bc')
    shadow.addColorStop(1, '#04091600')
    c.save()
    c.scale(1, 0.23)
    rect(-1.45, -1.45, 2.9, 2.9, shadow)
    c.restore()
    if (light) rect(-1.12, -0.075, 2.24, 0.11, ['', '#12ceff', '#bd39ff', '#ff244e'][light])
    if (cars.naturalWidth) {
      // The 8 columns are paint colours. Each chassis has a front and rear.
      c.drawImage(cars, 224 * t, 192 * (style * 2 + (front ? 1 : 0)), 224, 192, -1.66, -2.51, 3.32, 2.846)
    } else {
      const fill = c.createLinearGradient(0, -1.52, 0, -0.04)
      fill.addColorStop(0, tone)
      fill.addColorStop(0.38, '#142638')
      fill.addColorStop(0.5, tone)
      fill.addColorStop(0.95, '#101721')
      c.fillStyle = fill
      c.beginPath()
      c.moveTo(-0.92, 0)
      c.quadraticCurveTo(-1.2, -0.68, -0.82, -1.02)
      c.bezierCurveTo(-0.68, -1.68, 0.68, -1.68, 0.82, -1.02)
      c.quadraticCurveTo(1.2, -0.68, 0.92, 0)
      c.fill()
    }
    if (wing && !front) {
      for (let i of [-1, 1]) rect(0.52 * i - 0.038, -1.2, 0.076, 0.22, '#181e26')
      rect(-1.02, -1.22, 2.04, 0.083, '#171b24')
      rect(-1.02, -1.22, 2.04, 0.018, '#647380')
    }
    const sy = front ? -0.68 : [-0.77, -0.74, -0.86, -0.68, -0.83, -0.75][style]
    for (let i of [-1, 1]) {
      const signal = i === blink && g.clock % 1 < 0.54
      if (!signal && !(front ? lamps : brake)) continue
      c.save()
      c.translate(i * 0.725, sy)
      c.scale(1, 0.58)
      const glow = c.createRadialGradient(0, 0, 0, 0, 0, 0.6)
      glow.addColorStop(0, signal ? '#ffdc71' : front ? '#ecf6ff' : '#ff4d32')
      glow.addColorStop(0.32, signal ? '#ff960882' : front ? '#c4ecff9a' : '#ff110076')
      glow.addColorStop(1, '#ffffff00')
      c.globalCompositeOperation = 'lighter'
      rect(-0.6, -0.6, 1.2, 1.2, glow)
      c.restore()
    }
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
      sky ? '#23283b' : g.zone === 5 || g.zone === 3 || g.zone === 1 ? '#40869d' : '#495b53'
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
    for (const peer of g.onlinePeers?.values() || []) if (dist(p, peer) > 2) put({ bot: peer }, peer)
    if (g.race?.ghost && dist(p, g.race.ghost) > 3) put({ bot: { color: 4, ghost: true } }, g.race.ghost)
    if (g.race?.rival) put({ bot: { color: 3 } }, g.race.rival)
    if (g.mark) put({ mark: g.mark }, g.mark)
    visible.sort((a, b) => b.d - a.d)
    const tar = c.createLinearGradient(0, horizon, 0, h)
    tar.addColorStop(0, sky ? '#192035' : '#879299')
    tar.addColorStop(0.6, sky ? '#262636' : '#4c5159')
    tar.addColorStop(1, sky ? '#161927' : '#32363e')
    for (let { o, x, y, a, d } of visible) {
      if (o.base) {
        if (o.walk)
          o.walk.forEach((piece, j) =>
            poly(piece, j < 2 ? (sky ? '#303448' : '#96958f') : sky ? '#777688' : '#d8d6cc')
          )
        poly(o.base, tar)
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
        const front = Math.cos((o.bot.yaw ?? yaw) - yaw) < 0
        car(
          x,
          y,
          a,
          o.bot.color,
          o.bot.brake ?? o.bot.v < 2,
          o.bot.wing,
          o.bot.blink,
          0,
          o.bot.style,
          front,
          o.bot.lights ?? (sky || g.weather === 3),
          o.bot.roll
        )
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
      if (o.post) {
        const dir = x < w / 2 ? 1 : -1
        c.save()
        c.translate(x, y)
        c.scale(dir * a, a)
        rect(-0.15, -0.73, 0.3, 0.73, '#161e25')
        rect(-0.072, -7.57, 0.144, 7.13, '#2c3841')
        rect(-0.06, -7.6, 2.31, 0.106, '#394750')
        rect(1.58, -7.67, 1.42, 0.22, '#273444')
        if (sky || g.weather === 3) {
          rect(1.61, -7.48, 1.36, 0.085, '#fff6dc')
          const light = c.createRadialGradient(2.3, -7.44, 0, 2.3, -7.44, 1.85)
          light.addColorStop(0, '#ffefd8c0')
          light.addColorStop(0.32, '#ffdf8a4d')
          light.addColorStop(1, '#ffefa900')
          rect(0.45, -9.29, 3.7, 3.7, light)
          c.scale(1, 0.29)
          const pool = c.createRadialGradient(3.5, 0, 0, 3.5, 0, 4.3)
          pool.addColorStop(0, '#ffe4ad3d')
          pool.addColorStop(1, '#ffe4ad00')
          rect(-0.8, -4.3, 8.6, 8.6, pool)
        }
        c.restore()
        continue
      }
      if (o.light) {
        const away = x < w / 2 ? -1 : 1
        rect(x + away * 11 * a, y - 7.6 * a, 0.16 * a, 7.6 * a, '#374650')
        rect(x + Math.min(0, away * 11 * a), y - 7.6 * a, 11.18 * a, 0.19 * a, '#374650')
        rect(x - 0.06 * a, y - 7.6 * a, 0.12 * a, 0.8 * a, '#374650')
        rect(x - a * 0.6, y - 7 * a, 1.2 * a, 2 * a, '#12141f')
        rect(
          x - a * 0.32,
          y - 6.4 * a,
          0.64 * a,
          0.64 * a,
          green(o.light, g.clock, Math.abs(co) > 0.7) ? '#2dfda6' : '#ff344a'
        )
        continue
      }
      if (o.tree) {
        c.drawImage(grove, x - 2.9 * a, y - 8.1 * a, 5.8 * a, 8.1 * a)
      } else if (o.tall) {
        const kind = Math.floor(o.mix * 4)
        const tex = building(kind, sky)
        const floors = Math.max(1, Math.min(20, Math.round((o.tall - 4) / 3.7)))
        const height = (o.tall - 4) * a,
          top = y - o.tall * a,
          left = x - 9 * a
        const side = 2 * a + (a * 4 * Math.abs(x - w * 0.5)) / w
        rect(left + 1.4 * a, top - a, 12 * a, a, sky ? '#152333' : '#75848d')
        c.drawImage(tex, 0, 0, 240, 48 * floors, left, top, 18 * a, height + 0.5)
        const sideX = x < w / 2 ? x + 9 * a : left - side
        c.drawImage(tex, 0, 0, 100, 48 * floors, sideX, top + a, side, (o.tall - 1) * a)
        rect(sideX, top + a, side, (o.tall - 1) * a, '#050c2480')
        const shop = market.map.image
        if (shop?.naturalWidth) {
          const sx = shop.width / 2,
            sy = shop.height / 4
          for (let u = 0; u < 2; u++) {
            const pick = (kind + u) % 4
            c.drawImage(
              shop,
              (pick % 2) * sx,
              (2 + (pick >> 1)) * sy,
              sx,
              sy,
              left + 9 * a * u,
              y - 4 * a,
              9 * a,
              4 * a
            )
          }
        } else rect(left, y - 4 * a, 18 * a, 4 * a, '#263c50')
        rect(left - 0.14 * a, y - 4.18 * a, 18.28 * a, 0.26 * a, '#212a37')
        rect(left - 0.16 * a, y - 4.03 * a, 18.3 * a, 0.1 * a, sky ? '#ffdf97' : '#fff4d7')
        rect(left - 0.52 * a, y, 19 * a, a * 0.34, sky ? '#555467' : '#a5a4a2')
      }
    }
    if (g.weather === 3) {
      c.save()
      c.beginPath()
      c.rect(0, horizon, w, h)
      c.clip()
      for (let { o, x, y, a, d } of visible) {
        if (d < 1 || (!o.light && !o.bot && !o.tall)) continue
        const tint = o.bot
          ? Math.cos((o.bot.yaw ?? yaw) - yaw) < 0
            ? '#cedfff'
            : '#ff3527'
          : o.light
            ? '#ffbd39'
            : '#fec28c'
        const length = a * (o.tall ? 14 : 4)
        const glow = c.createLinearGradient(0, y, 0, y + length)
        glow.addColorStop(0, tint + '52')
        glow.addColorStop(1, tint + '00')
        rect(x - a * 0.84, y, 1.68 * a, length, glow)
      }
      c.restore()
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
        g.carId,
        false,
        p.lights,
        p.roll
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
