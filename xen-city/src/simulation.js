import { clamp, delta, dist, ease, rng, spawn, parking, jobs, spots } from './map.js'
import { car, motor, paints } from './vehicles.js'
import { person } from './people.js'
import { Vector3 } from './three.js'
const v = new Vector3(),
  target = new Vector3()
const length = [1.12, 0.625],
  radius = [1.023, 0.391]
const fwd = (p, t) => ({ x: p.x + Math.sin(p.yaw) * t, z: p.z - Math.cos(p.yaw) * t })
function resolve(p, r, o, rr) {
  const d = dist(p, o)
  if (d >= r + rr) return false
  if (d < 0.0001) {
    p.x += r + rr
    return true
  }
  const f = (r + rr - d) / d
  p.x += (p.x - o.x) * f
  p.z += (p.z - o.z) * f
  return true
}
function traffic(scene) {
  const cars = [],
    people = [],
    rnd = rng(157),
    palette = [0x536e83, 0xe7e6da, 0xf1a81d, 0x983634, 0x293548, 0x9eafa5]
  // A perimeter loop has tangent circular arcs at each junction.
  function loop(x, z, w, d, offset, speed, color, reverse = false) {
    let k = reverse ? -2.68 : 2.68,
      r = 6 + k,
      a = w - 12,
      b = d - 12,
      quarter = (Math.PI * r) / 2,
      total = 2 * (a + b) + 4 * quarter
    const model = car(scene, palette[color % 6], false, color % 2 === 1)
    function at(t) {
      let n = (((reverse ? -t : t) % total) + total) % total
      const sides = [
        [x - k, z + d - 6, b, 0],
        [x + 6, z - k, a, Math.PI / 2],
        [x + w + k, z + 6, b, Math.PI],
        [x + w - 6, z + d + k, a, Math.PI * 1.5],
      ]
      for (let [u, v, len, yaw] of sides) {
        let p = fwd({ x: u, z: v, yaw }, Math.min(n, len))
        if (n <= len + quarter) {
          let angle = yaw + Math.max(n - len, 0) / r
          return {
            x: p.x + r * (Math.cos(yaw) - Math.cos(angle)),
            z: p.z + r * (Math.sin(yaw) - Math.sin(angle)),
            yaw: angle + (reverse ? Math.PI : 0),
          }
        }
        n -= len + quarter
      }
    }
    let t = offset * total
    cars.push({ model, at, t, speed, velocity: speed, ...at(t) })
  }
  for (let i = 0; i < 9; i++) loop(0, -160, 160, 400, i / 9 + 0.017, 8.7, i)
  for (let i = 0; i < 7; i++) loop(80, -240, 80, 480, i / 7 + 0.01, 10, i + 3, true)
  for (let i = 0; i < 8; i++) loop(-240, -80, 320, 240, i / 8 + 0.039, 9.6, i + 1)
  for (let i = 0; i < 7; i++) loop(-160, -240, 160, 320, i / 7 + 0.03, 8.6, i, true)
  for (let i = 0; i < 6; i++) loop(-240, -160, 400, 160, i / 6 + 0.061, 9.1, i + 2)
  for (let i = 0; i < 43; i++) {
    const model = person(
      scene,
      [0xe3c074, 0xf0e9e1, 0x1a8384, 0xb65445, 0x425375, 0x68466a][i % 6],
      false,
      i % 2 ? 0x424460 : 0x292c39,
      i % 3 ? 0xb76642 : 0xe9a572,
    )
    model.root.scale.setScalar(0.89 + rnd() * 0.17)
    const coast = i < 13,
      along = i % 2 === 1 || coast
    const a = coast ? (i % 2 ? 168.5 : 152.15) : Math.floor(rnd() * 5) * 80 - 240 + 8
    let middle = coast ? -200 + 80 * (i % 6) : Math.floor(rnd() * 6) * 80 - 200
    people.push({ model, along, a, middle, t: rnd() * 110, rate: 0.93 + rnd() * 0.64 })
  }
  function tick(dt, p, level, rides) {
    const limit = [70, 107, 160][level]
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i],
        near = dist(c, p) < limit
      c.model.root.visible = near
      const ahead = fwd(c, 3.7)
      let blocked =
        dist(ahead, p) < (p.driving ? 3.65 : 2) ||
        rides.some((r, k) => p.driving !== k + 1 && dist(ahead, r) < (k === 0 ? 2.36 : 1.61))
      for (let j = 0; !blocked && j < cars.length; j++) {
        if (i === j) continue
        const other = cars[j]
        if (dist(ahead, other) < 4.24 && (Math.cos(other.yaw - c.yaw) > 0.75 || i > j)) blocked = true
      }
      c.velocity = ease(c.velocity, blocked ? 0 : c.speed, blocked ? 7 : 1.7, dt)
      c.t += dt * c.velocity
      Object.assign(c, c.at(c.t))
      if (near) {
        c.model.root.position.set(c.x, 0, c.z)
        c.model.root.rotation.y = -c.yaw
      }
    }
    for (const n of people) {
      n.t = (n.t + n.rate * dt) % 112
      const f = n.t < 56,
        s = n.middle + (f ? n.t : 112 - n.t) - 28
      const pos = { x: n.along ? n.a : s, z: n.along ? s : n.a }
      n.model.root.visible = dist(pos, p) < limit * 0.44
      if (n.model.root.visible) {
        n.model.root.position.set(pos.x, 0, pos.z)
        n.model.root.rotation.y = n.along ? (f ? Math.PI : 0) : f ? -Math.PI / 2 : Math.PI / 2
        n.model.animate(dt, n.rate, false)
      }
    }
  }
  return { tick, cars, people }
}
export function simulation(scene, camera, world, state, ui) {
  const people = traffic(scene),
    hero = person(scene)
  const rides = [car(scene, paints[state.paint[0]][1]), motor(scene, paints[state.paint[1]][1])]
  const player = { ...spawn, y: 0, dy: 0, yaw: 0, velocity: 0, steer: 0, driving: 0 }
  const view = { yaw: 0, pitch: 0.191, drag: 0, zoom: 1 }
  let waypoint = null,
    cooldown = 0
  const current = () => (state.mission < 0 ? null : jobs[state.mission])
  const stop = () => current()?.steps[state.step]
  const destination = () => waypoint || spots[stop()?.[0]]
  function startJob(index) {
    state.mission = index
    state.step = 0
    waypoint = null
    ui.save()
    ui.notify(index < 0 ? 'Misi dihentikan' : jobs[index].title)
  }
  function pin(p) {
    waypoint = p
    ui.notify(p ? 'Rute GPS dipasang' : 'Rute manual dihapus')
  }
  function travel() {
    const point = destination()
    if (!point || dist(player, point) > (waypoint ? 6 : 9.9)) return
    if (waypoint) {
      waypoint = null
      ui.notify('Sampai di tujuan')
      return
    }
    if (cooldown > 0) return
    cooldown = 1.1
    state.step++
    if (!stop()) {
      const pay = current().pay
      state.cash += pay
      state.completed++
      state.mission = -1
      state.step = 0
      ui.notify('Misi beres  +' + ui.money(pay))
      ui.sound(1)
    } else {
      ui.notify(stop()[1])
      ui.sound(0)
    }
    ui.save()
  }
  function park(i) {
    const ride = rides[i]
    Object.assign(ride, { ...parking[i], yaw: 0 })
    ride.root.position.set(ride.x, 0, ride.z)
    ride.root.rotation.y = 0
    if (ride.pivot) ride.pivot.rotation.z = 0
  }
  park(0)
  park(1)
  function reset() {
    Object.assign(player, { ...spawn, y: 0, dy: 0, yaw: 0, velocity: 0, steer: 0, driving: 0 })
    Object.assign(view, { yaw: 0, pitch: 0.191, drag: 0, zoom: 1 })
    park(0)
    park(1)
    ui.notify('Kembali ke Jl. Samudra')
  }
  function avoid(p, r, height, exclude = -1) {
    let hit = world.walls.push(p, r, height)
    for (let i = 0; i < rides.length; i++)
      if (i !== exclude && height < 1.45) {
        for (let j of [-1, 0, 1]) if (resolve(p, r, fwd(rides[i], j * length[i]), radius[i])) hit = true
      }
    for (let c of people.cars)
      if (Math.abs(p.x - c.x) < 4 && Math.abs(p.z - c.z) < 4) {
        for (let j of [-1, 0, 1]) if (resolve(p, r, fwd(c, j * 1.09), 1.016)) hit = true
      }
    return hit
  }
  function context() {
    if (player.driving) return { title: 'Turun', type: 'exit' }
    if (dist(player, spots[0]) < 5.8) return { title: 'Rumah', type: 'home' }
    if (dist(player, spots[1]) < 5.8) return { title: 'Garasi', type: 'garage' }
    const d = dist(player, rides[0]) - 0.74,
      e = dist(player, rides[1])
    if (Math.min(d, e) < 2.77)
      return { title: d < e ? 'Naik mobil' : 'Naik motor', type: 'ride', index: d < e ? 0 : 1 }
    return null
  }
  function interact() {
    let action = context()
    if (!action || player.y > 0.07) return
    if (action.type === 'exit') {
      if (Math.abs(player.velocity) > 2.35) {
        ui.notify('Rem dulu sebelum turun')
        return
      }
      let i = player.driving - 1,
        r = rides[i]
      for (const angle of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
        let side = Math.abs(Math.sin(angle)) > 0.5
        let candidate = fwd(
          { ...r, yaw: r.yaw + angle },
          side ? radius[i] + 0.72 : length[i] + radius[i] + 0.77,
        )
        if (avoid(candidate, 0.334, 0.03)) continue
        Object.assign(player, candidate, { driving: 0, velocity: 0, steer: 0 })
        view.pitch = 0.197
        if (r.pivot) r.pivot.rotation.z = 0
        return
      }
      ui.notify('Cari tempat yang lebih lapang')
    } else if (action.type === 'ride') {
      const r = rides[action.index]
      Object.assign(player, {
        x: r.x,
        z: r.z,
        y: 0,
        dy: 0,
        driving: action.index + 1,
        yaw: r.yaw,
        velocity: 0,
      })
      Object.assign(view, { yaw: r.yaw, pitch: 0.215, drag: 0 })
      ui.sound(0)
    } else ui.panel(action.type)
  }
  function jump() {
    if (!player.driving && player.y === 0) {
      player.dy = 5.94
      player.y = 0.001
    }
  }
  function walk(dt, input) {
    const { x, y } = input,
      n = Math.hypot(x, y),
      speed = (input.fast ? 6.9 : 3.12) * Math.min(1, n)
    player.velocity = ease(player.velocity, speed, 16, dt)
    if (n > 0.01) player.yaw += delta(player.yaw, view.yaw + Math.atan2(x, y)) * (1 - Math.exp(-dt * 19))
    player.dy -= 16 * dt
    player.y = Math.max(0, player.y + player.dy * dt)
    if (!player.y) player.dy = 0
    const next = fwd(player, player.velocity * dt)
    avoid(next, 0.326, player.y + 0.04)
    player.x = next.x
    player.z = next.z
  }
  function drive(dt, input) {
    const p = player,
      i = p.driving - 1,
      r = rides[i],
      bike = i === 1
    const power = bike ? 12.2 : 10.4,
      top = bike ? 34 : 39,
      sand = p.x > 174
    p.steer = ease(p.steer, input.x, 9, dt)
    if (input.fast) p.velocity = ease(p.velocity, 0, 6, dt)
    else if (Math.abs(input.y) > 0.06) {
      let braking = p.velocity * input.y < -0.045
      p.velocity += input.y * (braking ? 21 : power) * dt
    } else p.velocity = ease(p.velocity, 0, 0.94, dt)
    p.velocity = clamp(p.velocity, -9, sand ? 12 : top)
    const yaw =
      p.yaw +
      (p.steer * dt * (bike ? 2.62 : 2.03) * clamp(p.velocity / 4, -1, 1)) /
        (1 + Math.abs(p.velocity) * 0.028)
    const next = { ...fwd({ ...p, yaw }, p.velocity * dt), yaw }
    const before = { ...next }
    for (let t of [0, 1, -1]) {
      const point = fwd(next, length[i] * t),
        old = { ...point }
      if (avoid(point, radius[i], 0.08, i)) {
        next.x += point.x - old.x
        next.z += point.z - old.z
      }
    }
    let loss = dist(next, before)
    if (loss > 0.002) {
      const into =
        Math.abs((next.x - before.x) * Math.sin(yaw) - (next.z - before.z) * Math.cos(yaw)) / loss
      p.velocity *= into > 0.48 ? -0.093 : 0.91
      if (loss > 0.02) next.yaw = p.yaw
    }
    Object.assign(p, next)
    Object.assign(r, next)
    r.root.position.set(r.x, 0, r.z)
    r.root.rotation.y = -r.yaw
    if (bike) r.pivot.rotation.z = -p.steer * 0.32 * clamp(p.velocity / 9, -1, 1)
  }
  function follow(dt) {
    const p = player,
      car = p.driving === 1,
      driving = !!p.driving
    view.drag = Math.max(0, view.drag - dt)
    if (driving && !view.drag && Math.abs(p.velocity) > 0.52)
      view.yaw += delta(view.yaw, p.yaw) * (1 - Math.exp(-dt * 4.92))
    const size = (car ? 7.65 : driving ? 5.64 : 4.03) * view.zoom
    const focal = car ? 1.08 : driving ? 1.21 : 1.224
    target.set(p.x, focal + p.y * 0.71, p.z)
    v.set(
      -Math.sin(view.yaw) * Math.cos(view.pitch),
      Math.sin(view.pitch),
      Math.cos(view.yaw) * Math.cos(view.pitch),
    )
    let reach = size
    for (let t = 0.5; t < size; t += 0.255) {
      let point = { x: p.x + v.x * t, z: p.z + v.z * t }
      if (world.walls.push(point, 0.156, target.y + v.y * t)) {
        reach = Math.max(0.46, t - 0.25)
        break
      }
    }
    camera.position.copy(target).addScaledVector(v, reach)
    camera.position.y = Math.max(0.225, camera.position.y)
    camera.lookAt(target)
    const fov = 59.5 + (driving ? 4 + Math.abs(p.velocity) * 0.16 : 0) + (camera.aspect < 0.9 ? 9 : 0)
    camera.fov = ease(camera.fov, fov, 6, dt)
    camera.updateProjectionMatrix()
  }
  function tick(dt, input) {
    const p = player
    cooldown -= dt
    if (p.driving) drive(dt, input)
    else walk(dt, input)
    hero.root.visible = p.driving !== 1
    hero.root.position.set(p.x, p.y, p.z)
    hero.root.rotation.y = -p.yaw
    hero.root.rotation.z = p.driving === 2 ? rides[1].pivot.rotation.z : 0
    hero.animate(dt, Math.abs(p.velocity), p.y > 0, p.driving === 2)
    people.tick(dt, p, state.level, rides)
    travel()
    follow(dt)
  }
  return {
    player,
    traffic: people,
    rides,
    view,
    reset,
    tick,
    context,
    interact,
    jump,
    pin,
    stop,
    current,
    waypoint: () => waypoint,
    destination,
    startJob,
    paint(i, n) {
      if (state.cash < 25000 || state.paint[i] === n) return
      state.cash -= 25000
      state.paint[i] = n
      rides[i].paint.color.setHex(paints[n][1])
      ui.save()
      ui.sound(0)
    },
    call(i) {
      park(i)
      ui.notify((i ? 'Motor' : 'Mobil') + ' siap di seberang garasi')
    },
  }
}
