import { driver, bodyDamage } from './bodywork.js'
import { rollEnds, dimensions, deck, shell, greenhouse, alloy, satin } from './coachwork.js'
import { led, fascia } from './optics.js'
import { lacquer } from './reflections.js'
import * as T from './three.js'
import { Geo, add, group, tau, neon, chrome, plain, shadow, std, texture } from './geo.js'
import { Panels } from './surface.js'
import { cars, palette } from './drive.js'

const carbon = 0x141820
const rubber = std({ roughness: 0.77, color: 0x191a1d })
const windows = std({
  color: 0x122436,
  roughness: 0.085,
  metalness: 0.39,
  envMapIntensity: 1.65,
  side: T.DoubleSide,
})
const localWindows = lacquer(windows.clone(), true)
localWindows.transparent = true
localWindows.opacity = 0.685
localWindows.depthWrite = false
localWindows.userData.window = true
localWindows.color.setHex(0x142536)
localWindows.roughness = 0.061
localWindows.metalness = 0.12
const paintFor = palette.map((color) =>
  lacquer(
    new T.MeshPhysicalMaterial({
      color,
      metalness: 0.69,
      roughness: 0.219,
      clearcoat: 1,
      clearcoatRoughness: 0.102,
      vertexColors: true,
      side: T.DoubleSide,
      envMapIntensity: 1.24,
    })
  )
)
const trafficPaint = palette.map((color) =>
  std({ color, roughness: 0.24, metalness: 0.53, side: T.DoubleSide })
)
const black = 0x080a0d
const plate = std({
  map: texture(512, 132, (c, w, h) => {
    c.fillStyle = '#101219'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#edf2ef'
    c.lineWidth = 5
    c.strokeRect(5, 5, w - 10, h - 10)
    c.textAlign = 'center'
    c.fillStyle = '#fafaff'
    c.font = 'bold 80px sans-serif'
    c.fillText('DK  07  XN', 256, 88, 444)
    c.font = 'bold 28px sans-serif'
    c.fillText('12 • 30', 256, 120)
  }),
  roughness: 0.38,
})
const badge = std({
  map: texture(512, 96, (c, w, h) => {
    c.clearRect(0, 0, w, h)
    c.textAlign = 'center'
    c.fillStyle = '#fff'
    c.font = 'italic bold 88px sans-serif'
    c.fillText('X   E   N', 256, 80, 490)
  }),
  alphaTest: 0.32,
  metalness: 0.58,
  roughness: 0.23,
  emissive: 0x606365,
  emissiveIntensity: 0.4,
})

