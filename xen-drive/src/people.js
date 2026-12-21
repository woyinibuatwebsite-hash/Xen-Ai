import { Geo, group, plain, shadow } from './geo.js'
import { edges, places, move, onRoad, dist, rng } from './network.js'

// Sidewalks are independent of the vehicle lanes. Split walking paths at service bays.
export function pedestrians(scene) {
  const rnd = rng(9861),
    paths = [],
    people = []
  for (const edge of edges) {
    if (edge.zone === 1 || edge.zone === 2 || edge.samples.some((q) => q.h !== 0)) continue
    for (const side of [-1, 1]) {
      const service = places.find((a) => a.edge === edge && a.side === side)
      const sections = service
        ? [
            [22, service.s - 30],
            [service.s + 30, edge.len - 22],
          ]
        : [[22, edge.len - 22]]
      for (const [a, b] of sections)
        if (b - a > 20)
          for (let i = 0; i < (b - a) / 90; i++) {
            paths.push({
              edge,
              a,
              b,
              side,
              phase: rnd() * 2,
              speed: 1.08 + rnd() * 0.57,
              lane: edge.width + 1.07 + rnd() * 1.84,
            })
          }
    }
  }
  function model(i) {
    const root = group(scene),
      b = new Geo(),
      sleeves = [0xaa4d43, 0xe3e6f4, 0x427b85, 0xc79346, 0x4a548e]
    const skin = [0xc48c64, 0x915736, 0xf4b38f, 0xe4a279][i % 4],
      shirt = sleeves[i % 5],
      pants = i % 2 ? 0x253041 : 0x342d42
    b.pipe([0, 0.88, 0], [0, 1.38, 0], 0.18, 0.228, shirt, plain, 8)
    b.pipe([0, 1.36, 0], [0, 1.54, 0], 0.091, 0.081, skin)
    b.pipe([0, 1.46, 0], [0, 1.7, 0], 0.103, 0.135, skin, plain, 8)
    b.pipe([0, 1.65, 0.012], [0, 1.76, 0.011], 0.149, 0.094, 0x272025)
    b.floor(0, 0.04, 0, 1.13, 1.05, 0xffffff, shadow)
    b.build(root)
    let legs = [],
      arms = []
    for (const s of [-1, 1]) {
      let l = group(root, s * 0.092, 0.88, 0)
      b.pipe([0, 0, 0], [0, -0.46, 0.016], 0.105, 0.074, pants)
      b.pipe([0, -0.45, 0.016], [0, -0.823, 0.045], 0.075, 0.054, pants)
      b.box(0, -0.828, -0.011, 0.13, 0.105, 0.253, 0x201f2a)
      b.build(l)
      legs.push(l)
      let a = group(root, s * 0.217, 1.34, 0)
      b.pipe([0, 0.014, 0], [s * 0.038, -0.25, 0.003], 0.079, 0.069, shirt)
      b.pipe([s * 0.038, -0.25, 0.003], [s * 0.041, -0.62, -0.094], 0.069, 0.044, skin)
      b.build(a)
      arms.push(a)
    }
    root.scale.setScalar(0.94 + (i % 4) * 0.028)
    return { root, legs, arms }
  }
  return (g) => {
    const cutoff = [54, 87, 120][g.s.quality]
    let count = 0
    function place(q, angle, walk, y) {
      if (dist(q, g.p) > cutoff) return
      const t = people[count] ?? (people[count] = model(count))
      count++
      t.root.visible = true
      t.root.position.set(q.x, q.h + y, q.z)
      t.root.rotation.y = -angle
      t.legs[0].rotation.x = t.arms[1].rotation.x = walk
      t.legs[1].rotation.x = t.arms[0].rotation.x = -walk
    }
    for (let o of places)
      if (o.kind === 'taxi' && !(g.job?.on && g.job.start === o)) {
        place(move(o, o.side * 7.94), o.yaw - (o.side * Math.PI) / 2, 0, 0.09)
      }
    for (let a of paths) {
      const span = a.b - a.a,
        u = (a.phase + (g.clock * a.speed) / span) % 2
      const q = onRoad(a.edge, a.a + span * (1 - Math.abs(1 - u)))
      if (dist(q, g.p) > cutoff + 15) continue
      place(
        move(q, a.lane * a.side),
        q.yaw + (u > 1 ? Math.PI : 0),
        0.42 * Math.sin(5 * g.clock * a.speed + a.phase * 10),
        0.13,
      )
    }
    for (let j = count; j < people.length; j++) people[j].root.visible = false
  }
}
