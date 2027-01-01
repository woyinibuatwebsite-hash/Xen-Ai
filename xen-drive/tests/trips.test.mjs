import test from 'node:test'
import assert from 'node:assert/strict'
import { game, loadSave } from '../src/drive.js'
import { trips, sheltered } from '../src/trips.js'
import { links, dist, move, onRoad, byId } from '../src/network.js'

for (const [id, t] of trips.entries()) {
  test(t.title + ' · titik berangkat, kemudi, pinjaman, dan pemulihan', (ctx) => {
    ctx.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 5, 1, 13, 0, 0) })
    const g = game(
      loadSave({ weather: 2, cam: 1, hour: 9.75, garage: [{ damage: 13, fuel: 55 }], wheel: false })
    )
    const save = JSON.stringify(g.s),
      car = { ...g.p },
      traffic = g.traffic.map((o) => o.d)
    g.pin(byId.dealer)
    assert(g.startTour(id))
    assert.equal(g.carId, t.car)
    assert.equal(g.s.hour, 13)
    assert.equal(g.s.cam, t.cam)
    assert.equal(g.weather, t.weather)
    assert.equal(g.road.edge.id, t.road)
    assert(Math.abs(g.road.s - t.start) < 0.31)
    assert(g.traffic.every((o) => dist(o, g.p) > 10))
    if (t.pack) assert(g.traffic.filter((o) => dist(o, g.p) < 140).length >= 3)
    if (t.wheel) assert(g.s.wheel)
    const start = { ...g.p }
    for (let j = 0; j < 120; j++) g.tick(1 / 60, { gas: true })
    assert(g.p.v > 10)
    assert(dist(g.p, start) > 9)
    assert.equal(g.current().damage, 0)
    g.current().damage = 60
    assert.equal(JSON.stringify(g.saveData()), save)
    assert(g.endTour())
    assert.equal(g.carId, 0)
    assert.equal(g.p.x, car.x)
    assert.equal(g.p.z, car.z)
    assert.equal(g.mark, byId.dealer)
    assert.deepEqual(
      g.traffic.map((o) => o.d),
      traffic
    )
    assert.equal(JSON.stringify(g.s), save)
    assert.equal(g.current().damage, 13)
    assert(!g.endTour())
  })
}
test('Ganti dan ulang rute tidak menumpuk kendaraan atau menyimpan pinjaman', () => {
  const g = game(loadSave())
  const n = g.traffic.length
  for (let k = 0; k < 24; k++) {
    assert(g.startTour(k % 6))
    assert(g.traffic.length <= n + 11)
    g.s.volume = 78
    g.tick(0.01, { gas: true })
  }
  g.endTour()
  assert.equal(g.traffic.length, n)
  assert.equal(g.s.volume, 78)
  assert.equal(g.s.index, 0)
  assert(!g.s.garage[4].owned)
  assert(!g.startTour(-1))
  g.startRace(0, true)
  assert(!g.startTour(0))
  assert(g.race)
})
test('Drift Lentera memberi skor terpisah dari rekor arena', () => {
  const g = game(loadSave())
  g.startTour(3)
  for (let i = 0; i < 154; i++) g.tick(1 / 60, { gas: true, x: i > 110 ? 1 : 0, stop: i > 110 })
  assert(g.tour.points > 15)
  assert.equal(g.s.driftBest, 0)
  assert(g.endTour())
  assert.equal(g.tour, null)
})
test('Kedua terowongan punya atap, lampu otomatis dan jalan keluar', (ctx) => {
  ctx.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 5, 1, 14, 0, 0) })
  for (const [edge, mid, exit] of [
    ['D0J', 293, 449],
    ['KA0', 214, 570],
  ]) {
    const g = game(loadSave({ hour: 14, weather: 1 }))
    for (const s of [mid, exit]) {
      g.setPosition(move(onRoad(links[edge], s), -3.25))
      g.lighting(true)
      assert.equal(sheltered(g.road), s === mid)
      assert.equal(g.p.lights, s === mid)
    }
  }
})
