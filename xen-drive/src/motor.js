import * as T from './three.js'
import { Geo, add, group, tau, neon, glass, chrome, plain, shadow, std, texture, board } from './geo.js'
import { cars, palette } from './drive.js'
const tyre = 0x10121a,
  carbon = 0x191c29,
  mirror = 0x93aec6
const paints = palette.map((color) => std({ color, roughness: 0.22, metalness: 0.59, envMapIntensity: 1.45 }))
const panel = std({ roughness: 0.32, metalness: 0.4 })
function axle(parent, s, z, r, rim) {
  const hub = group(parent, s * 0.927, r, z),
    b = new Geo()
  const point = (x) => [s * x, 0, 0],
    tone = [0xc9d4e5, 0x2c3041, 0xf2ae45][rim]
  b.pipe(point(-0.15), point(0.138), r, r, tyre, plain, 22)
  b.pipe(point(0.138), point(0.142), r * 0.8, r * 0.78, tone, chrome, 22)
  b.pipe(point(0.142), point(0.145), r * 0.72, r * 0.72, 0x151823, plain, 22)
  b.pipe(point(0.145), point(0.163), 0.073, 0.073, tone, chrome, 10)
  const n = [5, 9, 6][rim]
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n
    for (const j of [-1, 1]) {
      const at = (r, t, x) => [x * s, r * Math.cos(t), r * Math.sin(t)]
      b.pipe(at(0.036, a, 0.151), at(r * 0.77, a + j * 0.19, 0.162), 0.022, 0.014, tone, chrome, 4, false)
    }
  }
  return { hub, tire: b.build(hub, false) }
}
export function vehicle(scene, index, options, local = false) {
  const root = group(scene),
    chassis = group(root)
  const b = new Geo(),
    c = cars[index],
    sport = index === 0,
    sedan = index === 1,
    suv = index === 2,
    rally = index === 4,
    hyper = index === 5,
    exotic = index === 3 || hyper
  const h = c.height,
    hood = suv ? 1.1 : sedan ? 0.91 : exotic ? 0.67 : 0.8
  const paint = paints[options.color],
    glassColor = 0x27445e
  const carWidth = suv ? 1.02 : sedan ? 0.95 : 1.02
  function shell(profiles, top, mat) {
    let prev
    for (const [z, w, low, high] of profiles) {
      const row = [
        [w * 0.88, low, z],
        [w, low + 0.09, z],
        [w * 1.012, high - 0.14, z],
        [w * 0.933, high - 0.033, z],
        [w * 0.72, high, z],
        [0, high + 0.016, z],
        [-w * 0.72, high, z],
        [-w * 0.933, high - 0.033, z],
        [-w * 1.012, high - 0.14, z],
        [-w, low + 0.09, z],
        [-w * 0.88, low, z],
      ]
      if (prev)
        for (let k = 0; k < row.length - 1; k++) {
          const m = mat === glass && k >= 3 && k < 7 && high > h - 0.11 && prev[5][1] > h - 0.11 ? paint : mat
          b.face(prev[k], prev[k + 1], row[k + 1], row[k], m === paint ? 0xffffff : top, m)
        }
      if (!prev || z === profiles.at(-1)[0]) {
        const center = [0, low, z]
        for (let k = 0; k < row.length - 1; k++) {
          const l = prev ? row[k] : row[k + 1],
            r = prev ? row[k + 1] : row[k]
          b.face(center, l, r, center, top, mat)
        }
      }
      prev = row
    }
  }
  const tail = suv ? 1.14 : sedan ? 0.99 : exotic ? 0.87 : 0.92
  shell(
    [
      [-2.32, 0.76, 0.18, hood - 0.17],
      [-2.15, carWidth * 0.956, 0.14, hood - 0.08],
      [-1.44, carWidth, 0.138, hood + 0.035],
      [-0.84, carWidth * 0.965, 0.15, hood + 0.05],
      [0.33, carWidth * 0.955, 0.14, tail - 0.07],
      [1.38, carWidth, 0.146, tail + 0.02],
      [2.03, carWidth * 0.97, 0.17, tail],
      [2.28, 0.894, 0.23, tail - 0.024],
    ],
    0xffffff,
    paint,
  )
  const rear = rally ? 1.94 : hyper ? 2.02 : suv ? 1.97 : sedan ? 1.44 : 1.77
  shell(
    [
      [-1.13, 0.895, hood - 0.13, hood + 0.056],
      [-0.345, 0.753, hood - 0.069, h - 0.039],
      [-0.12, 0.743, hood - 0.06, h],
      [rally ? 1.53 : hyper ? 0.32 : suv ? 1.62 : sedan ? 0.83 : 0.58, 0.734, tail - 0.105, h - 0.012],
      [rear, 0.91, tail - 0.132, tail + 0.014],
    ],
    glassColor,
    glass,
  )
  const wheels = [],
    r = suv ? 0.413 : 0.36
  for (const s of [-1, 1]) {
    const bar = (a, d, t = 0.039) => b.pipe(a, d, t, t, 0xffffff, paint, 5, false)
    bar([s * 0.89, hood + 0.024, -1.144], [s * 0.718, h - 0.049, -0.34])
    bar(
      [s * 0.717, h - 0.044, -0.34],
      [s * 0.707, h - 0.047, rally ? 1.53 : hyper ? 0.36 : suv ? 1.65 : sedan ? 0.83 : 0.58],
    )
    bar(
      [s * 0.7, h - 0.06, rally ? 1.53 : hyper ? 0.36 : suv ? 1.65 : sedan ? 0.83 : 0.58],
      [s * 0.91, tail, rear],
      0.069,
    )
    b.pipe([s * 0.913, tail - 0.056, 0.37], [s * 0.735, h - 0.052, 0.26], 0.047, 0.052, carbon, plain, 5)
    b.box(s * 0.97, 0.198, 0, 0.088, 0.128, 2.21, carbon)
    b.box(s * 1.05, hood + 0.107, -0.668, 0.269, 0.104, 0.173, carbon, chrome, -s * 0.18)
    b.box(s * 1.07, hood + 0.109, -0.581, 0.203, 0.071, 0.012, mirror, glass, -s * 0.18)
    for (const z of [-1.436, 1.42]) {
      if (local) {
        wheels.push(axle(root, s, z, r, options.rim))
        for (let j = 0; j < 12; j++) {
          const pt = (i) => [
            s * 1.022,
            r + (r + 0.037) * Math.sin((Math.PI * i) / 12),
            z + (r + 0.037) * Math.cos((Math.PI * i) / 12),
          ]
          b.pipe(pt(j), pt(j + 1), 0.035, 0.036, suv ? carbon : 0x2a2b38, plain, 5, false)
        }
      } else {
        b.pipe([s * 0.84, r, z], [s * 1.07, r, z], r, r, tyre, plain, 10)
        b.pipe([s * 1.07, r, z], [s * 1.08, r, z], r * 0.68, r * 0.68, mirror, plain, 10)
      }
    }
    b.box(s * 0.638, hood - 0.235, -2.289, 0.471, 0.081, 0.115, 0xeaedff, neon, -s * 0.18)
    b.box(s * 0.697, 0.303, -2.274, 0.266, 0.13, 0.149, tyre)
    b.box(s * 0.529, tail - 0.178, 2.287, 0.79, 0.143, 0.029, tyre)
    b.box(s * 0.562, tail - 0.153, 2.307, 0.696, 0.047, 0.036, 0xff2039, neon)
    b.box(s * 0.815, tail - 0.21, 2.306, 0.188, 0.03, 0.033, 0xff1635, neon)
    if (!suv) b.pipe([s * 0.659, 0.249, 2.15], [s * 0.659, 0.249, 2.35], 0.086, 0.086, mirror, chrome, 12)
    b.pipe([s * 0.659, 0.249, 2.348], [s * 0.659, 0.249, 2.36], 0.067, 0.067, tyre, plain, 12)
    if (local) {
      b.box(s * 0.983, tail - 0.186, 0.24, 0.047, 0.042, 0.223, 0xa4a5b6, chrome)
      b.box(s * 0.62, 0.41, 2.28, 0.382, 0.078, 0.025, carbon)
      if (options.wing) {
        b.box(s * 0.579, tail + 0.092, 1.974, 0.04, 0.246, 0.177, tyre)
        b.box(s * 0.978, tail + 0.198, 1.964, 0.028, 0.119, 0.312, tyre)
      }
      if (suv) b.box(s * 0.591, h + 0.035, 0.68, 0.062, 0.084, 1.72, mirror, chrome)
    }
  }
  if (rally) {
    for (let s of [-1, 1]) {
      b.box(s * 0.55, h + 0.034, 0.62, 0.045, 0.07, 1.41, tyre)
      b.box(s * 0.93, 0.59, 1.63, 0.19, 0.5, 0.85, carbon)
      for (let z of [-1.45, 1.46]) b.box(s * 0.985, 0.35, z, 0.16, 0.44, 1.1, carbon)
    }
    b.box(0, h + 0.084, -0.08, 1.17, 0.093, 0.146, 0xfcfdff, neon)
    b.box(0, h - 0.009, 1.66, 1.64, 0.084, 0.33, carbon)
    b.box(0, 0.61, 2.322, 0.74, 0.22, 0.027, 0x262538)
  }
  if (hyper) {
    for (let i of [-1, 1]) {
      b.box(i * 0.805, 0.8, 2, 0.072, 0.44, 0.41, carbon)
      b.box(i * 0.46, 0.704, 2.344, 0.867, 0.047, 0.03, 0xff436c, neon)
      b.box(i * 0.849, 0.377, -0.219, 0.26, 0.21, 1.38, tyre)
      b.box(i * 1.044, 0.154, 0, 0.11, 0.066, 2.17, 0x78f8ff, neon)
    }
    for (let j = 0; j < 7; j++) b.box(0, 1.138 - j * 0.04, 0.843 + j * 0.157, 1.47, 0.031, 0.097, carbon)
    b.box(0, 0.18, -2.26, 1.92, 0.06, 0.33, tyre)
  }
  if (local && options.wing) b.box(0, tail + 0.189, 1.975, 1.96, 0.05, 0.281, carbon, chrome)
  b.box(0, 0.31, -2.316, 0.874, 0.221, 0.049, carbon)
  b.box(0, 0.244, 2.246, 1.68, 0.19, 0.168, tyre)
  b.box(0, tail - 0.159, 2.299, 0.48, 0.039, 0.037, 0xe91d36, neon)
  if (local) {
    b.face(
      [-0.267, 0.397, 2.31],
      [0.267, 0.397, 2.31],
      [0.267, 0.534, 2.31],
      [-0.267, 0.534, 2.31],
      0xffffff,
      board('XD  01', '#0f1220'),
    )
    for (let j = -3; j <= 3; j++) b.box(j * 0.137, 0.19, 2.286, 0.023, 0.111, 0.195, carbon)
  }
  b.floor(0, 0.045, 0, 3.83, 6.98, 0xffffff, shadow)
  b.build(chassis, local)
  const brake = group(chassis),
    blink = [],
    flame = group(chassis)
  if (local) {
    b.box(0, tail - 0.18, 2.33, 1.81, 0.095, 0.02, 0xff553d, neon)
    b.build(brake, false)
    for (let s of [-1, 1]) {
      b.box(s * 0.864, tail - 0.186, 2.35, 0.17, 0.085, 0.022, 0xffb324, neon)
      b.box(s * 0.785, hood - 0.235, -2.365, 0.14, 0.075, 0.021, 0xffba20, neon)
      blink.push(b.build(chassis, false))
    }
    for (let s of [-1, 1]) {
      b.pipe([s * 0.659, 0.25, 2.345], [s * 0.659, 0.251, 3.16], 0.071, 0.01, 0x3c91ff, neon, 7)
      b.pipe([s * 0.659, 0.25, 2.345], [s * 0.659, 0.251, 2.75], 0.079, 0.01, 0xc7ffff, neon, 7)
    }
    b.build(flame, false)
  }
  function update(p, dt, clock) {
    root.position.set(p.x, p.h + 0.038, p.z)
    root.rotation.set(p.tilt || 0, -p.yaw, 0, 'YXZ')
    if (!local) return
    chassis.position.y = p.lift
    chassis.rotation.z = p.roll
    brake.visible = p.brake
    blink.forEach((part, i) => (part.visible = p.blink === i * 2 - 1 && clock % 1 < 0.54))
    flame.visible = p.boost
    flame.scale.y = 1 + Math.sin(clock * 35) * 0.136
    for (const w of wheels) {
      if (w.hub.position.z < 0) w.hub.rotation.y = -p.steer * 0.35
      w.tire.rotation.x -= (p.v * dt) / r
    }
  }
  return { root, update }
}
// Driver-space components move with the camera; the wheel spins around its own column.
export function cockpit(cam) {
  const root = group(cam),
    b = new Geo()
  b.box(-0.26, -0.49, -0.89, 2.8, 0.53, 0.51, 0x151923)
  b.box(0, -0.379, -0.644, 2.6, 0.247, 0.089, 0x262c40)
  b.box(-0.27, -0.303, -0.592, 2.4, 0.006, 0.009, 0x469bff, neon)
  b.box(0, -0.228, -0.623, 0.415, 0.135, 0.06, 0x0e101d)
  b.box(-0.432, -0.334, -0.606, 0.32, 0.23, 0.075, 0x06091b)
  b.box(-0.432, -0.334, -0.562, 0.277, 0.182, 0.01, 0x273052)
  for (let m = 0; m < 3; m++)
    b.box(
      -0.433,
      -0.262 - 0.018 * m,
      -0.553,
      0.207 - m * 0.038,
      0.004,
      0.006,
      m === 0 ? 0x78eafd : 0xa2afff,
      neon,
    )
  for (let s of [-1, 1]) {
    b.pipe([s * 0.69, -0.243, -0.771], [s * 0.49, 0.38, -0.442], 0.053, 0.036, 0x131621, plain, 6)
    b.box(s * 0.694, -0.26, -0.734, 0.163, 0.32, 0.077, 0x111521)
    b.box(s * 0.277, -0.272, -0.588, 0.105, 0.068, 0.031, 0x060815)
    for (let i = 0; i < 4; i++)
      b.box(s * 0.277, -0.248 - i * 0.014, -0.569, 0.092, 0.003, 0.01, mirror, chrome)
  }
  b.build(root, false)
  const gauge = texture(512, 192, () => {}),
    ctx = gauge.image.getContext('2d')
  const screen = add(
    root,
    new T.Mesh(new T.PlaneGeometry(0.327, 0.126), new T.MeshBasicMaterial({ map: gauge, toneMapped: false })),
    0,
    -0.212,
    -0.58,
  )
  const column = group(root, 0, -0.248, -0.451)
  const hoop = add(
    column,
    new T.Mesh(new T.TorusGeometry(0.139, 0.018, 8, 44), new T.MeshStandardMaterial({ color: 0x16151f })),
  )
  b.pipe([0, 0, 0], [0, 0, 0.032], 0.051, 0.045, carbon, plain, 16)
  for (let a of [0, Math.PI, Math.PI * 1.5])
    b.pipe([0, 0, 0], [0.143 * Math.cos(a), 0.143 * Math.sin(a), 0], 0.026, 0.014, 0x505465, chrome, 6)
  b.box(0, 0.139, 0.003, 0.013, 0.033, 0.033, 0x46dafa, neon)
  b.box(0, 0, 0.034, 0.035, 0.007, 0.004, 0x8abaff, neon)
  b.build(column, false)
  let prev = ''
  return {
    root,
    update(p, aspect) {
      root.scale.y = Math.min(1.06, 0.83 + aspect * 0.14)
      root.scale.x = root.scale.y
      column.rotation.z = -p.steer * 1.59
      const display = Math.round(Math.abs(p.v) * 3.6) + '    ' + (p.gear < 0 ? 'R' : p.gear),
        rpm = Math.round(p.rpm / 350)
      if (prev === display + rpm) return
      prev = display + rpm
      ctx.fillStyle = '#060b18'
      ctx.fillRect(0, 0, 512, 192)
      ctx.fillStyle = 'white'
      ctx.textAlign = 'center'
      ctx.font = 'bold 74px Arial'
      ctx.fillText(display, 256, 116)
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = i > rpm ? '#222942' : i > 18 ? '#ff4369' : '#53edff'
        ctx.fillRect(16 + i * 20, 12, 15, 15)
      }
      gauge.needsUpdate = true
    },
  }
}
