import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../src/three.js'
import { Panels, subdivide } from '../src/surface.js'

test('Permukaan terbuka menjaga sudut dan bidang datar setelah dua subdivisi', () => {
  const quad = [
    [
      [0, 0, 0],
      [1, 0, 0],
    ],
    [
      [0, 0, 1],
      [1, 0, 1],
    ],
  ]
  const result = subdivide(quad, 2)
  assert.equal(result.length, 5)
  assert.equal(result[0].length, 5)
  assert.deepEqual(result[0][0], quad[0][0])
  assert.deepEqual(result[4][4], quad[1][1])
  assert.deepEqual(result[2][2], [0.5, 0, 0.5])
  assert.equal(quad.length, 2)
})
test('Kisi tertutup merapat di sambungan tanpa mengulang titik', () => {
  const rings = [0, 1].map((y) => [
    [0, y, 1],
    [1, y, 0],
    [0, y, -1],
    [-1, y, 0],
  ])
  const m = new T.MeshStandardMaterial(),
    b = new Panels(),
    root = new T.Group()
  const smooth = b.grid(m, rings, 2, true)
  assert.equal(smooth[0].length, 16)
  b.build(root)
  const geo = root.children[0].geometry
  assert.equal(geo.index.count, 16 * 4 * 6)
  assert.ok(geo.attributes.normal.array.every(Number.isFinite))
  assert.ok([...geo.index.array].every((i) => i < geo.attributes.position.count))
  assert.ok(Math.abs(geo.attributes.normal.getZ(0)) > 0.99)
})
test('Panel logam digabung per material dan memakai lapisan clearcoat fisik', () => {
  const m = new T.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.085 })
  const b = new Panels(),
    root = new T.Group()
  for (const s of [-1, 1])
    b.tube(
      m,
      [
        [s, 0, 0],
        [s, 0.1, 1],
        [s, 0.45, 1.4],
      ],
      0.016,
      8,
    )
  b.build(root)
  assert.equal(root.children.length, 1)
  const geo = root.children[0].geometry
  assert.equal(geo.attributes.position.count, 48)
  assert.equal(geo.attributes.color.count, 48)
  assert.equal(root.children[0].material.clearcoat, 1)
  assert.ok(geo.attributes.normal.array.every(Number.isFinite))
})
