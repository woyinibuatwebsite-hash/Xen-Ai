import test from 'node:test'
import assert from 'node:assert/strict'
import { game, loadSave, drives } from '../src/drive.js'
import { receiveCar, movePeers, sampleCar } from '../src/convoy.js'
import { trafficPose, resetChassis, chassisStep } from '../src/suspension.js'
import { delta, dist } from '../src/network.js'
test('Suspensi memisahkan goyangan kabin, permukaan ban dan kemiringan jalan', () => {
  const run = (id) => {
    const p = { v: 17, roll: 0, lift: 0, steer: 0.75 }
    resetChassis(p)
    for (let i = 0; i < 55; i++) chassisStep(p, id, 1 / 60, 0.28, 0, 0.15, 6, 0.6)
    assert(Math.abs(p.grade - 0.15) < 0.001)
    assert(p.tilt > p.grade && p.roll > 0)
    return p
  }
  const suv = run(2),
    sport = run(3)
  assert(suv.roll > sport.roll && suv.pitch > sport.pitch)
  for (let j = 0; j < 120; j++) chassisStep(suv, 2, 1 / 60, 0, 0, 0, 0, 0)
  assert(Math.abs(suv.tilt) + Math.abs(suv.roll) < 0.0001)
})
test('Arus bot tetap di lajur saat lewati tikungan dan sambungan rute', () => {
  for (const line of drives)
    for (const leg of line.parts)
      for (const lane of [-3.2, -6.72]) {
        for (const offset of [-12, 0, 12]) {
          const d = leg.end + offset
          const a = trafficPose(line, d - 0.002, lane),
            b = trafficPose(line, d + 0.002, lane)
          assert(dist(a, b) < 0.11, leg.edge.id + ' ' + dist(a, b))
          assert(Math.abs(delta(a.yaw, b.yaw)) < 0.22)
        }
      }
})
test('Mobil teman berinterpolasi melintasi utara, pindah jauh langsung dan hilang saat putus', () => {
  const g = game(loadSave()),
    peers = new Map(),
    a = { ...sampleCar(g, 'b', 1), yaw: Math.PI - 0.1 }
  receiveCar(peers, 'a', a, 100)
  receiveCar(peers, 'a', { ...a, seq: 2, x: a.x + 6, yaw: -Math.PI + 0.1, brake: true, blink: 1 }, 210)
  movePeers(peers, 265)
  const q = peers.get('b')
  assert.equal(q.x, a.x + 3)
  assert(Math.abs(Math.abs(q.yaw) - Math.PI) < 0.001)
  assert(q.brake && q.blink === 1)
  receiveCar(peers, 'a', a, 280)
  movePeers(peers, 325)
  assert.equal(q.x, a.x + 6)
  receiveCar(peers, 'a', { ...a, seq: 3, x: 500 }, 340)
  assert.equal(peers.get('b').x, 500)
  movePeers(peers, 13000)
  assert.equal(peers.size, 0)
})
test('Pesan lama tanpa nomor urut tetap kompatibel, data rusak diabaikan', () => {
  const peers = new Map(),
    pose = { id: 'a', x: 10, z: 30, h: 24, yaw: 0, color: 5, style: 2 }
  for (const q of [
    pose,
    { ...pose, id: 'other', x: NaN },
    { ...pose, id: 'b', h: Infinity },
    { ...pose, id: 32 },
    null,
  ])
    receiveCar(peers, 'a', q, 100)
  assert.equal(peers.size, 0)
  receiveCar(peers, 'other', pose, 90)
  receiveCar(peers, 'other', { ...pose, x: 12, style: 1.7, color: 9 }, 200)
  movePeers(peers, 320)
  const p = peers.get('a')
  assert.equal(p.x, 12)
  assert.equal(p.style, 0)
  assert.equal(p.color, 0)
})
test('Rute, menu dan simpanan tidak mengganti jam perangkat', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 31, 23, 59, 58) })
  const g = game(loadSave({ hour: 10 }))
  for (let i = 0; i < 6; i++) {
    assert(g.startTour(i))
    assert(g.s.hour > 23)
  }
  t.mock.timers.tick(3000)
  g.tick(1 / 60)
  g.endTour()
  assert(g.s.hour < 0.001)
  assert.equal(g.saveData().hour, g.s.hour)
})
