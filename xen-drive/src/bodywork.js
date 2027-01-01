import { tau } from './geo.js'
import { satin, alloy } from './coachwork.js'
import { clamp } from './network.js'

// One smoothed surface of revolution per helmet band. Kept in the car's
// existing opaque batches so it casts a shadow behind the windshield.
export function driver(b, c) {
  const top = c.h - 0.071,
    x = 0.393,
    z = c.exotic ? 0.014 : 0.064
  const size = Math.min(1, (c.h - c.hood) / 0.428)
  const stripe = 0xb6b8bc,
    suit = 0x232937
  function ring(y, rx, rz, offset = 0) {
    return Array.from({ length: 16 }, (_, i) => [
      x + Math.cos((i * tau) / 16) * rx,
      top + y * size,
      z + offset + Math.sin((i * tau) / 16) * rz,
    ])
  }
  b.grid(
    satin,
    [
      ring(-0.28, 0.085, 0.084),
      ring(-0.32, 0.175, 0.12),
      ring(-0.38, 0.214, 0.134),
      ring(-0.53, 0.196, 0.134),
      ring(-0.72, 0.143, 0.114),
    ],
    1,
    true,
    false,
    suit
  )
  b.grid(
    satin,
    [
      ring(-0.307, 0.103, 0.11),
      ring(-0.283, 0.125, 0.119, -0.008),
      ring(-0.238, 0.124, 0.16, -0.028),
      ring(-0.124, 0.139, 0.167, -0.009),
      ring(-0.046, 0.12, 0.129),
      ring(0.001, 0.082, 0.097),
      ring(0.006, 0.001, 0.001),
    ],
    1,
    true,
    false,
    0xc4c9ce
  )
  const visor = [-0.195, -0.178, -0.114, -0.093].map((y, i) =>
    Array.from({ length: 14 }, (_, j) => {
      const a = -1.47 + j * 0.226
      return [
        x + 0.141 * Math.sin(a),
        top + (y + 0.016 * a * a) * size,
        z - 0.012 - [0.191, 0.189, 0.181, 0.175][i] * Math.cos(a),
      ]
    })
  )
  b.grid(alloy, visor, 1, false, false, 0x233246)
  b.tube(satin, visor[3], 0.008, 6, 0x101118)
  b.tube(satin, visor[0], 0.006, 6, 0x141a23)
  for (const s of [-1, 1]) {
    const shoulder = [x + 0.164 * s, top - 0.365 * size, z]
    const elbow = [x + 0.23 * s, c.hood - 0.093, -0.116]
    const wrist = [x + 0.151 * s, c.hood + 0.024, -0.292]
    b.tube(satin, [shoulder, elbow, wrist], [0.072, 0.06, 0.044], 9, suit)
    b.tube(satin, [wrist, [wrist[0], wrist[1] + 0.061, wrist[2] - 0.035]], [0.049, 0.033], 8, 0x15171e)
    b.tube(
      satin,
      [
        [x + 0.12 * s, top - 0.309 * size, z - 0.077],
        [x + 0.089 * s, top - 0.464 * size, z - 0.14],
        [x + 0.073 * s, c.hood - 0.068, z - 0.118],
      ],
      0.017,
      6,
      0xb2321d
    )
    b.tube(satin, [shoulder, [x + 0.224 * s, c.hood - 0.059, -0.13]], 0.014, 5, stripe)
  }
}

// Keep an immutable copy only once damage occurs. Deform rims of bumpers,
// lights and trim together so the parts stay attached, never the wheels.
export function bodyDamage(chassis) {
  const original = new Map()
  let last = '0'
  return (amount, end, side) => {
    const severity = clamp(amount * 0.01, 0, 1)
    const signature = severity > 0 ? [severity, end, side].join('/') : '0'
    if (last === signature) return
    last = signature
    chassis.traverse((mesh) => {
      if (!mesh.geometry || mesh.userData.tips) return
      const g = mesh.geometry,
        { position, normal } = g.attributes
      if (!position || !normal) return
      let copy = original.get(mesh)
      if (!copy) {
        let near = false
        for (let i = 0; i < position.count; i++)
          if (Math.abs(position.getZ(i)) > 1.87) {
            near = true
            break
          }
        if (!near) return
        copy = { xyz: position.array.slice(), n: normal.array.slice() }
        original.set(mesh, copy)
      }
      position.array.set(copy.xyz)
      if (!severity) {
        normal.array.set(copy.n)
        normal.needsUpdate = true
      } else {
        for (let i = 0; i < position.count; i++) {
          const x = position.getX(i),
            y = position.getY(i),
            z = position.getZ(i)
          if (z * end < 1.87 || y > 1.25) continue
          const distance = x - 0.56 * side
          const falloff = clamp((z * end - 1.87) / 0.49, 0, 1) * Math.exp(-1.82 * distance * distance)
          const fold = 0.051 * Math.sin(19 * x + 8 * y) + 0.022 * Math.cos(29 * y - 4 * x)
          position.setXYZ(
            i,
            x - 0.042 * side * severity * falloff,
            y + severity * falloff * (fold + 0.066),
            z - end * severity * falloff * (0.243 + fold)
          )
        }
        g.computeVertexNormals()
      }
      position.needsUpdate = true
      g.computeBoundingSphere()
    })
    if (!severity) original.clear()
  }
}
