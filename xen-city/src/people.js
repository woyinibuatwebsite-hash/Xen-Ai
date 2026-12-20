import { group, Batch, shadow, PI, mat } from './mesh.js'
import { clamp, ease } from './map.js'
const skin = 0xb06a46,
  hair = 0x211c1e,
  ink = 0x151922,
  trouser = 0x292b32,
  trim = 0xefdec3,
  orange = 0xff753c
export function person(scene, jacket = 0x20242b, hero = true, pants = trouser, tan = skin) {
  const root = group(scene),
    hips = group(root, 0, 0.946, 0),
    torso = group(hips),
    limbs = []
  const b = new Batch()
  const cloth = hero ? mat({ color: jacket, roughness: 0.95 }) : undefined
  if (hero) jacket = 0xffffff
  b.shape(
    [
      [-0.06, 0.145, 0.119],
      [0.03, 0.186, 0.142],
      [0.16, 0.19, 0.124],
      [0.35, 0.221, 0.137],
      [0.466, 0.228, 0.119],
      [0.51, 0.192, 0.097],
      [0.555, 0.083, 0.078],
    ],
    jacket,
    cloth,
  )
  b.shape(
    [
      [0.503, 0.079, 0.069],
      [0.66, 0.068, 0.067],
    ],
    tan,
  )
  b.shape(
    [
      [0.544, 0.061, 0.066, -0.052],
      [0.566, 0.076, 0.079, -0.042],
      [0.619, 0.098, 0.112, -0.03],
      [0.72, 0.104, 0.118, -0.022],
      [0.773, 0.083, 0.09, -0.019],
      [0.785, 0.02, 0.04],
    ],
    tan,
  )
  b.shape(
    [
      [0.594, 0.077, 0.068, 0.032],
      [0.669, 0.109, 0.103, 0.012],
      [0.724, 0.114, 0.136, -0.009],
      [0.79, 0.094, 0.104, -0.019],
      [0.824, 0.03, 0.04],
    ],
    hair,
  )
  if (hero) {
    b.shape(
      [
        [0.706, 0.117, 0.141, -0.024],
        [0.746, 0.118, 0.139, -0.024],
        [0.802, 0.096, 0.112, -0.026],
        [0.835, 0.047, 0.068, -0.026],
        [0.84, 0.01, 0.01],
      ],
      ink,
    )
    b.ball(0, 0.715, -0.158, 0.109, 0.013, 0.095, ink, undefined, [-0.11, 0, 0])
    b.ball(0, 0.746, 0.119, 0.041, 0.023, 0.005, hair)
    b.box(0, 0.744, 0.124, 0.081, 0.008, 0.008, 0x443633)
    for (let i of [0, 1, 2])
      b.shape(
        [
          [0.494 + i * 0.016, 0.113, 0.1],
          [0.51 + i * 0.016, 0.108, 0.102],
        ],
        i === 1 ? trim : ink,
      )
    for (let i of [0, 1, 2])
      b.shape(
        [
          [-0.003 + i * 0.014, 0.189, 0.145],
          [0.012 + i * 0.014, 0.19, 0.144],
        ],
        i === 1 ? trim : ink,
      )
    b.box(0, 0.28, -0.135, 0.014, 0.439, 0.017, 0x31343c)
    // Two tapered diagonal strips conform to the back of the jacket.
    for (let s of [-1, 1]) {
      const p = (t, offset) => [
        s * (-0.152 + 0.304 * t) + offset,
        0.121 + t * 0.32,
        0.144 - 0.017 * Math.pow(2 * t - 1, 2),
      ]
      for (let i = 0; i < 8; i++) {
        let t = i / 8,
          n = t + 0.125
        b.quad(p(t, -0.023), p(t, 0.029), p(n, 0.029), p(n, -0.023), trim)
      }
    }
    b.ball(0, 0.639, -0.141, 0.02, 0.026, 0.025, tan)
    b.box(0, 0.599, -0.135, 0.051, 0.006, 0.007, 0x642f27)
  }
  for (let s of [-1, 1]) {
    b.ball(0.102 * s, 0.643, -0.01, 0.019, 0.034, 0.023, tan)
    b.ball(0.051 * s, 0.662, -0.13, 0.013, 0.007, 0.009, ink)
    if (hero) b.box(0.05 * s, 0.68, -0.127, 0.055, 0.008, 0.011, hair, undefined, [0, 0, 0.088 * s])
  }
  b.finish(torso)
  for (let s of [-1, 1]) {
    const arm = group(torso, s * 0.222, 0.459, 0),
      elbow = group(arm, 0, -0.286, 0)
    const leg = group(hips, s * 0.099, -0.018, 0),
      knee = group(leg, 0, -0.419, 0)
    const high = new Batch(),
      low = new Batch(),
      thigh = new Batch(),
      shin = new Batch()
    high.shape(
      [
        [-0.32, 0.065, 0.075],
        [-0.256, 0.072, 0.081],
        [-0.238, 0.08, 0.088],
        [-0.187, 0.073, 0.082],
        [-0.1, 0.089, 0.093],
        [0.005, 0.091, 0.1],
        [0.037, 0.075, 0.078],
        [0.058, 0.031, 0.045],
      ],
      jacket,
      cloth,
      10,
    )
    if (hero) {
      for (let k of [-1, 1])
        high.box(s * 0.079, -0.126, k * 0.015, 0.018, 0.295, 0.014, k === 1 ? orange : trim)
    }
    low.shape(
      [
        [-0.204, 0.053, 0.061],
        [-0.192, 0.066, 0.064],
        [-0.153, 0.072, 0.073],
        [-0.139, 0.067, 0.071],
        [-0.114, 0.078, 0.079],
        [-0.023, 0.074, 0.074],
        [0.02, 0.066, 0.073],
      ],
      jacket,
      cloth,
      10,
    )
    low.shape(
      [
        [-0.301, 0.032, 0.035],
        [-0.227, 0.043, 0.046],
        [-0.175, 0.052, 0.052],
      ],
      tan,
      undefined,
      9,
    )
    low.ball(0, -0.335, -0.012, 0.044, 0.073, 0.052, tan)
    if (hero && s === -1)
      low.shape(
        [
          [-0.293, 0.043, 0.048],
          [-0.249, 0.049, 0.05],
        ],
        ink,
      )
    thigh.shape(
      [
        [-0.458, 0.08, 0.089],
        [-0.38, 0.087, 0.096],
        [-0.235, 0.097, 0.108],
        [-0.066, 0.109, 0.121],
        [0.028, 0.099, 0.119],
        [0.074, 0.081, 0.091],
      ],
      pants,
      undefined,
      12,
    )
    if (hero) {
      thigh.box(0.093 * s, -0.209, 0.008, 0.033, 0.152, 0.139, 0x32353b)
      thigh.box(0.112 * s, -0.152, 0.008, 0.021, 0.041, 0.145, 0x3c3f45)
      thigh.box(0, -0.068, 0.113, 0.134, 0.106, 0.023, 0x2b2e35)
    }
    shin.shape(
      [
        [-0.438, 0.062, 0.071],
        [-0.373, 0.071, 0.073],
        [-0.36, 0.078, 0.079],
        [-0.342, 0.068, 0.076],
        [-0.215, 0.075, 0.093, 0.012],
        [-0.112, 0.087, 0.096, 0.009],
        [-0.025, 0.083, 0.092],
        [0.014, 0.083, 0.088],
      ],
      pants,
      undefined,
      11,
    )
    shin.ball(0, -0.449, -0.045, 0.077, 0.067, 0.147, ink)
    shin.shape(
      [
        [-0.506, 0.065, 0.133, -0.049],
        [-0.488, 0.081, 0.153, -0.051],
        [-0.469, 0.079, 0.15, -0.051],
      ],
      trim,
      undefined,
      14,
    )
    if (hero) shin.box(0, -0.449, 0.091, 0.066, 0.022, 0.012, orange)
    high.finish(arm)
    low.finish(elbow)
    thigh.finish(leg)
    shin.finish(knee)
    limbs.push({ s, arm, elbow, leg, knee })
  }
  const contact = shadow(root, 1.07, 0.85)
  let phase = 0,
    blend = 0,
    breath = 0
  function animate(dt, speed, jump, bike = false) {
    blend = ease(blend, clamp(speed * 0.65, 0, 1), 14, dt)
    phase += dt * (4.2 + speed * 1.29)
    breath += dt * 2.74
    const stride = Math.sin(phase),
      run = clamp((speed - 2.8) / 3, 0, 1)
    hips.position.y = bike ? 1.017 : 0.946 + blend * Math.abs(stride) * 0.053 + Math.sin(breath) * 0.004
    hips.position.z = bike ? 0.183 : 0
    torso.rotation.y = bike ? 0 : -stride * 0.138 * blend
    torso.rotation.x = bike ? -0.41 : -0.115 * blend - 0.135 * run
    contact.visible = !bike && !jump
    for (const { s, arm, elbow, leg, knee } of limbs) {
      const step = stride * s * blend
      arm.rotation.x = bike ? 0.45 : jump ? -0.16 : -step * (0.44 + run * 0.31) - 0.09
      arm.rotation.z = s * (bike ? 0.255 : jump ? 0.75 : 0.162 + Math.sin(breath) * 0.014)
      elbow.rotation.x = bike ? 0.94 : 0.21 + blend * (0.22 + 0.62 * run)
      leg.rotation.x = bike ? 1.23 : jump ? 0.63 + s * 0.32 : step * (0.533 + 0.32 * run) + 0.11 * blend
      leg.rotation.z = bike ? s * 0.336 : s * 0.033
      knee.rotation.x = bike
        ? -1.69
        : jump
          ? -1.01 + s * 0.31
          : -0.06 - blend * (0.15 + Math.max(0, -Math.cos(phase) * s) * (0.503 + 0.58 * run))
    }
  }
  animate(0, 0, false)
  return { root, animate, cloth }
}