function axle(parent, side, z, r, rim, hubX) {
  const hub = group(parent, side * hubX, r, z),
    tire = group(hub),
    b = new Geo(),
    shell = new Panels()
  const tone = [0x969ca3, 0x393b41, 0xc39461][rim]
  // Surfaces of revolution in the local wheel frame. The brake is fixed
  // to the knuckle while the ventilated rotor and rim turn with the tyre.
  function lathe(mat, section, tint, n = 44) {
    const rings = section.map(([x, rad]) =>
      Array.from({ length: n }, (_, i) => {
        const a = (tau * i) / n
        return [side * x, r * rad * Math.cos(a), r * rad * Math.sin(a)]
      })
    )
    shell.grid(mat, rings, 0, true, side < 0, tint)
  }
  lathe(rubber, [
    [-0.146, 0.65],
    [-0.15, 0.87],
    [-0.14, 0.95],
    [-0.118, 0.988],
    [-0.091, 1],
    [-0.064, 1],
    [-0.059, 0.98],
    [-0.051, 1],
    [0, 1],
    [0.006, 0.978],
    [0.012, 1],
    [0.066, 1],
    [0.07, 0.979],
    [0.077, 1],
    [0.104, 0.998],
    [0.133, 0.973],
    [0.148, 0.916],
    [0.151, 0.867],
    [0.147, 0.846],
    [0.152, 0.827],
    [0.145, 0.755],
    [0.129, 0.728],
  ])
  lathe(
    alloy,
    [
      [0.126, 0.763],
      [0.149, 0.764],
      [0.155, 0.745],
      [0.15, 0.707],
      [0.135, 0.692],
      [0.04, 0.69],
    ],
    tone
  )
  lathe(
    alloy,
    [
      [0.064, 0.605],
      [0.078, 0.605],
      [0.079, 0.59],
      [0.079, 0.183],
      [0.091, 0.174],
    ],
    0x505155
  )
  lathe(
    alloy,
    [
      [0.097, 0.178],
      [0.152, 0.16],
      [0.163, 0.115],
      [0.163, 0.001],
    ],
    tone,
    22
  )
  lathe(
    satin,
    [
      [0.163, 0.101],
      [0.165, 0.094],
      [0.165, 0.001],
    ],
    black,
    20
  )
  // Offset transverse tread cuts and directional shoulder sipes.
  for (let j = 0; j < 48; j++) {
    const a = (j * tau) / 48
    for (const k of [-1, 1]) {
      const path = [
        [0.017, a, 0.999],
        [0.065, a + 0.034, 1],
        [0.104, a + 0.079, 0.999],
        [0.135, a + 0.087, 0.969],
      ]
      shell.grid(
        satin,
        path.map(([x, t, rad]) => [point(rad + 0.002, t, k * x), point(rad + 0.002, t + 0.012, k * x)]),
        0,
        false,
        false,
        0x07080b
      )
    }
  }
  const n = [5, 9, 6][rim]
  function point(rad, a, x) {
    return [side * x, r * rad * Math.cos(a), r * rad * Math.sin(a)]
  }
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n
    for (const j of [-1, 1]) {
      const line = [
        [0.12, 0.133, 0.21],
        [0.31, 0.117, 0.136],
        [0.623, 0.147, 0.061],
        [0.732, 0.152, 0.048],
      ]
      const bars = line.map(([rad, x, w]) => {
        const angle = a + j * rad * [0.337, 0.135, 0.314][rim]
        return [
          point(rad, angle - w, x - 0.033),
          point(rad, angle - w, x),
          point(rad, angle + w, x + 0.003),
          point(rad, angle + w, x - 0.033),
        ]
      })
      shell.grid(alloy, bars, 0, true, side < 0, tone)
      shell.tube(
        alloy,
        bars.map((row) => row[j === 1 ? 1 : 2]),
        0.0038,
        5,
        rim === 0 ? 0xced5df : rim === 1 ? 0x6b727d : 0xffdc9f
      )
    }
  }
  lathe(
    alloy,
    [
      [0.166, 0.082],
      [0.167, 0.074],
      [0.167, 0.052],
    ],
    rim === 2 ? 0x141516 : 0x9d140c,
    18
  )
  lathe(
    rubber,
    [
      [0.152, 0.857],
      [0.153, 0.851],
      [0.153, 0.843],
    ],
    0xbcbcbc
  )
  for (let j = 0; j < 5; j++)
    b.pipe(
      point(0.126, (j * tau) / 5, 0.155),
      point(0.126, (j * tau) / 5, 0.171),
      0.009,
      0.009,
      carbon,
      chrome,
      6
    )
  for (let j = 0; j < 28; j++) {
    const a = (j * tau) / 28,
      rad = j % 2 ? 0.495 : 0.549
    b.pipe(point(rad, a, 0.078), point(rad, a, 0.081), 0.007, 0.007, 0x15171c, plain, 5)
  }
  b.build(tire, false)
  shell.build(tire, false)
  const caliper = Array.from({ length: 8 }, (_, i) => {
    const a = -0.49 + i * 0.14
    const p = (u, v) => [side * u, Math.sin(a) * v, Math.cos(a) * v]
    return [
      p(0.079, 0.126),
      p(0.109, 0.123),
      p(0.121, 0.148),
      p(0.118, 0.203),
      p(0.092, 0.213),
      p(0.055, 0.2),
    ]
  })
  shell.grid(satin, caliper, 1, true, false, 0xb8180e)
  shell.build(hub, false)
  b.box(0.121 * side, 0, 0.163, 0.006, 0.08, 0.017, 0xffe1af)
  b.build(hub, false)
  return { hub, tire }
}

