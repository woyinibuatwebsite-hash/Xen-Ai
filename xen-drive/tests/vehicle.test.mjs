import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../src/three.js'
import { cars, loadSave } from '../src/drive.js'

// The mesh builders only need the canvas API to create their shared textures.
// Keep GPU and pixel tests in the browser. These tests cover the 3D data.
const context = {
  createRadialGradient: () => ({ addColorStop() {} }),
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  putImageData() {},
  beginPath() {},
  moveTo() {},
  lineTo() {},
  stroke() {},
  clearRect() {},
  fillRect() {},
  strokeRect() {},
  fillText() {},
}
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { vehicle } = await import('../src/motor.js')
const { dimensions } = await import('../src/coachwork.js')
delete globalThis.document
const rest = {
  x: 0,
  z: 0,
  h: 0,
  tilt: 0,
  yaw: 0,
  v: 0,
  steer: 0,
  lift: 0,
  roll: 0,
  brake: false,
  boost: false,
  lights: false,
  blink: 0,
}

function inspect(root) {
  let triangles = 0
  root.traverse((obj) => {
    if (!obj.isMesh) return
    const g = obj.geometry
    assert.ok(g.attributes.position.array.every(Number.isFinite))
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    assert.equal(g.attributes.color.count, g.attributes.position.count)
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    triangles += g.index.count / 3
  })
  return triangles
}
function lampCount(root) {
  let n = 0
  root.traverseVisible((item) => {
    if (item.material?.userData.lamp) n++
  })
  return n
}
const save = loadSave()
for (const [i, car] of cars.entries()) {
  test(car.name + ' memiliki empat roda, batas geometri valid dan lampu yang merespons kontrol', () => {
    const scene = new T.Scene()
    const opts = { ...save.garage[i], rim: i % 3, wing: true }
    const spec = dimensions(i)
    const local = vehicle(scene, i, opts, true)
    const traffic = vehicle(scene, i, opts, false)
    const detail = inspect(local.root)
    assert.ok(detail < 150000, String(detail))
    assert.ok(inspect(traffic.root) < detail / 4)
    assert.equal(local.coat.clearcoat, 1)
    assert.ok(local.windows.transparent)
    local.update(rest, 0, 0)
    const wheels = local.root.children.filter((o) => o.position.y === spec.r)
    assert.equal(wheels.length, 4)
    assert.ok(spec.arch * spec.length > spec.r)
    assert.equal(wheels.filter((o) => o.position.z === spec.front * spec.length).length, 2)
    assert.equal(wheels.filter((o) => o.position.z === spec.rear * spec.length).length, 2)
    const lamps = lampCount(local.root)
    local.update(
      { ...rest, v: 12, steer: 0.6, brake: true, lights: true, blink: -1, boost: true },
      0.016,
      0.14
    )
    const active = lampCount(local.root)
    assert.ok(active >= lamps + 3)
    for (const wheel of wheels) {
      assert.equal(wheel.rotation.y !== 0, wheel.position.z < 0)
      assert.ok(wheel.children[0].rotation.x < 0)
    }
    local.update({ ...rest, brake: true, lights: true, blink: -1 }, 0, 0.76)
    assert.equal(lampCount(local.root), active - 1)
    local.update(rest, 0, 1)
    assert.equal(lampCount(local.root), lamps)
  })
}
test('Setiap model memiliki profil bodi berbeda dan pemasangan sayap bersifat opsional', () => {
  const profiles = cars.map((_, i) => {
    const { front, rear, start, finish, rw, roof, tail } = dimensions(i)
    return [front, rear, start, finish, rw, roof, tail].join('/')
  })
  assert.equal(new Set(profiles).size, cars.length)
  const scene = new T.Scene()
  const count = (wing) => inspect(vehicle(scene, 0, { ...save.garage[0], wing }, true).root)
  assert.ok(count(true) > count(false))
})

test('Penyok saat benturan dapat dipulihkan tanpa mengubah bentuk awal panel', () => {
  const model = vehicle(new T.Scene(), 0, save.garage[0], true)
  let skin
  model.root.traverse((o) => {
    if (o.material === model.coat) skin = o.geometry
  })
  const xyz = skin.attributes.position.array
  const before = xyz.slice()
  model.damage(64, -1, 1)
  assert(xyz.some((v, i) => Math.abs(v - before[i]) > 0.01))
  assert(xyz.every(Number.isFinite))
  model.damage(0, 1, 0)
  assert.deepEqual(xyz, before)
})
