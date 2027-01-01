import { chassisStep, resetChassis, trafficPose } from './suspension.js'
import { tours, sheltered } from './trips.js'
import {
  arena,
  zones,
  clamp,
  wrap,
  delta,
  dist,
  move,
  links,
  places,
  byId,
  signals,
  green,
  route,
  itinerary,
  surface,
  onRoad,
  rng,
} from './network.js'
export const cars = [
  { name: 'Vela S', type: 'Sport', cost: 0, power: 9.3, max: 61, grip: 1.01, height: 1.32, tint: 0 },
  { name: 'Renjana', type: 'Sedan', cost: 1200, power: 7.9, max: 56, grip: 1.1, height: 1.49, tint: 1 },
  { name: 'Rimba X', type: 'SUV', cost: 2100, power: 8.4, max: 54, grip: 0.94, height: 1.83, tint: 2 },
  { name: 'Kilat R', type: 'Supercar', cost: 4200, power: 13, max: 81, grip: 1.17, height: 1.16, tint: 3 },
  { name: 'Bara RS', type: 'Rally', cost: 900, power: 10.7, max: 57, grip: 1.23, height: 1.52, tint: 7 },
  {
    name: 'Aurora HX',
    type: 'Hypercar',
    cost: 5950,
    power: 15.7,
    max: 90,
    grip: 1.21,
    height: 1.12,
    tint: 4,
  },
]
export const palette = [0x186ac8, 0xe1e6f2, 0x12695a, 0xff5826, 0xa67dfc, 0xe42b52, 0x353842, 0xffd421]
export const tracks = [
  { title: 'Sagara Ring', path: 'C3 C2 C1 B1 A1 A2 A3 B3 C3', target: 105 },
  { title: 'Lintas Teluk', path: 'C2 C1 C0 J D0 D1 D2 C2', target: 126 },
  { title: 'Kala Endurance', path: 'C0 J K M N A4 B4 C4 C3 C2 C1 C0', target: 354 },
  { title: 'Nila Circuit', path: 'P R Q P', target: 115 },
].map((t) => ({ ...t, ...itinerary(t.path) }))
export const modNames = ['Mesin', 'Rem', 'Kendali', 'Nitro']
export const modPrices = [350, 700, 1150]
export const awards = [
  'Pengemudi pertama',
  'Juara lintasan',
  'Taksi andalan',
  'Parkir presisi',
  'Penjelajah Sagara',
  'Kolektor mobil',
  'Raja drift',
]
export const cash = (n) => '₡ ' + Math.floor(n).toLocaleString('id-ID')
export const level = (s) => 1 + Math.floor(s.xp / 300)
export const timer = (s) =>
  Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') + '.' + (Math.floor(s * 10) % 10)