const scripts = cars.map(({ name }) =>
  std({
    map: texture(384, 96, (ctx, w, h) => {
      ctx.fillStyle = '#d9dee6'
      ctx.font = 'italic bold 74px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(name, w * 0.5, h * 0.785, w - 12)
    }),
    alphaTest: 0.31,
    metalness: 0.53,
    roughness: 0.24,
    emissive: 0x41464d,
  })
)

export function vehicle(scene, index, options, local = false) {
  const root = group(scene),
    chassis = group(root),
    b = new Panels(),
    base = new Geo(),
    wheels = []
  const spec = dimensions(index),
    { r, front, rear, fw, rw } = spec
  const coat = (local ? paintFor : trafficPaint)[options.color]
  coat.userData.body = local
  const glass = local ? localWindows : windows
  chassis.scale.z = spec.length
  shell(b, coat, local, spec)
  greenhouse(b, coat, glass, local, spec)
  if (local) driver(b, spec)
  deck(b, coat, spec, options.wing, local)
  const { outlets, stops, signals, beams, jets } = fascia(
    b,
    coat,
    spec,
    local,
    base,
    badge,
    plate,
    scripts[index]
  )
  const contact = new Geo()
  for (const s of [-1, 1])
    for (const [axis, w] of [
      [front, fw],
      [rear, rw],
    ]) {
      const hubX = w - 0.152,
        z = axis * spec.length
      if (local) wheels.push(axle(root, s, z, r, options.rim ?? 0, hubX))
      else {
        const at = (x) => [s * (hubX + x), r, z]
        base.pipe(at(-0.133), at(0.149), r, r, 0x101117, plain, 18)
        base.pipe(at(0.15), at(0.151), r * 0.74, r * 0.74, 0x8c939e, chrome, 18)
        base.pipe(at(0.151), at(0.153), r * 0.642, r * 0.642, 0x191b20, plain, 16)
        const spokes = new Geo()
        const disk = group(root, 0, r, z)
        disk.name = 'rim'
        disk.userData.radius = r
        for (let k = 0; k < 5; k++) {
          const a = (tau * k) / 5
          spokes.pipe(
            [s * (hubX + 0.153), 0, 0],
            [s * (hubX + 0.155), r * 0.668 * Math.sin(a), r * 0.668 * Math.cos(a)],
            0.024,
            0.013,
            0x979ea9,
            chrome,
            4,
            false
          )
        }
        spokes.build(disk, false)
      }
      contact.floor(s * hubX, 0.022, z, 0.8, 1.25, 0xffffff, shadow)
    }
  b.build(chassis, local)
  base.build(local ? chassis : root, local)
  contact.floor(0, 0.044, 0, 4.05, 7.15 * spec.length, 0xffffff, shadow)
  contact.floor(0, 0.034, 0, 3.56, 6.21 * spec.length, 0xffffff, shadow)
  contact.build(root, false)
  const brake = group(chassis),
    flame = group(chassis),
    headlamps = group(chassis)
  const blink = signals.map((assembly) => {
    const obj = group(chassis)
    assembly.build(obj, false)
    obj.visible = false
    return obj
  })
  stops.build(brake, false)
  beams.build(headlamps, false)
  const exhaust = group(chassis)
  outlets.build(exhaust, false)
  jets.build(flame, false)
  for (const obj of [exhaust, flame]) obj.traverse((item) => (item.userData.tips = true))
  brake.visible = flame.visible = false
  if (!local) {
    chassis.name = 'coach'
    brake.name = 'brake'
    headlamps.name = 'head'
    blink[0].name = 'left'
    blink[1].name = 'right'
  }
  rollEnds(chassis, spec)
  const damage = local ? bodyDamage(chassis) : null
  function update(p, dt, clock) {
    root.position.set(p.x, p.h + 0.05 + (p.ride || 0), p.z)
    root.rotation.set(p.grade ?? (p.tilt || 0), -p.yaw, 0, 'YXZ')
    if (!local) {
      poseTraffic(root, p, dt, clock)
      return
    }
    chassis.position.y = p.lift
    chassis.rotation.z = p.roll
    chassis.rotation.x = p.pitch || 0
    brake.visible = !!p.brake
    headlamps.visible = !!p.lights
    blink.forEach((part, i) => (part.visible = p.blink === i * 2 - 1 && clock % 1 < 0.54))
    flame.visible = !!p.boost
    flame.scale.z = 1 + Math.sin(clock * 35) * 0.041
    flame.position.z = 2.36 * (1 - flame.scale.z)
    for (const w of wheels) {
      if (w.hub.position.z < 0) {
        const a = p.frontAngle ?? p.steer * 0.35
        const inner = Math.sign(w.hub.position.x) * Math.sign(a)
        w.hub.rotation.y = -Math.atan(Math.tan(a) / (1 - inner * 0.28 * Math.abs(Math.tan(a))))
      }
      w.tire.rotation.x -= (p.v * dt) / r
    }
  }
  return { root, update, damage, coat, windows: glass }
}
// Cloned traffic cars share geometry and materials. Only transforms and
// individual light groups vary between simultaneous road users.
export function poseTraffic(root, p, dt, clock, lights = false) {
  root.position.set(p.x, p.h + 0.052, p.z)
  root.rotation.set(p.slope || 0, -p.yaw, 0, 'YXZ')
  const body = root.children[0]
  body.rotation.set(p.pitch || 0, 0, p.roll || 0)
  for (const part of body.children) {
    if (part.name === 'brake') part.visible = !!p.brake
    if (part.name === 'head') part.visible = p.lights ?? lights
    if (part.name === 'left' || part.name === 'right')
      part.visible = (part.name === 'left' ? -1 : 1) === p.blink && clock % 1 < 0.54
  }
  for (const w of root.children) if (w.name === 'rim') w.rotation.x -= ((p.v || 0) * dt) / w.userData.radius
}
// Contoured leather grips turn with the rim. Each sleeve pivots from
// its wrist to a fixed elbow below the camera as steering changes.
function gloves(root, column, leather) {
  const hands = new Panels()
  const gloves = []
  for (const s of [-1, 1]) {
    const path = (p) => p.map(([x, y, z]) => [s * x, y, z])
    const glove = 0x242935,
      panel = 0x383f4a
    const contour = [
      [0.202, -0.055, 0.059, 0.042, 0.029],
      [0.187, -0.037, 0.046, 0.044, 0.033],
      [0.172, -0.012, 0.034, 0.047, 0.033],
      [0.164, 0.027, 0.028, 0.048, 0.033],
      [0.162, 0.047, 0.022, 0.041, 0.023],
      [0.161, 0.057, 0.011, 0.035, 0.018],
      [0.161, 0.06, 0.008, 0.019, 0.006],
    ]
    function loop(x, y, z, r, w) {
      return Array.from({ length: 16 }, (_, i) => {
        const a = (tau * i) / 16
        return [s * (x + r * Math.cos(a)), y, z + w * Math.sin(a)]
      })
    }
    hands.grid(
      leather,
      contour.map((v) => loop(...v)),
      1,
      true,
      s < 0,
      glove
    )
    for (let j = 0; j < 4; j++) {
      const y = 0.043 - 0.019 * j
      const dz = 0.009 - Math.abs(1.5 - j) * 0.002
      const x = 0.157 - 0.002 * Math.abs(1 - j)
      hands.tube(
        leather,
        path([
          [x + 0.015, y, 0.043],
          [x + 0.032, y, 0.021],
          [x + 0.023, y, -0.012],
          [x + 0.001, y, -0.029],
          [x - 0.015, y, -0.024],
          [x - 0.023, y, -0.012],
        ]),
        [0.011, 0.011, dz + 0.002, dz + 0.002, dz, 0.006],
        8,
        panel
      )
    }
    hands.tube(
      leather,
      path([
        [0.162, -0.024, 0.034],
        [0.137, 0.001, 0.033],
        [0.126, 0.024, 0.026],
        [0.119, 0.051, 0.016],
        [0.117, 0.058, 0.01],
      ]),
      [0.025, 0.021, 0.017, 0.014, 0.008],
      10,
      0x313542
    )
    hands.tube(
      leather,
      path([
        [0.158, -0.018, 0.055],
        [0.139, 0.002, 0.051],
        [0.128, 0.021, 0.041],
        [0.119, 0.049, 0.03],
      ]),
      0.0015,
      6,
      0xd3d5da
    )
    for (let j = 0; j < 3; j++) {
      const x = 0.154 + 0.012 * j
      hands.tube(
        leather,
        path([
          [x + 0.016, -0.025, 0.071],
          [x, 0.019, 0.062],
          [x - 0.001, 0.034, 0.057],
        ]),
        0.0028,
        5,
        j === 0 ? 0x8b96a4 : 0x13161b
      )
    }
    for (const [off, rad, tint] of [
      [-0.007, 0.006, 0x12151c],
      [0.002, 0.002, 0xe4e7ed],
      [0.009, 0.003, 0x9c3319],
    ]) {
      const band = loop(0.192, -0.045 + off, 0.055, 0.044, 0.035)
      hands.tube(leather, [...band, band[0]], rad, 7, tint)
    }
    const sleeve = group(root)
    const sleeveForm = new Panels()
    const bands = [
      [0, 0.038],
      [0.044, 0.045],
      [0.087, 0.048],
      [0.112, 0.053],
      [0.148, 0.054],
      [0.23, 0.067],
      [0.46, 0.078],
    ]
    sleeveForm.grid(
      leather,
      bands.map(([z, r]) =>
        Array.from({ length: 18 }, (_, i) => [
          r * Math.cos((tau * i) / 18),
          0.94 * r * Math.sin((tau * i) / 18),
          z,
        ])
      ),
      1,
      true,
      false,
      0x161b26
    )
    sleeveForm.tube(
      leather,
      bands.map(([z, r]) => [-s * r, 0, z]),
      0.003,
      6,
      0x6e7381
    )
    sleeveForm.build(sleeve, false)
    gloves.push({
      sleeve,
      wrist: new T.Vector3(s * 0.195, -0.045, 0.052),
      elbow: new T.Vector3(s * 0.334, -0.455, -0.168),
    })
  }
  hands.build(column, false)
  const axis = new T.Vector3(),
    up = new T.Vector3(0, 0, 1)
  return () => {
    column.updateMatrix()
    for (const { sleeve, wrist, elbow } of gloves) {
      sleeve.position.copy(wrist).applyMatrix4(column.matrix)
      axis.subVectors(elbow, sleeve.position)
      sleeve.scale.z = axis.length() / 0.46
      sleeve.quaternion.setFromUnitVectors(up, axis.normalize())
    }
  }
}

