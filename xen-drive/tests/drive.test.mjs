import test from 'node:test'
import assert from 'node:assert/strict'
import { game, loadSave, tracks, level } from '../src/drive.js'
import {
  nodes,
  edges,
  places,
  byId,
  signals,
  green,
  total,
  route,
  onRoad,
  links,
  surface,
  nearest,
  dist,
  delta,
  dir,
  clamp,
  move,
} from '../src/network.js'
function setup(opts = {}, traffic = false) {
  const g = game(loadSave(opts))
  if (!traffic) g.traffic.length = 0
  return g
}
function run(g, frames, input) {
  for (let i = 0; i < frames; i++) g.tick(1 / 60, input)
}

test('49 ruas terhubung dan ketinggian menyambung di setiap simpang', () => {
  const seen = new Set(['A0'])
  for (const id of seen) for (const n of nodes[id].links) seen.add(n.to)
  assert.equal(seen.size, Object.keys(nodes).length)
  assert.equal(edges.length, 49)
  for (const e of edges) {
    for (const [id, q] of [
      [e.a, e.samples[0]],
      [e.b, e.samples.at(-1)],
    ]) {
      assert.ok(dist(nodes[id], q) < 0.001)
      assert.equal(nodes[id].h, q.h)
    }
    for (const q of e.samples) assert.ok(nearest(q, true).d < 0.01)
  }
})
test('240 rute GPS dan semua kantong layanan dapat dicapai', () => {
  let count = 0
  for (const a of places) {
    for (let j = 0; j <= 14; j++) {
      const q = surface(move(a, -a.side * j))
      assert.ok(q && q.d < q.limit - 1)
    }
    for (const b of places)
      if (a !== b) {
        const line = route(a, b)
        assert.ok(total(line) >= dist(a, b) - 0.01)
        for (const [i, q] of line.entries()) {
          const road = surface(q)
          assert.ok(road && road.d <= road.limit)
          if (i) assert.ok(dist(line[i - 1], q) < 17)
        }
        count++
      }
  }
  assert.equal(count, 240)
})
test('gas, putaran mesin, rem tangan, kemudi, mundur dan nitro', () => {
  const g = setup(),
    p = g.p
  run(g, 80, { gas: true })
  assert.ok(p.v > 10 && p.rpm > 3000 && p.z < 154 && g.current().fuel < 100)
  run(g, 12, { gas: true, boost: true, x: 1 })
  assert.ok(p.steer > 0 && p.x > 96.75 && p.nitro < 1 && p.boost)
  run(g, 120, { stop: true })
  assert.equal(p.v, 0)
  run(g, 30, { back: true })
  assert.ok(p.gear === -1 && p.v < 0)
})
test('gigi manual dan penolakan mundur saat bergerak maju', () => {
  const g = setup({ manual: true })
  run(g, 45, { gas: true })
  g.shift(-1)
  assert.equal(g.p.gear, 1)
  g.shift(1)
  assert.equal(g.p.gear, 2)
  g.shift(-1)
  run(g, 90, { back: true })
  g.shift(-1)
  run(g, 40, { gas: true })
  assert.ok(g.p.v < 0 && g.p.gear < 0)
  run(g, 50, { back: true })
  assert.equal(g.p.v, 0)
})
test('Trotoar dua sisi dapat dilalui dan mobil dapat kembali ke jalan', () => {
  for (const side of [-1, 1]) {
    const g = setup()
    const point = onRoad(links.C2C3, 94)
    g.setPosition(move(point, side * 8))
    g.p.yaw = point.yaw + (side * Math.PI) / 2
    g.p.v = 12
    run(g, 26, { gas: true })
    const road = surface(g.p)
    assert.ok(road.d > road.limit + 1 && g.p.v > 0)
    assert.equal(g.current().damage, 0)
    g.p.yaw += Math.PI
    run(g, 32, { gas: true })
    assert.ok(surface(g.p).d < road.limit)
  }
})
test('Pembatas tol menghentikan mobil dan menimbulkan kerusakan', () => {
  const g = setup()
  const point = onRoad(links.JK, 255)
  g.setPosition(point)
  g.p.yaw = point.yaw + Math.PI / 2
  g.p.v = 26
  run(g, 50, { gas: true })
  const road = surface(g.p)
  assert.ok(g.current().damage > 0 && road.d < road.limit && Math.abs(g.p.v) < 8)
})
test('tabrakan dengan kendaraan lalu lintas', () => {
  const g = setup({}, true)
  const o = g.traffic[0]
  g.traffic.splice(1)
  Object.assign(o, { ...o.line.at(128, -3.2), d: 128, max: 0 })
  g.setPosition(move(o, 0, -12))
  g.p.v = 23
  run(g, 36, {})
  assert.ok(g.current().damage > 0)
  assert.ok(dist(g.p, o) > 3.9)
})
test('lampu dua arah tidak sama-sama hijau dan NPC berhenti saat merah', () => {
  for (let n of signals) for (let t = 0; t < 22; t++) assert.ok(!green(n, t, true) || !green(n, t, false))
  const g = setup({}, true),
    bot = g.traffic[0],
    stop = bot.line.parts[0].stop
  g.traffic.splice(1)
  bot.d = bot.line.parts[0].end - 16
  Object.assign(bot, bot.line.at(bot.d, -3.2))
  g.clock = 11 - stop.x * 0.02 - stop.z * 0.034
  run(g, 240, {})
  assert.ok(bot.remain > 12 && bot.v < 0.1)
  run(g, 600, {})
  assert.ok(bot.v > 2)
})
function setClock(t, hour) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 5, 1, hour, 0, 0) })
}
test('jam perangkat, cuaca otomatis dan traksi hujan', (t) => {
  setClock(t, 6)
  const dry = setup({ weather: 1 }),
    wet = setup({ weather: 3 }),
    auto = setup({ hour: 5.99 })
  run(dry, 70, { gas: true })
  run(wet, 70, { gas: true })
  assert.ok(dry.p.v > wet.p.v)
  run(auto, 45, {})
  assert.equal(auto.weather, 3)
  t.mock.timers.tick(18 * 3600 * 1000)
  run(auto, 10, {})
  assert.ok(auto.s.hour < 0.1)
})
test('taksi, parkir, fasilitas, dana, garasi, upgrade dan pemulihan simpanan', () => {
  const g = setup(),
    s = g.s
  assert.ok(g.select(1))
  assert.equal(s.money, 300)
  assert.equal(g.select(3), false)
  g.taxi()
  assert.ok(g.job && g.mark)
  g.setPosition(g.mark)
  g.service()
  assert.ok(g.job.on)
  g.setPosition(g.mark)
  g.service()
  assert.equal(s.jobs, 1)
  assert.equal(g.job, null)
  g.setPosition(byId.park)
  g.service()
  let amount = s.money
  g.service()
  assert.equal(s.money, amount)
  assert.ok(s.badges[2] && s.badges[3] && level(s) > 1)
  assert.ok(g.upgrade(1))
  g.current().color = 4
  g.current().rim = 2
  g.current().wing = true
  g.current().damage = 40
  g.setPosition(byId.shop)
  g.service()
  assert.equal(g.current().damage, 0)
  g.current().fuel = 10
  g.setPosition(byId.fuel)
  g.service()
  assert.equal(g.current().fuel, 100)
  const restored = loadSave(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(restored, s)
  assert.equal(loadSave({ index: 3, garage: [], money: -1 }).index, 0)
})
test('derek bisa dipakai setelah bahan bakar dan kredit habis', () => {
  const g = setup({ money: 0 })
  Object.assign(g.current(), { damage: 100, fuel: 0 })
  g.tow()
  assert.equal(g.place, byId.garage)
  assert.ok(g.current().fuel > 0 && g.current().damage < 100)
})
test('kejar waktu gagal tetap mencatat waktu dan NPC dapat menang', () => {
  const g = setup()
  g.startRace(0, false)
  g.race.wait = 0
  g.race.time = 130
  while (g.race) {
    const k = g.race.k
    g.setPosition(g.mark)
    g.tick(1 / 60)
    if (g.race) assert.equal(g.race.k, k + 1)
  }
  assert.ok(g.s.records[0] > 130 && !g.s.badges[1])
  g.startRace(0, true)
  run(g, 60 * 160, {})
  assert.equal(g.race, null)
  assert.ok(!g.s.badges[1])
})
// Drive through every gate with simulated inputs and physical steering. No teleporting.
for (const [i, t] of tracks.entries())
  test('tes kemudi melawan NPC · ' + t.title, () => {
    const g = setup({ weather: 1 }, true),
      p = g.p
    g.startRace(i, true)
    let aim = 26
    for (let k = 0; k < t.target * 60 + 600 && g.race; k++) {
      let d = Infinity,
        a = aim
      for (let j = -3; j <= 8; j++) {
        const dd = dist(p, t.at(aim + j))
        if (dd < d) {
          d = dd
          a = aim + j
        }
      }
      aim = a
      const speed = Math.abs(p.v)
      const target = t.at(aim + Math.max(7, speed * 0.61))
      const e = delta(p.yaw, dir(p, target))
      const turn = Math.max(...[7, 15, 25, 37, 51, 67].map((n) => Math.abs(delta(p.yaw, t.at(aim + n).yaw))))
      const lim = turn > 0.98 ? 11 : turn > 0.6 ? 17 : turn > 0.28 ? 24 : 40
      g.tick(1 / 60, { gas: speed < lim, stop: speed > lim + 2, x: clamp(e * 3.2, -1, 1) })
    }
    assert.ok(g.s.records[i] > 0 && g.s.records[i] < t.target)
    assert.equal(g.current().damage, 0)
    assert.equal(g.race, null)
    assert.equal(g.s.badges[1], true)
    const again = setup(JSON.parse(JSON.stringify(g.s)))
    assert.ok(again.s.ghosts[i].length > 200)
    again.startRace(i, false)
    run(again, 240, { gas: true })
    const ghost = again.race.ghost
    assert.ok(ghost && surface(ghost).d < 15)
    const start = { ...ghost }
    run(again, 60, { gas: true })
    assert.ok(dist(again.race.ghost, start) > 3)
    again.startRace(i, true)
    run(again, 240, {})
    assert.ok(again.race.rival && !again.race.ghost)
  })

import { nextTurn } from '../src/map.js'
test('GPS memberi tanda ke kiri 94 m sebelum simpang, tujuan di belakang dan arah kanan', () => {
  const g = setup()
  g.pin(byId.mall)
  let cue = nextTurn(g)
  assert.equal(cue.turn, 'left')
  assert.match(cue.text, /94 m/)
  g.pin(byId.garage)
  assert.equal(nextTurn(g).turn, 'back')
  g.pin(byId.shop)
  assert.equal(nextTurn(g).turn, 'right')
  g.setPosition(move(onRoad(links.C2C3, 28, true), -3))
  g.pin(byId.mall)
  assert.equal(nextTurn(g).soon, true)
})
test('sein mati saat kemudi lurus setelah berbelok searah', () => {
  const g = setup()
  g.signal(1)
  g.p.v = 4
  g.p.yaw -= 1
  g.tick(1 / 60)
  assert.equal(g.p.blink, 1)
  g.p.yaw += 2
  g.p.steer = 0.6
  g.tick(1 / 60)
  assert.equal(g.p.blink, 1)
  run(g, 25, {})
  assert.equal(g.p.blink, 0)
  g.signal(-1)
  g.signal(-1)
  assert.equal(g.p.blink, 0)
})

test('Drift Rush memberi kombo, rekor, kredit dan XP setelah 90 detik', () => {
  const g = setup(),
    before = g.s.money
  g.driftRun()
  run(g, 89, { gas: true })
  const drift = { gas: true, x: 1, stop: true }
  run(g, 750, drift)
  assert.equal(g.drift.mult, 5)
  run(g, 4563, drift)
  assert.equal(g.drift, null)
  assert.ok(g.s.driftBest > 1000 && g.s.badges[6] && g.s.money > before && g.s.xp > 0)
  const again = setup(JSON.parse(JSON.stringify(g.s)))
  assert.equal(again.s.driftBest, g.s.driftBest)
  again.driftRun()
  run(again, 5402, {})
  assert.equal(again.s.money, g.s.money)
  assert.equal(again.s.driftBest, g.s.driftBest)
})
test('penyimpanan 1.0 mempertahankan garasi dan rekor saat daftar bertambah', () => {
  const state = loadSave({
    money: 2300,
    index: 1,
    garage: [{}, { owned: true, upgrades: [2, 1, 2, 3], color: 4 }, {}, {}],
    records: [85, 92, 350],
    badges: [true, true],
    zones: [true, true, true, true, true],
  })
  assert.deepEqual(state.records, [85, 92, 350, 0])
  assert.equal(state.garage.length, 6)
  assert.equal(state.money, 2300)
  assert.equal(state.index, 1)
  assert.deepEqual(state.garage[1].upgrades, [2, 1, 2, 3])
  assert.equal(state.garage[1].neon, 0)
  assert.equal(state.zones[5], false)
  assert.ok(state.badges[1] && !state.badges[6])
  assert.deepEqual(loadSave({ ghosts: [[null, 5, 6, 7]] }).ghosts[0], [])
})
test('lampu otomatis merespons malam, hujan dan terowongan', (t) => {
  setClock(t, 13)
  const g = setup({ hour: 13, weather: 1 })
  run(g, 2, {})
  assert.equal(g.p.lights, false)
  t.mock.timers.tick(7 * 3600 * 1000)
  run(g, 2, {})
  assert.equal(g.p.lights, true)
  t.mock.timers.tick(15 * 3600 * 1000)
  run(g, 2, {})
  assert.equal(g.p.lights, false)
  g.s.weather = 3
  run(g, 2, {})
  assert.equal(g.p.lights, true)
  g.s.weather = 1
  run(g, 2, {})
  assert.equal(g.p.lights, false)
  g.setPosition(onRoad(links.KA0, 260))
  run(g, 2, {})
  assert.equal(g.p.lights, true)
  g.s.autoLight = false
  g.setPosition(byId.garage)
  run(g, 2, {})
  assert.equal(g.p.lights, true)
})
