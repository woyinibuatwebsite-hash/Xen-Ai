// Canvas renderer for devices where the browser cannot supply a WebGL 2 context.
// It reads the active simulation, including the same barriers, missions and vehicles.
import { X, Z, route, spots, clamp } from './map.js'
import { jackets, tokens } from './activities.js'
import { wheelSpeed } from './landmarks.js'
const tau = Math.PI * 2
export function overhead(canvas, world, sim, state) {
  const g = canvas.getContext('2d', { alpha: false })
  if (!g) throw new Error('Canvas 2D tidak tersedia')
  canvas.hidden = false
  const fixtures = [...new Set([...world.walls.grid.values()].flat())]
  let t = 0,
    scale = 1,
    yaw = 0,
    extent = 0
  function rect(x, z, w, d, color, r = 0) {
    g.fillStyle = color
    if (r && g.roundRect) {
      g.beginPath()
      g.roundRect(x - w / 2, z - d / 2, w, d, r)
      g.fill()
    } else g.fillRect(x - w / 2, z - d / 2, w, d)
  }
  function disc(x, z, r, color) {
    g.fillStyle = color
    g.beginPath()
    g.arc(x, z, r, 0, tau)
    g.fill()
  }
  function line(points, color, width) {
    g.beginPath()
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.strokeStyle = color
    g.lineWidth = width
    g.stroke()
  }
  function local(x, z, angle = 0) {
    g.save()
    g.translate(x, z)
    g.rotate(angle)
  }
  function near(x, z, pad = 0) {
    return Math.abs(x - sim.player.x) < extent + pad && Math.abs(z - sim.player.z) < extent + pad
  }
  function road(x, z, angle) {
    local(x, z, angle)
    rect(0, 0, 12, 80, '#434955')
    for (const s of [-1, 1]) {
      rect(s * 5.63, 0, 0.13, 79, '#f3efe5')
      rect(s * 5.93, 0, 0.18, 79, '#61626a')
      for (let i = -5; i <= 5; i++) rect(i, s * 31, 0.47, 1.85, '#dfddd6')
    }
    for (let k = -5; k <= 5; k++) rect(0, k * 5.5, 0.135, 2.55, '#ffce73')
    g.restore()
  }
  function palm(x, z) {
    local(x, z)
    disc(0.33, 0.39, 1.18, '#162a2466')
    disc(0, 0, 0.31, '#583f29')
    g.rotate(x)
    for (let i = 0; i < 11; i++) {
      g.rotate(2.399)
      const len = 1.9 - (i % 3) * 0.27
      g.fillStyle = ['#256348', '#42815a', '#729d55'][i % 3]
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(-0.76, -0.84, -0.25, -len)
      g.quadraticCurveTo(0.41, -0.9, 0, 0)
      g.fill()
      line(
        [
          [0, 0],
          [-0.22, -len * 0.85],
        ],
        '#a5c47e88',
        0.055,
      )
    }
    g.restore()
  }
  function terrain() {
    const land = g.createLinearGradient(164, 0, 212, 0)
    land.addColorStop(0, '#c8bcae')
    land.addColorStop(0.24, '#e0d4be')
    land.addColorStop(0.34, '#efce97')
    land.addColorStop(0.8, '#f3dbaf')
    land.addColorStop(1, '#e2c291')
    rect(-22, 0, 464, 508, land)
    for (const x of X) {
      if (Math.abs(x - sim.player.x) > extent + 11) continue
      for (const s of [-1, 1]) rect(x + s * 6.15, 0, 0.33, 488, '#efebdf')
    }
    for (const z of Z)
      if (Math.abs(z - sim.player.z) < extent + 11)
        for (const s of [-1, 1]) rect(-40, z + s * 6.15, 401, 0.32, '#efebdf')
    for (let z = -252; z <= 252; z += 2) {
      if (near(166, z, 3)) rect(166, z, 0.28, 2, z % 4 ? '#27323a' : '#fff')
      if (near(170, z, 5)) rect(170, z, 7.6, 0.045, '#957f6657')
    }
    for (let z = -248; z <= 248; z += 8)
      if (near(187, z, 15)) {
        disc(191 + Math.sin(z) * 3, z, 1.24, '#a37b5536')
        rect(189 + Math.sin(z) * 3, z, 1.43, 0.58, '#fff7e8', 0.15)
        disc(190.6 + Math.sin(z) * 3, z - 0.31, 1.17, z % 16 ? '#ef6a43' : '#198d86')
        disc(190.6 + Math.sin(z) * 3, z - 0.31, 0.16, '#fff9e8')
      }

    for (let z = Math.floor((sim.player.z - extent) / 2) * 2; z < sim.player.z + extent; z += 2) {
      const x = 210 + Math.sin(t * 1.2 + z * 0.23) * 0.9
      rect(x + 8, z, 16, 2.07, '#48c6bf')
      rect(x, z, 0.48, 2.07, '#b9f6de')
      rect(x + 6 + Math.cos(z * 0.51 + t), z, 0.23, 2.07, '#89dbcd')
    }
    for (const x of X)
      for (const z of Z) {
        if (z < 240 && near(x, z + 40, 42)) road(x, z + 40, 0)
        if (x < 160 && near(x + 40, z, 42)) road(x + 40, z, Math.PI / 2)
        if (near(x, z, 7)) rect(x, z, 12, 12, '#434955')
      }
    for (const { x, z, garden } of world.blocks)
      if (garden && near(x, z, 31)) {
        rect(x, z, 58, 58, '#8bab65', 2)
        rect(x, z, 58, 3, '#eed9bc')
        rect(x, z, 3, 58, '#eed9bc')
      }
    for (let j = 0; j < 36; j++) rect(174 + j, -80, 0.95, 6, '#ae8052')
    for (const o of fixtures) {
      const { x, z, w, d, r, h } = o
      if (!near(x, z, Math.max(w, d) + 6)) continue
      if (r) {
        if (r > 0.18 && r < 1) palm(x, z)
        else if (r > 1) {
          disc(x, z, r, '#dfd5c7')
          disc(x, z, r - 0.44, '#55bcc1')
          disc(x, z, 2.35, '#e9e0cb')
          disc(x, z, 1.8, '#9addd7')
        } else {
          disc(x, z, 0.27, '#28323a')
          disc(x, z, 0.15, '#ffe19e')
        }
      } else if (h < 2) rect(x, z, w * 2, d * 2, '#735842')
      else {
        rect(x + 1.6, z + 2, w * 2, d * 2, '#101b374d', 0.22)
        rect(x, z, w * 2, d * 2, '#413f49', 0.23)
        rect(x, z - 0.37, w * 2 - 0.16, d * 2 - 0.39, '#6b7987', 0.17)
        for (let u = -d + 1; u < d - 1; u += 1.69)
          for (const s of [-1, 1]) rect(x + s * (w - 0.23), z + u, 0.39, 1.42, '#b6d4e0')
        rect(x, z - 0.77, w * 2 - 0.72, d * 2 - 0.8, '#f4e3cf', 0.16)
        rect(x, z - 0.77, w * 2 - 1.38, d * 2 - 1.45, '#a7a4a1', 0.19)
        rect(x, z, 6, 5, '#636b75')
        rect(x - 0.3, z - 0.3, 5.9, 4.9, '#c8c6bb')
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 2; j++) {
            rect(x - 4 + j * 2, z - 4 - i * 1.36, 1.89, 1.2, '#425875')
          }
      }
    }
    for (const [i, title] of ['RUMAH', 'GARASI', 'KOPI OMBAK'].entries()) {
      const { x, z } = spots[i]
      if (near(x - 7, z, 7)) {
        local(x - 7, z, yaw)
        rect(0, 0, 8, 1.84, '#182532de', 0.35)
        g.fillStyle = '#fff5d8'
        g.font = 'bold .93px sans-serif'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(title, 0, 0)
        g.restore()
      }
    }
  }
  function ride(o, bike, lit) {
    if (!near(o.x, o.z, 8)) return
    local(o.x, o.z, o.yaw)
    const paint = '#' + (o.paint || o.model.paint).color.getHexString()
    if (lit) {
      const beam = g.createLinearGradient(0, -1.2, 0, -10)
      beam.addColorStop(0, '#fff4b4bb')
      beam.addColorStop(1, '#fdf1b500')
      g.fillStyle = beam
      g.beginPath()
      g.moveTo(-0.66, -1)
      g.lineTo(-3, -10)
      g.lineTo(3, -10)
      g.lineTo(0.66, -1)
      g.fill()
    }
    if (bike) {
      rect(0.15, 0.14, 0.91, 2.35, '#181a265f', 0.33)
      rect(0, 0, 0.33, 2.32, '#12202b', 0.14)
      rect(0, 0, 0.74, 1.79, paint, 0.32)
      rect(0, 0.27, 0.54, 0.84, '#253342', 0.14)
      rect(0, -0.53, 1.16, 0.13, '#232a34')
      rect(0, -0.89, 0.41, 0.19, '#fffbd7')
      rect(0, 0.91, 0.42, 0.15, '#ff4632')
    } else {
      rect(0.17, 0.24, 2.12, 4.57, '#1618276e', 0.48)
      rect(0, 0, 2, 4.51, '#1b2029', 0.4)
      rect(0, -0.04, 1.96, 4.31, paint, 0.38)
      rect(0, 0.23, 1.72, 2.69, '#11232e', 0.38)
      rect(0, -0.78, 1.48, 0.5, '#547381', 0.14)
      rect(0, 0.17, 1.56, 1.25, paint, 0.24)
      rect(0, 0.16, 1.33, 1.05, '#ffffff20', 0.18)
      rect(0, 1.92, 1.76, 0.14, '#222637', 0.05)
      for (const s of [-1, 1]) {
        rect(0.61 * s, -2, 0.51, 0.14, '#ffffd4')
        rect(0.6 * s, 2.075, 0.55, 0.13, '#ff3c31')
        rect(s * 1.03, -0.53, 0.18, 0.18, paint, 0.06)
      }
    }
    g.restore()
  }
  function person(x, z, a, hero = false) {
    const p = sim.player,
      bob = hero && p.y ? p.y * 0.42 : 0
    local(x, z, a)
    disc(0.1, 0.16, 0.49, '#161b2866')
    g.translate(0, -bob)
    const swing = Math.sin(t * 12) * (hero ? Math.min(1, Math.abs(p.velocity) / 3) : 0.85)
    if (hero) {
      g.scale(1.53, 1.53)
      disc(0, 0, 0.63, '#fff9d680')
    }
    for (const s of [-1, 1]) {
      rect(s * 0.165, swing * s * 0.29, 0.2, 0.34, '#1c2633', 0.09)
      disc(s * 0.37, -swing * s * 0.24, 0.145, '#bd7950')
    }
    rect(
      0,
      0,
      0.86,
      0.54,
      hero ? '#' + jackets[state.career.jacket][1].toString(16).padStart(6, '0') : '#ab5340',
      0.19,
    )
    if (hero)
      for (const s of [-1, 1])
        line(
          [
            [s * 0.21, 0.26],
            [-s * 0.21, -0.14],
          ],
          '#f6e4d2',
          0.063,
        )
    rect(0, -0.38, 0.36, 0.17, '#141a24', 0.06)
    disc(0, -0.195, 0.246, '#242a35')
    g.restore()
  }
  function render(dt, mode, photo = false) {
    const { player: p, view, rides, traffic } = sim,
      w = canvas.width,
      h = canvas.height
    t += dt
    yaw = view.yaw
    const night = clamp((Math.abs(state.hour - 12) - 5.4) / 1.52, 0, 1)
    const zoom = clamp(view.zoom + (0.19 - view.pitch) * 0.55, 0.65, 1.98)
    scale =
      Math.min(w, h) / (p.driving ? 48 : 39) / zoom / (sim.panorama ? 1 + sim.panorama.height / 8 : 1)
    extent = (Math.hypot(w, h) / scale) * 0.75
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#268b9f'
    g.fillRect(0, 0, w, h)
    g.save()
    g.translate(w * 0.5, h * 0.58)
    g.scale(scale, scale)
    g.rotate(-yaw)
    g.translate(-p.x, -p.z)
    terrain()
    rect(190, 49, 18.3, 7.15, '#243443')
    for (let i = 0; i < 24; i++) {
      const x = 190 + 15.1 * Math.cos((i * tau) / 24 + wheelSpeed * t)
      rect(x, 49, 1.78, 1.94, i % 2 ? '#ff7543' : '#55dcdc', 0.28)
    }
    disc(194, -158, 3.4, '#e8e0cc')
    disc(194, -158, 2.55, '#d55332')
    disc(194, -158, 1.42, '#fff5a3')
    if (!photo)
      tokens.forEach((o, i) => {
        if (sim.panorama || !near(o.x, o.z) || sim.collected(i)) return
        disc(o.x, o.z, 0.84, '#ffb22f')
        for (let k of [-1, 1])
          line(
            [
              [o.x - 0.4, o.z - 0.4 * k],
              [o.x + 0.4, o.z + 0.4 * k],
            ],
            '#683313',
            0.2,
          )
      })
    const dest = !photo && !sim.panorama && sim.destination()
    if (dest) {
      const path = route(p, dest).map((o) => [o.x, o.z])
      g.lineJoin = 'round'
      line(path, '#2227358f', 0.42)
      line(path, sim.events.trial ? '#62edff' : '#ffad42', 0.22)
      if (sim.events.trial)
        rect(dest.x, dest.z, dest.across ? 0.48 : 13, dest.across ? 13 : 0.48, '#4ceaff')
      disc(dest.x, dest.z, 1.2 + 0.2 * Math.sin(t * 5), '#ff8a4f88')
    }
    for (const c of traffic.cars) ride(c, false, night > 0.35)
    for (const n of traffic.people)
      if (n.model.root.visible) {
        const m = n.model.root
        person(m.position.x, m.position.z, -m.rotation.y)
      }
    rides.forEach((r, i) => ride(r, i === 1, p.driving === i + 1 && night > 0.25))
    if (sim.panorama) disc(190 + 15.1 * Math.cos(sim.panorama.offset + t * wheelSpeed), 49, 1.24, '#fff')
    else if (p.driving !== 1) person(p.x, p.z, p.yaw, true)
    g.restore()
    g.fillStyle = 'rgba(9,19,60,' + (0.39 * night + 0.078 * mode) + ')'
    g.fillRect(0, 0, w, h)
    if (mode === 2) {
      g.beginPath()
      for (let i = 0; i < 174; i++) {
        const x = (i * 127 + t * 75) % w,
          z = (i * 271 + t * 680) % h
        g.moveTo(x, z)
        g.lineTo(x + 1.8, z + 13)
      }
      g.strokeStyle = '#ddf0ff8f'
      g.lineWidth = 1
      g.stroke()
    }
    if (!dest) return null
    const dx = dest.x - p.x,
      dz = dest.z - p.z
    const x = ((dx * Math.cos(yaw) + dz * Math.sin(yaw)) * scale * 2) / w,
      y = (-(dz * Math.cos(yaw) - dx * Math.sin(yaw)) * scale * 2) / h
    const ratio = Math.max(1, Math.abs(x) / 0.83, Math.abs(y) / (y > 0 ? 0.57 : 0.24))
    return { x: x / ratio, y: -0.16 + y / ratio, z: 0 }
  }
  return {
    render,
    resize(dpr) {
      canvas.width = Math.round(innerWidth * dpr)
      canvas.height = Math.round(innerHeight * dpr)
    },
  }
}