function dashboardDetail(b, panels, leather, silver, ring) {
  // Stitched brow, sculpted surrounds, adjustable vent slats.
  for (const side of [-1, 1]) {
    for (const [x, w] of [
      [0.302, 0.077],
      [0.565, 0.062],
    ]) {
      if (side < 0) continue
      const loop = (k, z) =>
        [
          [-1, 0],
          [-0.874, 0.75],
          [-0.716, 1],
          [0.672, 1],
          [0.801, 0.78],
          [1, -0.22],
          [0.971, -0.62],
          [0.861, -1],
          [-0.773, -1],
          [-0.93, -0.63],
          [-1, 0],
        ].map(([a, t]) => [side * (x + a * k * w), -0.235 + 0.031 * t * k, z])
      panels.grid(
        leather,
        [loop(1.28, -0.689), loop(1.17, -0.616), loop(1.08, -0.604), loop(0, -0.609)],
        1,
        false,
        false,
        0x10151e
      )
      panels.tube(silver, loop(1, -0.6), 0.0035, 8, 0x989ea2)
      panels.tube(leather, loop(1.157, -0.609), 0.002, 6, 0x343942)
      for (let i = 0; i < 4; i++) {
        const y = -0.216 - 0.012 * i
        b.box(side * x, y, -0.605, w * 1.64, 0.002, 0.019, 0x505864, silver)
      }
      b.box(side * x, -0.237, -0.591, 0.028, 0.007, 0.01, 0xa5a9ac, silver)
    }
    for (let i = 0; i < 48; i++) {
      const x = 0.219 + i * 0.009
      const pt = (t) => [side * t, -0.194 - 0.006 * t, -0.731 - 0.173 * t * t]
      panels.tube(leather, [pt(x), pt(x + 0.005)], 0.0011, 4, 0xb1ac9e)
    }
    for (const [dy, material, color] of [
      [0, leather, 0x2b323d],
      [-0.032, silver, 0x80868e],
      [-0.041, ring, 0xffffff],
    ]) {
      const rail = [
        [0.206, -0.28, -0.615],
        [0.418, -0.28, -0.623],
        [0.534, -0.278, -0.636],
        [0.713, -0.225, -0.653],
        [0.889, -0.251, -0.591],
      ]
      panels.tube(
        material,
        rail.map(([x, y, z]) => [side * x, y + dy, z]),
        material === leather ? 0.025 : 0.0024,
        9,
        color
      )
    }
    const wing = [
      [0.66, -0.31, -0.732],
      [0.659, -0.27, -0.69],
      [0.705, -0.259, -0.585],
      [0.751, -0.313, -0.44],
      [0.671, -0.444, -0.331],
    ]
    panels.grid(
      leather,
      wing.map(([x, y, z]) => [
        [side * (x - 0.048), y, z],
        [side * x, y + 0.028, z],
        [side * (x + 0.057), y - 0.077, z],
        [side * (x - 0.093), y - 0.134, z],
      ]),
      2,
      false,
      false,
      0x222732
    )
    panels.tube(
      silver,
      wing.map(([x, y, z]) => [side * (x - 0.043), y - 0.007, z]),
      0.004,
      7,
      0xadb0b8
    )
  }
}

