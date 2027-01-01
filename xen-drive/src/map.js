import { arena, edges, places, nearest, dir, dist, total, delta, zones } from './network.js'
export const pins = {
  fuel: '#ffbd70',
  dealer: '#cc9cff',
  garage: '#69e7ff',
  shop: '#7eebb0',
  park: '#91abff',
  taxi: '#ffd566',
}
const center = { x: -62, z: -48 },
  span = 3150
function line(c, points, color, width) {
  if (points.length < 2) return
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  for (let q of points) c.lineTo(q.x, q.z)
  c.stroke()
}
function dot(c, q, color, r) {
  c.fillStyle = color
  c.beginPath()
  c.arc(q.x, q.z, r, 0, Math.PI * 2)
  c.fill()
}
function mapBase() {
  const img = document.createElement('canvas')
  img.width = img.height = 1728
  const c = img.getContext('2d')
  c.scale(img.width / span, img.height / span)
  c.translate(span / 2 - center.x, span / 2 - center.z)
  c.lineJoin = c.lineCap = 'round'
  c.fillStyle = '#0c364f'
  c.fillRect(-1800, -1750, 3600, 3500)
  c.fillStyle = '#102d32'
  c.beginPath()
  for (let [x, z] of [
    [-1700, -1110],
    [-820, -1110],
    [-690, -812],
    [-485, -614],
    [-294, -459],
    [366, -462],
    [394, 727],
    [255, 951],
    [-1620, 1049],
  ])
    c.lineTo(x, z)
  c.fill()
  c.fillStyle = '#145571'
  c.beginPath()
  c.ellipse(-1089, 105, 192, 107, 0, 0, 2 * Math.PI)
  c.fill()
  c.fillStyle = '#252a42'
  c.fillRect(-403, -452, 780, 801)
  c.fillStyle = '#20323d'
  c.fillRect(-405, 332, 776, 457)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      c.fillStyle = '#154543'
      c.fillRect(-302 + 240 * i, -342 + 240 * j, 83, 83)
    }
  dot(c, arena, '#a46bff', arena.radius + 4)
  dot(c, arena, '#412863', arena.radius)
  for (const e of edges) line(c, e.samples, '#101422', e.width * 2 + 6)
  for (const e of edges)
    line(c, e.samples, e.zone === 5 ? '#bc95ff' : e.zone === 1 ? '#9096af' : '#60667d', e.width * 2)
  for (const e of edges) line(c, e.samples, '#999db045', 1.6)
  for (const p of places) dot(c, p, '#657089', 10)
  return img
}
export function drawMap(g) {
  const img = mapBase()
  function paint(el, big = false) {
    const dim = big ? Math.round(el.getBoundingClientRect().width) : el.clientWidth
    if (!dim) return
    const w = Math.round(dim * Math.min(2, devicePixelRatio)),
      m = w / dim
    if (el.width !== w) el.width = el.height = w
    const c = el.getContext('2d'),
      p = g.p,
      q = big ? center : p
    const scale = w / (big ? span : 360 + Math.abs(p.v) * 3)
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.fillStyle = '#0c364f'
    c.fillRect(0, 0, w, w)
    c.translate(w / 2, big ? w / 2 : w * 0.58)
    if (!big) c.rotate(-p.yaw)
    c.scale(scale, scale)
    c.translate(-q.x, -q.z)
    c.drawImage(img, center.x - span / 2, center.z - span / 2, span, span)
    c.lineJoin = c.lineCap = 'round'
    line(c, g.gps, '#14184d', (6 * m) / scale)
    line(c, g.gps, '#93f5ff', (3.6 * m) / scale)
    if (!big) for (let a of g.traffic) if (!a.hidden && dist(a, p) < 300) dot(c, a, '#fff9', (2 * m) / scale)
    for (const peer of g.onlinePeers?.values() || []) {
      const r = ((big ? 7.4 : 4.25) * m) / scale
      dot(c, peer, '#062f31', r * 1.43)
      dot(c, peer, '#60ffb3', r)
      dot(c, peer, '#e9fffb', r * 0.39)
    }
    if (g.race?.ghost) dot(c, g.race.ghost, '#c49cff', (5 * m) / scale)
    if (g.race?.rival) dot(c, g.race.rival, '#ff5632', (5 * m) / scale)
    if (big) {
      c.textAlign = 'center'
      c.font = `800 ${(Math.max(dim * 0.023, 9) * m) / scale}px Manrope`
      c.fillStyle = '#eaeaff99'
      for (const [i, x, z] of [
        [0, -16, -490],
        [1, -387, -845],
        [2, -1325, 346],
        [3, 307, 12],
        [4, -115, 1000],
        [5, 1060, 176],
      ])
        c.fillText(zones[i].toUpperCase(), x, z)
    }
    places.forEach((a, i) => {
      if (!big && dist(a, p) > 300) return
      let r = ((big ? Math.min(11, dim * 0.026) : 3.6) * m) / scale
      dot(c, a, '#101426', r * 1.19)
      dot(c, a, pins[a.kind], r)
      if (big) {
        c.fillStyle = '#161a2b'
        c.font = `800 ${r * 1.08}px Manrope`
        c.fillText(i + 1, a.x, a.z + r * 0.35)
      }
    })
    if (g.mark) {
      c.lineWidth = (2 * m) / scale
      c.strokeStyle = '#71faff'
      c.beginPath()
      c.arc(g.mark.x, g.mark.z, ((big ? 14 : 7) * m) / scale, 0, Math.PI * 2)
      c.stroke()
      if (!big && dist(p, g.mark) > (w * 0.36) / scale) {
        const a = dir(p, g.mark)
        dot(
          c,
          { x: p.x + (Math.sin(a) * w * 0.369) / scale, z: p.z - (Math.cos(a) * w * 0.369) / scale },
          '#8cfaff',
          (4 * m) / scale
        )
      }
    }
    c.translate(p.x, p.z)
    c.rotate(p.yaw)
    c.scale(m / scale, m / scale)
    c.fillStyle = '#fff'
    c.strokeStyle = '#5b49ec'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(0, -10)
    c.lineTo(8, 8)
    c.lineTo(0, 5)
    c.lineTo(-8, 8)
    c.closePath()
    c.stroke()
    c.fill()
    if (!big) {
      c.rotate(-p.yaw)
      c.translate(0, -dim * 0.386)
      c.rotate(p.yaw)
      dot(c, { x: 0, z: 0 }, '#110f24', 8)
      c.fillStyle = 'white'
      c.textAlign = 'center'
      c.font = 'bold 10px Arial'
      c.fillText('N', 0, 3)
    }
  }
  function resolve(evt) {
    const b = evt.currentTarget.getBoundingClientRect()
    const pt = {
      x: center.x + span * ((evt.clientX - b.left) / b.width - 0.5),
      z: center.z + span * ((evt.clientY - b.top) / b.height - 0.5),
    }
    return places.find((v) => dist(v, pt) < span * 0.034) || nearest(pt)
  }
  return { paint, resolve }
}
export const metres = (n) => (n >= 1000 ? (n / 1000).toFixed(2) + ' km' : Math.round(n) + ' m')
// The first leg connects the car to the road centre. Ignore it when reading headings.
export function nextTurn({ mark, p, gps, race }) {
  if (!mark) return null
  const direct = dist(p, mark)
  const answer = (angle, d, now = false) => {
    const turn = Math.abs(angle) > 2.25 ? 'back' : angle > 0.46 ? 'right' : angle < -0.46 ? 'left' : 'ahead'
    const label = { back: 'Putar balik', right: 'Kanan', left: 'Kiri', ahead: 'Lurus' }[turn]
    return {
      turn,
      text: label + ' · ' + (now ? 'sekarang' : metres(d)),
      soon: turn !== 'ahead' && (now || d < 42),
    }
  }
  if (race) return answer(delta(p.yaw, dir(p, mark)), direct)
  if (direct < 7.5) return { turn: 'end', text: 'Tiba di tujuan', soon: false }
  let heading,
    along = 0
  const look = Math.max(120, Math.abs(p.v) * 4)
  for (let i = 2; i < gps.length; i++) {
    const a = gps[i - 1],
      b = gps[i],
      length = dist(a, b)
    if (length < 0.05) continue
    const h = dir(a, b)
    if (heading === undefined) {
      const facing = delta(p.yaw, h)
      if (Math.abs(facing) > 2.25) return answer(facing, 0, true)
      if (Math.abs(facing) > 0.86 && dist(a, p) < 12) return answer(facing, 0, true)
      along = (a.x - p.x) * Math.sin(h) - (a.z - p.z) * Math.cos(h)
    } else {
      const bend = delta(heading, h)
      if (Math.abs(bend) > 0.7 && along >= -6) return answer(bend, along, along <= 9)
    }
    heading = h
    along += length
    if (along > look) break
  }
  const q = gps.find((a) => dist(p, a) >= 27) || mark
  return answer(delta(p.yaw, dir(p, q)), Math.max(direct, total(gps)))
}
