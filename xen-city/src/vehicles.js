import * as T from './three.js'
import { Batch, mat, metal, glass, lit, group, shadow, PI, TAU } from './mesh.js'
const black = 0x151a20,
  rubber = 0x1b1b20,
  chrome = 0xadb6c0,
  rim = 0x52606b,
  windowTint = 0x1b3140
export const paints = [
  ['Magma', 0xff570d],
  ['Laguna', 0x08a4be],
  ['Mutiara', 0xe5e8ec],
  ['Midnight', 0x252940],
  ['Ceri', 0xc61435],
]
function wheel(b, x, y, z, r, w, detail, bike, side = Math.sign(x)) {
  const point = (t) => [x + t, y, z]
  b.tube(point(-w * 0.5), point(w * 0.5), r, r, rubber, undefined, detail ? 28 : 12)
  for (let s of bike ? [-1, 1] : [side]) {
    const surface = w * 0.51 * s
    b.tube(point(surface * 0.85), point(surface), r * 0.79, r * 0.77, rim, metal, detail ? 24 : 12)
    b.tube(point(surface), point(surface * 1.025), r * 0.7, r * 0.69, black, undefined, detail ? 24 : 12)
    if (!detail) continue
    b.tube(point(surface * 1.04), point(surface * 1.09), r * 0.21, r * 0.2, chrome, metal)
    for (let i = 0; i < 7; i++) {
      const a = (i * TAU) / 7
      for (let j of [-1, 1]) {
        b.tube(
          [x + surface * 1.06, y + Math.cos(a) * r * 0.19, z + Math.sin(a) * r * 0.19],
          [
            x + surface * 1.05,
            y + Math.cos(a + j * 0.16) * r * 0.71,
            z + Math.sin(a + j * 0.16) * r * 0.71,
          ],
          0.016,
          0.011,
          0xb2b8bc,
          metal,
          5,
        )
      }
    }
  }
}
// Keep low-detail traffic merged while giving each player wheel its own axle.
function drivetrain(parent, bike) {
  const wheels = [],
    radius = bike ? 0.325 : 0.355
  const brake = lit.clone()
  for (const side of bike ? [0] : [-1, 1]) {
    for (const z of bike ? [-0.743, 0.74] : [-1.39, 1.37]) {
      const b = new Batch()
      const axle = group(parent, side * 0.895, radius + 0.003, z)
      wheel(b, 0, 0, 0, radius, bike ? (z > 0 ? 0.211 : 0.141) : 0.246, true, bike, side)
      const tire = b.finish(axle, false)
      wheels.push({ axle, tire })
    }
  }
  function move(distance, steer, braking) {
    brake.color.setScalar(braking ? 3.9 : 0.83)
    for (const { axle, tire } of wheels) {
      if (axle.position.z < 0) axle.rotation.y = -steer * (bike ? 0.27 : 0.37)
      tire.rotation.x = (tire.rotation.x - distance / radius) % TAU
    }
  }
  return { move, brake }
}
function panels(b, rows, color, m) {
  for (let k = 0; k < rows.length - 1; k++) {
    const a = rows[k],
      d = rows[k + 1]
    for (let i = 0; i < a.length - 1; i++) b.quad(a[i], a[i + 1], d[i + 1], d[i], color, m)
  }
}
export function car(scene, color, detail = true, sedan = false) {
  const root = group(scene),
    b = new Batch(),
    paint = mat({ color, metalness: 0.45, roughness: 0.245 })
  const { move, brake } = detail ? drivetrain(root, false) : { brake: lit }
  const white = 0xffffff,
    roof = sedan ? 0.14 : 0
  // Each transverse section defines bumper, sill, shoulder and hood.
  const profiles = [
    [-2.26, 0.73, 0.58],
    [-2.14, 0.91, 0.7],
    [-1.74, 0.974, 0.83],
    [-1.33, 0.997, 0.87],
    [-0.93, 0.965, 0.835],
    [-0.5, 0.947, 0.835],
    [0.54, 0.96, 0.88],
    [1.11, 1, 0.94],
    [1.55, 1.015, 0.969],
    [2.01, 0.97, 0.93],
    [2.18, 0.886, 0.84],
  ]
  for (const s of [-1, 1]) {
    const sections = profiles.map(([z, w, y]) => {
      let bottom = Math.abs(Math.abs(z) - 1.37) < 0.44 ? 0.655 : 0.19
      const row = [
        [w * 0.91, bottom],
        [w, bottom + 0.06],
        [w * 0.986, y - 0.118],
        [w * 0.95, y - 0.035],
        [w * 0.827, y + 0.01],
        [w * 0.48, y + 0.013],
        [0, y + 0.018],
      ].map(([x, h]) => [x * s, h, z])
      return s > 0 ? row : row.reverse()
    })
    panels(b, sections, white, paint)
    const cabin = [
      [-1.16, 0.845, 0.76],
      [-0.33, 1.326 + roof, 0.686],
      [-0.14, 1.374 + roof, 0.663],
      [0.61, 1.37 + roof, 0.647],
      [0.86, 1.306 + roof, 0.655],
      [1.57, 0.952, 0.79],
    ]
    for (let i = 0; i < cabin.length - 1; i++) {
      const [z, h, w] = cabin[i],
        [z2, h2, w2] = cabin[i + 1]
      const lines = [
        [z, h, w],
        [z2, h2, w2],
      ].map(([a, y, width]) => {
        let row = [
          [s * 0.843, 0.802 + 0.047 * (a + 1), a],
          [s * width, y - 0.022, a],
          [s * (width - 0.06), y + 0.027, a],
          [0, y + 0.043, a],
        ]
        return s > 0 ? row : row.reverse()
      })
      const [A, D] = lines
      for (let j = 0; j < 3; j++) {
        let part = s === 1 ? j : 2 - j
        let frame = part === 1 && i > 0 && i < 4
        b.quad(A[j], A[j + 1], D[j + 1], D[j], frame ? white : windowTint, frame ? paint : glass)
      }
    }
    for (let i of [0, 1, 3, 4]) {
      let [z, h, w] = cabin[i],
        end = i === 0 ? 1 : i === 4 ? 5 : null
      if (end) {
        const [a, y, l] = cabin[end]
        b.tube([s * w, h, z], [s * l, y, a], 0.036, 0.044, white, paint)
      } else if (i === 3) b.tube([s * w, h, z], [s * 0.851, 0.893, z + 0.185], 0.068, 0.1, white, paint)
    }
    b.tube([s * 0.76, 1.38 + roof, 0.19], [s * 0.84, 0.867, 0.21], 0.032, 0.042, black)
    b.box(0.946 * s, 0.21, 0, 0.078, 0.092, 1.95, black)
    if (detail) {
      b.box(0.951 * s, 0.62, 0, 0.014, 0.02, 1.92, 0x693419, metal)
      b.box(0.958 * s, 0.77, 0.56, 0.045, 0.048, 0.23, chrome, metal)
      b.tube([0.8 * s, 0.916, -0.62], [1.017 * s, 0.953, -0.58], 0.04, 0.045, black)
      b.ball(1.053 * s, 0.979, -0.58, 0.12, 0.068, 0.123, white, paint)
      b.box(0.872 * s, 0.494, -2.085, 0.098, 0.11, 0.226, 0xff8716, lit)
      for (let z of [-1.39, 1.37]) {
        for (let j = 0; j < 12; j++) {
          const arc = (i) => [
            s * 0.999,
            0.366 + 0.397 * Math.sin((PI * i) / 12),
            z + 0.398 * Math.cos((PI * i) / 12),
          ]
          b.tube(arc(j), arc(j + 1), 0.027, 0.024, 0x20252b)
        }
      }
    }
    if (!detail) for (let z of [-1.39, 1.37]) wheel(b, s * 0.895, 0.359, z, 0.355, 0.246, false, false)
    b.box(s * 0.61, 0.588, -2.22, 0.474, 0.094, 0.106, 0xd5faff, lit, [0, -s * 0.22, 0])
    b.box(s * 0.593, 0.75, 2.137, 0.539, 0.094, 0.1, 0xff2934, brake, [0, s * 0.19, 0])
    if (detail)
      for (let v of [0.56, 0.712])
        b.tube([s * v, 0.268, 2.139], [s * v, 0.268, 2.222], 0.064, 0.069, rim, metal, 14)
  }
  b.box(0, 0.38, 0, 1.63, 0.49, 4.34, black)
  b.box(0, 0.452, -2.223, 1.5, 0.304, 0.079, white, paint)
  b.box(0, 0.346, -2.268, 1.013, 0.226, 0.039, black)
  b.box(0, 0.188, -2.205, 1.79, 0.061, 0.173, black)
  b.box(0, 0.527, 2.126, 1.735, 0.603, 0.112, white, paint)
  b.box(0, 0.756, 2.184, 1.442, 0.167, 0.04, black)
  b.box(0, 0.76, 2.21, 1.423, 0.038, 0.034, 0xff2427, brake)
  b.box(0, 0.299, 2.178, 1.66, 0.211, 0.082, black)
  b.box(0, 0.516, 2.209, 0.421, 0.15, 0.021, 0xdcd6c5)
  b.box(0, 0.519, 2.226, 0.293, 0.055, 0.008, darkPlate)
  if (detail) {
    for (let s of [-1, 1]) b.box(0.597 * s, 0.964, 1.993, 0.083, 0.204, 0.092, black)
    b.box(0, 1.046, 2.008, 1.893, 0.044, 0.218, black, metal, [-0.1, 0, 0])
    for (let i = -3; i <= 3; i++) b.box(i * 0.104, 0.328, -2.284, 0.023, 0.184, 0.032, rim)
  }
  b.finish(root)
  shadow(root, 3.57, 6.2)
  return { root, paint, move }
}
const darkPlate = 0x313b40
export function motor(scene, color) {
  const root = group(scene),
    pivot = group(root),
    b = new Batch(),
    paint = mat({ color, metalness: 0.44, roughness: 0.22 })
  const white = 0xffffff
  const { move, brake } = drivetrain(pivot, true)
  b.ball(0, 0.54, 0.031, 0.227, 0.253, 0.301, black, metal)
  b.ball(0, 0.854, -0.155, 0.239, 0.229, 0.345, white, paint)
  b.ball(0, 0.843, 0.24, 0.18, 0.087, 0.374, black)
  b.ball(0, 0.928, 0.506, 0.146, 0.076, 0.219, black)
  b.ball(0, 1.026, -0.61, 0.239, 0.19, 0.183, white, paint)
  b.ball(0, 1.179, -0.656, 0.201, 0.206, 0.069, windowTint, glass, [-0.43, 0, 0])
  b.box(0, 1.031, -0.793, 0.255, 0.087, 0.042, 0xe2faff, lit)
  b.box(0, 0.928, 0.726, 0.205, 0.048, 0.04, 0xf32a23, brake)
  b.tube([0, 0.821, 0.585], [0, 0.653, 0.901], 0.045, 0.043, black)
  b.box(0, 0.641, 0.913, 0.21, 0.114, 0.025, 0xd1cbc1)
  for (let s of [-1, 1]) {
    b.tube([s * 0.103, 0.328, -0.743], [s * 0.12, 1.145, -0.451], 0.036, 0.041, 0xd6973e, metal)
    b.tube([s * 0.138, 0.325, 0.74], [s * 0.144, 0.43, -0.1], 0.058, 0.051, chrome, metal)
    b.tube([s * 0.135, 0.37, 0.54], [s * 0.123, 0.836, 0.33], 0.042, 0.041, black)
    b.tube([s * 0.144, 0.438, 0.058], [s * 0.142, 0.919, 0.639], 0.039, 0.043, white, paint)
    b.tube([s * 0.142, 0.919, 0.639], [s * 0.172, 0.781, -0.087], 0.052, 0.056, white, paint)
    b.tube([s * 0.163, 0.805, -0.28], [s * 0.192, 0.371, 0.035], 0.055, 0.076, white, paint)
    b.tube([s * 0.183, 0.332, 0.143], [s * 0.244, 0.558, 0.735], 0.061, 0.085, rim, metal)
    b.tube([s * 0.14, 0.427, 0.066], [s * 0.29, 0.427, 0.066], 0.027, 0.027, black)
    b.tube([0, 1.092, -0.44], [s * 0.39, 1.12, -0.365], 0.023, 0.025, black)
    b.tube([s * 0.254, 1.137, -0.421], [s * 0.353, 1.3, -0.48], 0.011, 0.012, black)
    b.ball(s * 0.356, 1.3, -0.48, 0.088, 0.044, 0.036, steelGray, metal)
    b.tube([s * 0.173, 0.446, -0.11], [s * 0.173, 0.446, 0.081], 0.087, 0.087, steelGray, metal)
    for (let i = 0; i < 5; i++)
      b.box(s * 0.211, 0.56 + 0.032 * i, -0.051, 0.042, 0.014, 0.173, chrome, metal)
  }
  b.finish(pivot)
  shadow(root, 1.63, 3.4)
  return { root, pivot, paint, move }
}
const steelGray = 0x505b62