// Cockpit geometry stays in driver space. Only the wheel and paddle
// assembly turn. The instrument texture is reused at constant RPM.
export function cockpit(cam) {
  const root = group(cam),
    b = new Geo(),
    panels = new Panels()
  const leather = std({ side: T.DoubleSide, roughness: 0.76, emissive: 0x080b10, emissiveIntensity: 0.74 })
  const silver = std({ side: T.DoubleSide, metalness: 0.77, roughness: 0.272, emissive: 0x181c22 })
  const ring = led(0x368aa8, 0.55)
  const sweep = Array.from({ length: 39 }, (_, i) => {
    const x = -1.9 + i * 0.1
    return [x, -0.217 + 0.047 * Math.exp(-44 * x * x), -0.76 - 0.18 * Math.min(1.58, x * x)]
  })
  panels.grid(
    leather,
    sweep.map(([x, y, z]) => [
      [x, y - 0.026, z - 0.406],
      [x, y + 0.012, z - 0.08],
      [x, y + 0.008, z],
      [x, y - 0.017, z + 0.083],
      [x, y - 0.071, z + 0.109],
      [x, y - 0.1, z + 0.086],
      [x, -0.49, z + 0.142],
    ]),
    2,
    false,
    false,
    0x20262e
  )
  for (const h of [-0.062, -0.071, -0.109]) {
    panels.tube(
      h === -0.071 ? ring : silver,
      sweep.map(([x, y, z]) => [x, y + h, z + 0.111]),
      h === -0.109 ? 0.006 : 0.0022,
      8,
      0xc5cbd5
    )
  }
  for (const s of [-1, 1]) {
    panels.tube(
      leather,
      [
        [s * 0.758, -0.344, -0.868],
        [s * 0.7, -0.13, -0.792],
        [s * 0.57, 0.216, -0.594],
        [s * 0.48, 0.37, -0.491],
      ],
      [0.088, 0.069, 0.049, 0.039],
      12,
      0x141923
    )
    panels.tube(
      silver,
      [
        [s * 0.698, -0.266, -0.882],
        [s * 0.649, -0.128, -0.763],
        [s * 0.532, 0.222, -0.585],
        [s * 0.445, 0.369, -0.486],
      ],
      0.007,
      6,
      0x838389
    )
  }
  dashboardDetail(b, panels, leather, silver, ring)
  const lip = [
    [-0.211, -0.276, -0.623],
    [-0.2, -0.185, -0.612],
    [-0.155, -0.149, -0.604],
    [-0.068, -0.131, -0.613],
    [0, -0.128, -0.621],
    [0.068, -0.131, -0.613],
    [0.155, -0.149, -0.604],
    [0.2, -0.185, -0.612],
    [0.211, -0.276, -0.623],
  ]
  panels.grid(
    leather,
    lip.map(([x, y, z]) => [
      [x, y - 0.025, z - 0.198],
      [x, y + 0.009, z - 0.045],
      [x, y, z],
      [x, y - 0.012, z + 0.012],
      [x, -0.33, z + 0.009],
    ]),
    2,
    false,
    false,
    0x151a24
  )
  panels.tube(silver, lip, 0.0035, 8, 0x444a53)
  panels.build(root, false)
  b.build(root, false)
  const gauge = texture(768, 280, () => {}),
    ctx = gauge.image.getContext('2d')
  add(
    root,
    new T.Mesh(new T.PlaneGeometry(0.27, 0.11), new T.MeshBasicMaterial({ map: gauge, toneMapped: false })),
    0,
    -0.212,
    -0.572
  )
  const column = group(root, 0, -0.249, -0.484)
  const steerHands = gloves(root, column, leather)
  const rim = Array.from({ length: 73 }, (_, i) => {
    const a = (tau * i) / 72
    return [0.151 * Math.cos(a), Math.max(-0.12, 0.148 * Math.sin(a)), 0.005 * Math.cos(2 * a)]
  })
  panels.tube(
    leather,
    rim,
    rim.map(([x, y]) => 0.0145 + 0.005 * Math.abs(x / 0.15) ** 5),
    12,
    0x252930
  )
  panels.tube(
    silver,
    rim.map(([x, y, z]) => [x * 0.917, y * 0.917, z + 0.012]),
    0.0015,
    6,
    0x8b8d91
  )
  panels.tube(ring, rim.slice(17, 20), 0.0172, 12)
  for (const s of [-1, 1]) {
    const bridge = [
      [0.038, -0.007],
      [0.083, 0.001],
      [0.117, 0.008],
      [0.145, 0.016],
    ]
    panels.grid(
      leather,
      bridge.map(([x, y]) => [
        [x * s, y + 0.021, 0.014],
        [x * s, y + 0.017, 0.036],
        [x * s, y - 0.006, 0.04],
        [x * s, y - 0.029, 0.015],
      ]),
      1,
      false,
      false,
      0x232630
    )
    panels.tube(
      silver,
      bridge.map(([x, y]) => [x * s, y - 0.013, 0.039]),
      0.005,
      8,
      0x929baa
    )
    panels.tube(
      silver,
      [
        [s * 0.02, -0.03, 0.033],
        [s * 0.024, -0.074, 0.026],
        [s * 0.01, -0.109, 0.012],
      ],
      0.008,
      6,
      0x929baa
    )
    for (let k = 0; k < 3; k++)
      b.box(s * (0.07 + k * 0.014), 0.008, 0.039, 0.009, 0.004, 0.003, 0xaac4cb, neon)
    panels.tube(
      silver,
      [
        [s * 0.113, -0.007, -0.026],
        [s * 0.105, 0.047, -0.022],
        [s * 0.091, 0.089, -0.027],
      ],
      0.009,
      7,
      0xa4a9b2
    )
  }
  const center = (r, z) =>
    Array.from({ length: 44 }, (_, i) => {
      const a = (tau * i) / 44
      return [r * Math.cos(a) * (1 + 0.075 * Math.sin(a)), r * Math.sin(a), z]
    })
  panels.grid(
    leather,
    [center(0.049, 0), center(0.052, 0.02), center(0.05, 0.041), center(0.039, 0.048), center(0.001, 0.049)],
    1,
    true,
    false,
    0x191e25
  )
  panels.grid(
    silver,
    [center(0.039, 0.046), center(0.038, 0.049), center(0.036, 0.049)],
    0,
    true,
    false,
    0x969ca7
  )
  panels.grid(
    leather,
    [center(0.036, 0.049), center(0.034, 0.05), center(0, 0.051)],
    0,
    true,
    false,
    0x12171c
  )
  for (let k = 0; k < 72; k++) {
    const at = ([x, y, z]) => [x * 0.938, y * 0.938, z + 0.012]
    const a = at(rim[k]),
      v = at(rim[k + 1])
    panels.tube(leather, [a, v.map((x, l) => 0.7 * x + 0.3 * a[l])], 0.001, 4, 0xc76a4a)
  }
  for (let s of [-1, 1])
    panels.tube(
      silver,
      [
        [s * 0.016, 0.012, 0.053],
        [-s * 0.016, -0.012, 0.053],
      ],
      0.0037,
      6,
      0xe7ebf1
    )
  panels.build(column, false)
  b.build(column, false)
  let previous = ''
  return {
    root,
    update(p, aspect, model = 0) {
      const tint = model === 1 && p.lights ? 0xff2683 : 0x368aa8
      ring.color.setHex(tint)
      ring.emissive.setHex(tint)
      ring.emissiveIntensity = p.lights ? 2.3 : 0.55
      root.scale.y = Math.min(1.06, 0.83 + aspect * 0.14)
      root.scale.x = root.scale.y
      column.rotation.z = -(p.frontAngle ?? p.steer * 0.4) * 3.71
      root.rotation.z = -p.roll * 0.34
      root.position.y = -p.pitch * 0.074
      root.position.z = 0.017 * (p.longitudinal || 0)
      steerHands()
      const speed = Math.round(Math.abs(p.v) * 3.6),
        rpm = Math.round(p.rpm / 80)
      const sig = [speed, rpm, p.gear, p.lights, p.blink, model].join('/')
      if (sig === previous) return
      previous = sig
      const bg = ctx.createLinearGradient(0, 0, 0, 280)
      bg.addColorStop(0, '#090d12')
      bg.addColorStop(0.58, '#16202d')
      bg.addColorStop(1, '#04070e')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, 768, 280)
      ctx.textAlign = 'center'
      const text = (a, x, y, n, c = '#e8fbff') => {
        ctx.font = 'bold ' + n + 'px sans-serif'
        ctx.fillStyle = c
        ctx.fillText(a, x, y)
      }
      for (const [x, value] of [
        [179, speed / 330],
        [589, rpm / 100],
      ]) {
        for (let j = 0; j < 49; j++) {
          const a = 0.78 * Math.PI + (j * Math.PI * 1.44) / 48
          ctx.beginPath()
          ctx.lineWidth = j % 6 ? 8 : 14
          ctx.strokeStyle = j / 48 < value ? (j > 38 ? '#ff4241' : '#59e9ff') : '#49576b'
          ctx.arc(x, 144, 100, a, a + 0.066)
          ctx.stroke()
        }
      }
      text(speed, 179, 155, 69)
      text('KM/H', 179, 186, 21, '#a8cde2')
      text((rpm * 0.08).toFixed(1), 589, 155, 63)
      text('RPM  ×  1000', 589, 186, 18, '#a8cde2')
      text(p.gear < 0 ? 'R' : p.gear, 384, 166, 94)
      text(cars[model].name.toUpperCase(), 384, 211, 24, '#b5b9c8')
      if (p.lights) text('◖≡', 384, 77, 32, '#5cf3d0')
      if (p.blink) text(p.blink < 0 ? '◀' : '▶', 384 + p.blink * 66, 82, 40, '#5dff97')
      gauge.needsUpdate = true
    },
  }
}
