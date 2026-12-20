import { Vector3 } from './three.js'
import { clamp, delta, dist, area, route, X, Z, spots } from './map.js'
import { $, icon } from './icons.js'
const v = new Vector3()
export const money = (value) => 'Rp' + value.toLocaleString('id-ID')
export const clock = (t) =>
  String(Math.floor(t)).padStart(2, '0') + ':' + String(Math.floor(t * 60) % 60).padStart(2, '0')
export const weatherNames = ['Cerah', 'Berawan', 'Hujan']
const mini = $('#mini')
mini.width = mini.height = 344
function chart(canvas, sim, world, full = false) {
  const ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height,
    p = sim.player,
    goal = sim.destination()
  const size = full ? 1.42 : 1.6,
    center = full ? { x: -16, z: 0 } : p
  ctx.fillStyle = '#104055'
  ctx.fillRect(0, 0, w, h)
  const project = (x, z) => [w * 0.5 + (x - center.x) * size, h * 0.5 + (z - center.z) * size]
  function rect(x, z, dx, dz, color) {
    ctx.fillStyle = color
    ctx.fillRect(...project(x, z), dx * size, dz * size)
  }
  function dot(x, z, r, color, edge) {
    ctx.beginPath()
    ctx.arc(...project(x, z), r, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    if (edge) {
      ctx.strokeStyle = edge
      ctx.lineWidth = 3
      ctx.stroke()
    }
  }
  function label(t, x, z, color = '#fff', font = 17) {
    ctx.font = '800 ' + font + 'px Manrope, sans-serif'
    ctx.textAlign = 'center'
    ctx.lineWidth = 5
    ctx.strokeStyle = '#101a24'
    ctx.strokeText(t, ...project(x, z))
    ctx.fillStyle = color
    ctx.fillText(t, ...project(x, z))
  }
  function path(list, color, width) {
    ctx.beginPath()
    list.forEach(({ x, z }, i) => ctx[i ? 'lineTo' : 'moveTo'](...project(x, z)))
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()
  }
  rect(-254, -254, 428, 508, '#26313b')
  rect(174, -254, 36, 508, '#746a54')
  rect(174, -83, 36, 6, '#b9a88d')
  for (let b of world.blocks) if (b.garden) rect(b.x - 30, b.z - 30, 60, 60, '#2e664d')
  for (let [x, z, w, h] of world.lots) rect(x - w / 2, z - h / 2, w, h, '#323f49')
  for (const x of X) rect(x - 5, -246, 10, 492, '#5d6a75')
  for (const z of Z) rect(-246, z - 5, 412, 10, '#5d6a75')
  if (goal) {
    const pathTo = route(p, goal)
    path(pathTo, '#19222b', full ? 13 : 14)
    path(pathTo, '#ffa451', full ? 7 : 9)
  }
  for (let i = 0; i < spots.length; i++) {
    const { x, z, name } = spots[i],
      color = goal === spots[i] ? '#ff732f' : i < 2 ? '#5fe4c7' : '#ffcb81'
    dot(x, z, goal === spots[i] ? 11 : 7, color, '#12212a')
    if (full) {
      const right = x > 110
      label(name, x + (right ? -47 : 0), z + (right ? 4 : -11), color, 19)
    } else if (i < 2) label(i ? 'G' : 'R', x, z + 4, '#fff', 21)
  }
  if (goal) {
    const d = dist(goal, p),
      f = full ? 1 : Math.min(1, 148 / (size * d))
    dot(p.x + (goal.x - p.x) * f, p.z + (goal.z - p.z) * f, 10, '#ff6527', '#ffe1bd')
  }
  if (!full) label('N', p.x, p.z - 83, '#ffffff', 26)
  ctx.save()
  ctx.translate(...project(p.x, p.z))
  ctx.rotate(p.driving ? p.yaw : sim.view.yaw)
  ctx.beginPath()
  ctx.moveTo(0, -17)
  ctx.lineTo(13, 14)
  ctx.lineTo(0, 8)
  ctx.lineTo(-13, 14)
  ctx.closePath()
  ctx.lineWidth = 4
  ctx.strokeStyle = '#132638'
  ctx.stroke()
  ctx.fillStyle = '#e7ffff'
  ctx.fill()
  ctx.restore()
}
export function drawMap(sim, world, select) {
  const el = $('#citymap')
  chart(el, sim, world, true)
  el.onclick = (e) => {
    const r = el.getBoundingClientRect()
    let x = (((e.clientX - r.left) / r.width - 0.5) * el.width) / 1.42 - 16,
      z = (((e.clientY - r.top) / r.height - 0.5) * el.height) / 1.42
    let point = { x: clamp(x, -246, 205), z: clamp(z, -246, 246) }
    const spot = spots.find((s) => dist(s, point) < 13)
    if (!spot) world.walls.push(point, 1)
    select(spot || point)
  }
}
const way = $('#way'),
  use = $('#use'),
  speed = $('#speed')
const put = (s, t) => {
  let el = $(s)
  if (el.textContent !== t) el.textContent = t
}
let elapsed = 1
export function hud(dt, sim, world, state, cam, mode, marker = null) {
  const p = sim.player,
    goal = sim.destination(),
    act = sim.context()
  elapsed += dt
  if (elapsed > 0.085) {
    elapsed = 0
    chart(mini, sim, world)
    put('#area', area(p))
    put('#money', money(state.cash))
    put('#clock', clock(state.hour) + '   ·   ' + weatherNames[mode])
    put(
      '#objective',
      sim.waypoint()
        ? 'Navigasi'
        : sim.current()
          ? sim.current().title + '  •  ' + (state.step + 1) + '/' + sim.current().steps.length
          : 'Jelajah bebas',
    )
    put('#step', sim.waypoint() ? goal.name || 'Pin di peta' : sim.stop()?.[1] || 'Pilih misi baru')
  }
  document.body.classList.toggle('driving', !!p.driving)
  speed.hidden = !p.driving
  use.hidden = !act
  if (act) put('#use span', act.title)
  if (p.driving) put('#speed span', String(Math.round(Math.abs(p.velocity) * 3.6)))
  way.hidden = !goal
  if (goal) {
    if (marker) v.copy(marker)
    else v.set(goal.x, 2.83, goal.z).project(cam)
    const behind = v.z > 1 || v.z < -1
    if (behind) {
      const left = delta(sim.view.yaw, Math.atan2(goal.x - p.x, p.z - goal.z)) < 0
      v.x = left ? -1 : 1
      v.y = 0
    }
    const horizontal = clamp((v.x + 1) * 50, 7, 93)
    const nearMap = document.body.classList.contains('touch') && horizontal < 20
    way.style.left = horizontal + '%'
    way.style.top = clamp((1 - v.y) * 50, nearMap ? 43 : 28, nearMap ? 55 : 71) + '%'
    put('#way span', Math.round(dist(p, goal)) + ' m')
  }
}