export const weatherNames = ['Otomatis', 'Cerah', 'Mendung', 'Hujan']
const num = (x, d, min, max) => (Number.isFinite(x) ? clamp(x, min, max) : d)
const int = (x, d, min, max) => (Number.isInteger(x) && x >= min && x <= max ? x : d)
export function localHour(now = new Date()) {
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600
}
export function loadSave(raw = {}, phone = false) {
  const s = raw || {}
  let garage = cars.map((c, i) => {
    const a = s.garage?.[i] || {}
    return {
      owned: i === 0 || a.owned === true,
      color: int(a.color, c.tint, 0, palette.length - 1),
      neon: int(a.neon, 0, 0, 3),
      rim: int(a.rim, 0, 0, 2),
      wing: typeof a.wing === 'boolean' ? a.wing : i === 0 || i === 3,
      upgrades: modNames.map((_, k) => int(a.upgrades?.[k], 0, 0, 3)),
      fuel: num(a.fuel, 100, 0, 100),
      damage: num(a.damage, 0, 0, 100),
      impactSide: int(a.impactSide, 0, -1, 1),
      impactEnd: a.impactEnd === 1 ? 1 : -1,
    }
  })
  const index = int(s.index, 0, 0, cars.length - 1)
  return {
    garage,
    index: garage[index].owned ? index : 0,
    money: int(s.money, 1500, 0, 1e10),
    xp: int(s.xp, 0, 0, 1e9),
    badges: awards.map((_, i) => s.badges?.[i] === true),
    zones: Array.from({ length: zones.length }, (_, i) => s.zones?.[i] === true),
    records: tracks.map((_, i) => num(s.records?.[i], 0, 0, 1e6)),
    driftBest: int(s.driftBest, 0, 0, 10000000),
    steerSense: num(s.steerSense, 1, 0.6, 1.4),
    ghosts: tracks.map((_, i) => {
      const line = s.ghosts?.[i]
      return Array.isArray(line) &&
        line.length <= 20000 &&
        line.length % 4 === 0 &&
        line.every((n) => Number.isFinite(n) && Math.abs(n) < 1e6)
        ? line
        : []
    }),
    distance: num(s.distance, 0, 0, 1e10),
    jobs: int(s.jobs, 0, 0, 1e8),
    hour: localHour(),
    weather: int(s.weather, 0, 0, 3),
    guide: s.guide !== false,
    autoLight: s.autoLight !== false,
    lite: s.lite === true,
    quality: int(s.quality, phone ? 1 : 2, 0, 2),
    manual: !!s.manual,
    volume: num(s.volume, 42, 0, 100),
    sense: num(s.sense, 1, 0.3, 2),
    touch: typeof s.touch === 'boolean' ? s.touch : phone,
    cam: int(s.cam, 0, 0, 3),
    wheel: s.wheel === true,
    parked: places.some((v) => v.id === s.parked) ? s.parked : null,
  }
}
export const drives = [
  'C4 C3 C2 C1 C0 J D0 D1 D2 D3 D4 C4',
  'A4 B4 C4 D4 D3 D2 D1 D0 C0 B0 A0 A1 A2 A3 A4',
  'C0 B0 B1 B2 B3 B4 B5 C5 C4 C3 C2 C1 C0',
  'A1 B1 C1 D1 D2 C2 B2 A2 A1',
  'C0 J K A0 B0 C0',
  'K M N A4 A3 A2 A1 A0 K',
  'M A2 B2 C2 C3 B3 A3 A4 N M',
  'D4 C5 B5 A4 B4 C4 D4',
].map(itinerary)
function makeTraffic() {
  const rnd = rng(850),
    out = []
  drives.forEach((line, i) => {
    const count = [10, 9, 8, 7, 9, 12, 9, 6][i]
    for (let j = 0; j < count; j++) {
      const d = ((j + 0.27) * line.length) / count
      const lane = j % 3 === 2 && ![5, 6].includes(i) ? -6.85 : -3.15
      out.push({
        line,
        lane,
        d,
        v: 0,
        max: 10 + rnd() * 7,
        style: Math.floor(rnd() * 4),
        color: Math.floor(rnd() * 8),
        ...trafficPose(line, d, lane),
      })
    }
  })
  // Morning and evening commuters on the city loop. Stagger both directions.
  for (const [route, start] of [
    ['C3 C2 C1 B1 B2 B3 C3', 146],
    ['C2 C3 D3 D2 C2', 51],
  ]) {
    const line = itinerary(route)
    for (let j = 0; j < 8; j++) {
      const d = start + (j * line.length) / 8,
        lane = j % 2 ? -3.2 : -6.93
      const q = trafficPose(line, d, lane)
      if (out.some((o) => dist(o, q) < 10) || dist(q, { x: 96.75, z: 154 }) < 17) continue
      out.push({
        ...q,
        line,
        d,
        lane,
        style: [1, 2, 0, 1, 2, 3, 1, 2][j],
        color: [6, 1, 2, 5, 0, 3, 1, 6][j],
        v: 7,
        max: 11 + rnd() * 5,
      })
    }
  }
  return out
}
export function game(s, toast = () => {}, save = () => {}) {
  const p = {
    x: 0,
    z: 0,
    h: 0,
    yaw: 0,
    v: 0,
    gas: false,
    gear: 1,
    rpm: 850,
    steer: 0,
    nitro: 1,
    boost: false,
    brake: false,
    lights: false,
    slip: 0,
    blink: 0,
    tilt: 0,
    roll: 0,
    lift: 0,
  }
  const traffic = makeTraffic()
  const g = {
    p,
    s,
    traffic,
    clock: 0,
    drift: null,
    weather: 1,
    camYaw: 0,
    camPitch: 0,
    look: 0,
    hit: 0,
    mark: null,
    gps: [],
    job: null,
    race: null,
    place: null,
    zone: 0,
    flash: 0,
    message: '',
    distance: 0,
  }
  Object.defineProperty(g, 'carId', { get: () => g.tour?.car ?? s.index })
  const current = () => g.tour?.vehicle ?? s.garage[s.index]
  const trips = tours(g)
  function award(k) {
    if (s.badges[k]) return ''
    s.badges[k] = true
    s.money += 200
    s.xp += 75
    return ' · ' + awards[k] + ' +200 ₡'
  }
  function pay(m, x, t, k) {
    s.money += m
    s.xp += x
    toast(t + '  +' + cash(m) + '  +' + x + ' XP' + (k == null ? '' : award(k)))
    save()
  }
  function spend(n) {
    if (s.money < n) {
      toast('Kredit kurang')
      return false
    }
    s.money -= n
    return true
  }
  function setPosition(point) {
    Object.assign(p, {
      x: point.x,
      z: point.z,
      h: point.h,
      yaw: point.yaw,
      v: 0,
      steer: 0,
      gear: 1,
      rpm: 850,
      boost: false,
      brake: false,
      tilt: 0,
      lift: 0,
      roll: 0,
      slip: 0,
      blink: 0,
    })
    resetChassis(p)
    p.gas = false
    g.camYaw = g.camPitch = g.look = 0
    g.hit = 0
    g.place = nearby()
    g.road = surface(p)
    g.zone = g.road?.edge.zone ?? 0
    g.lastPin = -1
  }
  function nearby() {
    return places.find((v) => dist(v, p) < 7.5)
  }
  function pin(q) {
    if (g.race || g.job || g.drift) {
      toast('Akhiri aktivitas untuk mengganti GPS')
      return false
    }
    g.mark = q
    g.gps = q ? route(p, q) : []
    g.lastPin = -1
    return true
  }
  function cancel() {
    g.drift = g.race = g.job = g.mark = null
    g.gps = []
    g.lastPin = -1
  }
  function tow() {
    cancel()
    setPosition(byId.garage)
    const a = current()
    a.fuel = Math.max(22, a.fuel)
    a.damage = Math.min(a.damage, 65)
    toast('Derek ke garasi · Bantuan darurat')
    save()
  }
  function service() {
    if (g.tour) return 'trips'
    const a = current(),
      v = nearby()
    if (Math.abs(p.v) > 1.1) return toast('Berhenti dulu')
    if (!v) return toast('Pilih tujuan di peta lalu berhenti di area bertanda')
    if (g.race || g.drift) return toast('Selesaikan aktivitas dulu')
    switch (v.kind) {
      case 'garage':
      case 'dealer':
        return v.kind
      case 'fuel':
      case 'shop': {
        const fuel = v.kind === 'fuel',
          n = Math.ceil(fuel ? (100 - a.fuel) * 1.5 : a.damage * 3)
        if (!n) return toast(fuel ? 'Tangki sudah penuh' : 'Mobil sudah prima')
        if (!spend(n)) return
        if (fuel) a.fuel = 100
        else a.damage = 0
        toast((fuel ? 'Tangki penuh' : 'Mobil diperbaiki') + '  −' + cash(n))
        break
      }
      case 'park': {
        const angle = Math.abs(Math.sin(p.yaw - v.yaw))
        if (dist(v, p) > 2.3 || angle > 0.25 || Math.abs(p.v) > 0.35)
          return toast('Sejajarkan mobil di tengah kotak dan berhenti')
        if (s.parked === v.id) return toast('Coba area parkir lain untuk hadiah berikutnya')
        s.parked = v.id
        p.v = 0
        pay(230, 55, 'Parkir pas', 3)
        break
      }
      case 'taxi': {
        if (!g.job) {
          if (!g.mark || g.mark === v) taxi(v)
          else toast('Hapus GPS untuk memulai taksi')
        }
        if (g.job && g.mark === v) {
          if (!g.job.on) {
            g.job.on = true
            g.mark = g.job.end
            g.gps = route(p, g.mark)
            g.lastPin = -1
            toast('Penumpang naik · ' + g.mark.name)
          } else {
            s.jobs++
            const fare = g.job.fare
            cancel()
            pay(fare, 140, 'Penumpang tiba', 2)
          }
        } else if (g.job) toast('Ikuti rute ke ' + g.mark.name)
        break
      }
    }
    save()
  }
  function taxi(v) {
    if (g.race || g.drift) return
    const stops = places.filter((o) => o.kind === 'taxi').sort((a, b) => dist(p, a) - dist(p, b))
    const start = v || stops[0]
    const targets = stops.filter((o) => o !== start)
    const end = targets[s.jobs % targets.length]
    g.job = { start, end, on: false, fare: 350 + Math.round(dist(start, end) * 0.5) }
    g.mark = start
    g.gps = route(p, start)
    g.lastPin = -1
  }
  function select(i) {
    if (!cars[i] || g.race || g.job || g.drift) return false
    const a = s.garage[i]
    if (!a.owned) {
      if (!spend(cars[i].cost)) return false
      a.owned = true
    }
    s.index = i
    p.gear = 1
    p.v = 0
    p.boost = false
    toast(cars[i].name + ' siap' + (s.garage.every((t) => t.owned) ? award(5) : ''))
    save()
    return true
  }
  function upgrade(k) {
    const a = current(),
      price = modPrices[a.upgrades[k]]
    if (!price || !spend(price)) return false
    a.upgrades[k]++
    save()
    return true
  }
  function startRace(i, duel) {
    const t = tracks[i]
    if (!t) return
    cancel()
    const gates = []
    t.parts.forEach((part) => {
      const n = Math.ceil(part.edge.len / 92)
      for (let j = 0; j < n; j++) gates.push(t.at(part.start + (part.edge.len * j) / n))
    })
    gates.push(t.at(0))
    // Starting grid 26 metres after the first junction.
    const start = t.at(26, -3.2)
    gates.shift()
    gates.push(start)
    g.race = {
      id: i,
      duel,
      t,
      time: 0,
      wait: 3,
      gates,
      k: 0,
      recording: [],
      ghost: null,
      rival: duel ? { ...t.at(26, 3), d: 0, v: 0 } : null,
    }
    setPosition(start)
    p.nitro = 1
    g.mark = gates[0]
    g.gps = [...t.line.slice(4), ...t.line.slice(0, 6)]
  }
  function races(dt) {
    const r = g.race
    if (!r) return
    r.time += dt
    // Sample at 5 Hz. Interpolate the best run using heading wraparound at north.
    const tape = r.recording
    if (tape.length < 20000 && tape.length / 4 <= r.time * 5)
      tape.push(
        Math.round(p.x * 10),
        Math.round(p.z * 10),
        Math.round(p.h * 10),
        Math.round(wrap(p.yaw, Math.PI * 2) * 1000)
      )
    const ghost = s.ghosts[r.id],
      frame = r.time * 5,
      k = Math.floor(frame) * 4
    if (!r.duel && k + 7 < ghost.length) {
      const tween = (j) => (ghost[k + j] + (ghost[k + j + 4] - ghost[k + j]) * (frame % 1)) * 0.1
      const a = ghost[k + 3] / 1000
      r.ghost = {
        x: tween(0),
        z: tween(1),
        h: tween(2),
        yaw: a + delta(a, ghost[k + 7] / 1000) * (frame % 1),
      }
    } else r.ghost = null
    if (r.rival) {
      const o = r.rival,
        angle = Math.abs(delta(o.yaw, r.t.at(o.d + 54).yaw))
      o.v += clamp((angle > 0.48 ? 11 : angle > 0.16 ? 16 : 26) - o.v, -dt * 15, dt * 7.9)
      o.d += o.v * dt
      Object.assign(o, r.t.at(o.d + 26, 3))
      if (o.d >= r.t.length) {
        cancel()
        toast('Rival finis lebih dulu · Coba lagi')
        return
      }
    }
    if (dist(p, g.mark) > 13.5) return
    if (++r.k < r.gates.length) {
      g.mark = r.gates[r.k]
      g.flash = 0.28
      return
    }
    cancel()
    const best = !s.records[r.id] || r.time < s.records[r.id]
    if (best) {
      s.records[r.id] = r.time
      s.ghosts[r.id] = r.time < 999 ? tape : []
    }
    const won = r.duel || r.time <= r.t.target
    pay(
      won ? 1150 : 375,
      won ? 240 : 100,
      (won ? 'Menang ' : 'Finis ') + timer(r.time) + (best ? ' · Rekor baru' : ''),
      won ? 1 : null
    )
  }
  function driftRun() {
    cancel()
    setPosition({ ...arena, z: 204, yaw: Math.PI / 2 })
    g.drift = { left: 90, score: 0, combo: 0, grace: 0, mult: 1 }
    p.nitro = 1
  }
  function scoreDrift(dt) {
    const d = g.drift
    if (!d) return
    d.left -= dt
    if (dist(p, arena) > arena.radius + 3) {
      cancel()
      toast('Keluar arena · Drift Rush berakhir')
      return
    }
    if (g.hit > 0) {
      d.grace = d.combo = 0
      d.mult = 1
    } else if (Math.abs(p.slip) > 0.19 && p.v > 7) {
      d.grace = 1.05
      d.combo += dt
      d.mult = Math.min(5, 1 + Math.floor(d.combo / 2.5))
      d.score += dt * Math.abs(p.slip) * p.v * d.mult * 5
    } else if ((d.grace -= dt) <= 0) {
      d.combo = 0
      d.mult = 1
    }
    if (d.left > 0) return
    const pts = Math.floor(d.score),
      best = pts > s.driftBest
    if (best) s.driftBest = pts
    cancel()
    if (pts < 50) {
      toast('Drift Rush · ' + pts + ' poin · Minimal 50')
      save()
      return
    }
    pay(
      Math.min(1800, 125 + Math.floor(pts * 0.45)),
      Math.min(300, 40 + Math.floor(pts / 12)),
      (best ? 'Rekor drift ' : 'Drift ') + pts,
      pts >= 1000 ? 6 : null
    )
  }
  function shift(k) {
    if (!s.manual) return
    if (((p.gear === 1 && k < 0) || (p.gear < 0 && k > 0)) && Math.abs(p.v) > 1.1)
      return toast('Berhenti untuk pindah arah')
    p.gear = clamp(p.gear + k, -1, 6)
    if (!p.gear) p.gear = k > 0 ? 1 : -1
  }
  function drive(dt, input) {
    const a = current(),
      car = cars[g.carId],
      u = a.upgrades
    let turn = input.x || 0,
      gas = input.gas,
      back = input.back
    if (s.manual && p.gear < 0) {
      const old = gas
      gas = back
      back = old
    }
    const wet = g.weather === 3
    const max = car.max + u[0] * 3
    const caps = [0, 0.24, 0.39, 0.55, 0.71, 0.86, 1]

    const dir = gas && !back ? 1 : back ? -1 : 0
    const sliding =
      !!input.stop && gas && !back && Math.abs(turn) > 0.12 && p.v > 6 && a.fuel > 0 && a.damage < 100
    const brake = (!!input.stop && !sliding) || (s.manual && input.back) || !!(dir && dir * p.v < -0.3)
    p.brake = brake || sliding
    const throttle = !!dir && !brake && a.fuel > 0 && a.damage < 100
    const v0 = p.v,
      gear0 = p.gear
    p.shiftTime = Math.max(0, p.shiftTime - dt)
    if (!s.manual) {
      if (p.v < -0.3 || (Math.abs(p.v) <= 0.3 && dir < 0)) p.gear = -1
      else if (p.gear === -1) p.gear = 1
      else if (p.gear < 6 && p.v > caps[p.gear] * max * 0.97) p.gear++
      else if (p.gear > 1 && p.v < caps[p.gear - 1] * max * 0.78) p.gear--
    }
    if (p.gear > gear0 && gear0 > 0) p.shiftTime = car.height > 1.4 ? 0.18 : 0.104
    const boost = input.boost && throttle && dir > 0 && p.nitro > 0
    p.boost = !!boost
    p.nitro = clamp(p.nitro + dt * (boost ? -1 / (3.5 + u[3] * 1.5) : input.boost ? 0 : 0.045), 0, 1)
    const limit = p.gear === -1 ? 12 : caps[p.gear] * (max + (boost ? 15 : 0))
    if (sliding) {
      p.v += (Math.min(limit, 19 + u[2]) - p.v) * (1 - Math.exp(-dt * 1.7))
    } else if (brake) {
      const decel = (input.stop ? 18 : 14 + u[1] * 2.6) * (wet ? 0.8 : 1)
      p.v -= Math.sign(p.v) * Math.min(Math.abs(p.v), decel * dt)
    } else if (throttle) {
      const power = (car.power + u[0] * 1.5) * (1 - a.damage * 0.005) * (wet ? 0.89 : 1)
      const torque = s.manual
        ? clamp(1.22 - Math.max(0, p.gear - 1) * 0.16 + Math.abs(p.v) / max, 0.35, 1)
        : 1
      p.v +=
        dt *
        dir *
        (dir < 0
          ? 6
          : (power * torque * (p.shiftTime ? 0.29 : 1) + (boost ? 10 : 0)) *
            (1 - 0.54 * Math.min(1, Math.abs(p.v) / max)))
    } else p.v -= Math.sign(p.v) * Math.min(Math.abs(p.v), dt * (1.3 + Math.abs(p.v) * 0.056))
    // Gravity acts along the road. The parking brake holds at rest.
    if (!brake && !sliding && Math.abs(p.v) > 0.4) p.v -= Math.sin(p.grade) * 9.81 * dt
    if (Math.abs(p.v) > limit) p.v = Math.sign(p.v) * Math.max(limit, Math.abs(p.v) - dt * 20)
    // Damped bicycle model. Grip changes on wet tarmac, under handbrake and with upgraded tyres.
    p.steer += (turn - p.steer) * (1 - Math.exp(-dt * (7 + u[2])))
    const grip = car.grip * (wet ? 0.87 : 1) * (1 + u[2] * 0.09)
    const rawRate =
      (p.steer * clamp(p.v / 6, -1, 1) * grip * (input.stop ? 2.55 : 1.88)) / (1 + Math.abs(p.v) * 0.028)
    const speed = Math.abs(p.v)
    const maxYaw = (grip * 16.4) / Math.max(5, speed)
    const yawRate = sliding ? rawRate * s.steerSense : clamp(rawRate * s.steerSense, -maxYaw, maxYaw)
    const yaw = p.yaw + yawRate * dt
    const load = clamp((speed - 10) / 22, 0, 1)
    const targetSlip = sliding ? p.steer * (wet ? 0.69 : 0.58) : p.steer * load * (wet ? 0.072 : 0.038)
    p.slip += (targetSlip - p.slip) * (1 - Math.exp(-dt * (sliding ? 5 : 3.7)))
    const next = move({ ...p, yaw: yaw - p.slip }, 0, p.v * dt)
    next.yaw = yaw
    let crash = 0,
      impactSide = 0
    // Sidewalks and forecourts are drivable. Curbs are a soft bump, not invisible walls.
    // Slow down on the pavement, but retain collision with actual traffic.
    const curbX = next.x,
      curbZ = next.z
    const curb = surface(next)
    const offroad = curb && curb.shoulder ? Math.max(0, curb.d - curb.limit + 0.94) : 0
    if (offroad > 0 && offroad < 3 && Math.abs(p.v) > 3) {
      p.v *= Math.max(0.88, 1 - dt * 0.6)
      p.rattle = Math.max(p.rattle, 0.12)
    }
    for (const o of traffic) {
      if (
        o.hidden ||
        Math.abs(next.h - o.h) > 2.5 ||
        Math.abs(next.x - o.x) > 6 ||
        Math.abs(next.z - o.z) > 6
      )
        continue
      for (const f of [-1.19, 0, 1.19])
        for (const k of [-1.13, 0, 1.13]) {
          const one = move(next, 0, f),
            two = move(o, 0, k),
            d = dist(one, two)
          if (d >= 1.92) continue
          const dx = (one.x - two.x) / (d || 1),
            dz = (one.z - two.z) / (d || 1)
          next.x += dx * (1.92 - d)
          next.z += dz * (1.92 - d)
          impactSide = -Math.sign(dx * Math.cos(yaw) + dz * Math.sin(yaw))
          crash = Math.max(crash, Math.abs(p.v - o.v * Math.cos(o.yaw - yaw)))
        }
    }
    if (crash > 1.8) {
      p.v *= crash > Math.abs(p.v) * 0.64 ? -0.13 : 0.78
      if (g.hit <= 0 && crash > 4) {
        a.impactSide = impactSide
        a.impactEnd = v0 < 0 ? 1 : -1
        a.damage = clamp(a.damage + crash * 0.55, 0, 100)
        g.hit = 0.65
      }
    }
    const road = crash > 0 || next.x !== curbX || next.z !== curbZ ? surface(next) : curb
    // A barrier stops the outward component. Keep steering & reverse usable on contact.
    if (!road || road.d > road.limit + road.shoulder) {
      const impact = Math.abs(p.v)
      if (impact > 4 && g.hit <= 0) {
        a.impactSide = Math.sign((road?.side ?? 0) * Math.cos((road?.yaw ?? yaw) - yaw))
        a.impactEnd = v0 < 0 ? 1 : -1
        a.damage = clamp(a.damage + impact * 0.5, 0, 100)
        g.hit = 0.65
      }
      p.yaw = next.yaw
      p.v = -p.v * 0.12
      return
    }
    const pavement = Math.max(0, road.d - road.limit)
    if (pavement > 0) p.v = clamp(p.v, -12, 22)
    const travel = dist(p, next)
    const slope = onRoad(road.edge, road.s + 2).h - onRoad(road.edge, road.s - 2).h
    const grade = Math.atan2(slope, 4) * Math.cos(road.yaw - yaw)
    p.rpm +=
      (Math.min(8100, 840 + (Math.abs(p.v) / limit) * 6590 + (throttle ? 440 : 0)) - p.rpm) *
      (1 - Math.exp(-12 * dt))
    chassisStep(p, g.carId, dt, travel, pavement, grade, (p.v - v0) / Math.max(0.001, dt), yawRate)
    Object.assign(p, next, { h: road.h })
    g.road = road
    g.zone = road.edge.zone
    if (g.tour) return
    s.distance += travel
    if (s.distance >= 500 && !s.badges[0]) {
      toast(award(0).slice(3))
      save()
    }
    s.zones[g.zone] = true
    if (s.zones.every(Boolean) && !s.badges[4]) {
      toast(award(4).slice(3))
      save()
    }
    a.fuel = Math.max(0, a.fuel - travel * (boost ? 0.005 : 0.0027))
  }
  function bots(dt) {
    for (const o of traffic) {
      const n = o.leg.stop,
        vert = Math.abs(Math.cos(o.yaw)) > 0.7
      const light = o.remain > 9 && o.remain < 46 && signals.includes(n) && !green(n, g.clock, vert)
      const reach = 7 + o.v * 1.55
      const dx = Math.sin(o.yaw),
        dz = -Math.cos(o.yaw)
      let cap = o.max
      // Keep a speed-dependent gap and compare velocities along our lane.
      function follow(t) {
        const x = t.x - o.x,
          z = t.z - o.z
        const gap = x * dx + z * dz
        if (gap <= 0 || gap > reach || Math.abs(x * dz - z * dx) > 2.07 || Math.abs(o.h - t.h) > 2.6) return
        const lead = (t.v || 0) * Math.cos(t.yaw - o.yaw)
        const safe = Math.max(0, gap - 5.65)
        cap = Math.min(cap, safe * 1.38, Math.sqrt(Math.max(0, lead) ** 2 + 9 * safe))
      }
      follow(p)
      for (const t of traffic)
        if (t !== o && !t.hidden && Math.abs(t.x - o.x) < reach + 1 && Math.abs(t.z - o.z) < reach + 1)
          follow(t)
      const bend = delta(o.yaw, o.line.at(o.d + 21).yaw)
      const turning = Math.abs(bend) > 0.4
      o.blink = turning && o.remain < 22 ? Math.sign(bend) : 0
      const speed = Math.min(cap, light ? clamp((o.remain - 16.8) * 0.97, 0, 14) : turning ? 7 : o.max)
      o.v += clamp(speed - o.v, -dt * (cap < 0.2 ? 17 : 7.4), dt * 3.6)
      o.d += o.v * dt
      const q = trafficPose(o.line, o.d, o.lane ?? -3.2)
      q.yaw = o.yaw + delta(o.yaw, q.yaw) * Math.min(1, dt * 10)
      if (o.v > 0.05) o.slope = Math.atan2(q.h - o.h, o.v * dt)
      o.brake = speed < 0.5 || o.v - speed > 0.35
      Object.assign(o, q)
      o.hidden = !!g.race && (o.leg.edge.zone !== 0 || g.race.t.parts.some((t) => t.edge === o.leg.edge))
    }
  }
  let signalHeading = 0,
    turned = false
  function signal(side) {
    p.blink = p.blink === side ? 0 : side
    signalHeading = p.yaw
    turned = false
  }
  let dark = null
  function lighting(reset = false) {
    const active = s.hour >= 18 || s.hour < 6.1 || g.weather === 3 || sheltered(g.road)
    if (s.autoLight && (reset || dark !== active)) p.lights = active
    dark = active
  }
  function tick(dt, i = {}) {
    g.clock += dt
    g.hit = Math.max(0, g.hit - dt)
    g.flash = Math.max(0, g.flash - dt)
    s.hour = localHour()
    g.weather = s.weather || [1, 2, 3, 2, 1, 1, 2, 1][Math.floor(s.hour / 3)]
    lighting()
    bots(dt)
    if (g.race?.wait > 0) {
      g.race.wait -= dt
      return
    }
    p.gas = !!i.gas
    drive(dt, i)
    if (p.blink && p.v > 0) {
      if (p.blink * delta(signalHeading, p.yaw) > Math.PI / 4) turned = true
      if (turned && Math.abs(p.steer) < 0.17) p.blink = 0
    }
    g.place = nearby()
    if (g.tour) g.updateTour(dt)
    scoreDrift(dt)
    races(dt)
    if (!g.race && g.mark && !g.job && dist(p, g.mark) < (g.mark.id ? 5 : 9)) {
      toast(g.tour ? 'Rute selesai · Lanjut bebas atau pilih rute lain' : 'Tujuan tercapai')
      g.mark = null
    }
    if (!g.race && g.clock >= g.lastPin) {
      g.gps = g.mark ? route({ ...p }, g.mark) : []
      g.lastPin = g.clock + 0.34
    }
    g.look = Math.max(0, g.look - dt)
    if (!g.look && Math.abs(p.v) > 1) g.camYaw *= Math.exp(-dt * 4.4)
  }
  setPosition(move(onRoad(links.C2C3, 94, true), -3.25))
  if (!s.cam) g.camYaw = 0.295
  return Object.assign(g, {
    ...trips,
    tick,
    signal,
    lighting,
    startRace,
    driftRun,
    shift,
    upgrade,
    select,
    current,
    service,
    cancel,
    taxi,
    pin,
    tow,
    setPosition,
  })
}
