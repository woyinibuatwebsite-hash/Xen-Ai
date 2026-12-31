// A still frame until the player drags the model or changes a part. One
// context is reused across visits, including when switching from the dealer.
import * as T from './three.js'
import { add, texture, dispose } from './geo.js'
import { vehicle } from './motor.js'
import { cars, palette } from './drive.js'

function lighting() {
  const map = texture(1024, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    for (const [k, v] of [
      [0, '#6f829e'],
      [0.22, '#eef6ff'],
      [0.34, '#546176'],
      [0.47, '#171921'],
      [0.5, '#75849b'],
      [0.525, '#202334'],
      [0.58, '#393949'],
      [1, '#0b0c11'],
    ])
      grad.addColorStop(k, v)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    for (const x of [47, 334, 591, 853]) {
      ctx.fillStyle = '#090b0f'
      ctx.fillRect(x - 32, 126, 150, 123)
      ctx.fillStyle = '#f6fbff'
      ctx.fillRect(x - 32, 128, 144, 36)
      ctx.fillRect(x + 32, 201, 18, 64)
      ctx.fillRect(x + 55, 201, 4, 64)
      ctx.fillStyle = '#c8d1ff'
      ctx.fillRect(x - 7, 170, 104, 5)
      ctx.fillStyle = '#ffe5bf'
      ctx.fillRect(x + 100, 174, 13, 68)
    }
  })
  map.mapping = T.EquirectangularReflectionMapping
  return map
}

export function studio() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  const camera = new T.PerspectiveCamera(25, 2, 0.1, 60)
  const scene = new T.Scene()
  scene.environment = lighting()
  scene.environmentIntensity = 1.3
  add(scene, new T.HemisphereLight(0xe2eaff, 0xccbcc3, 1.45))
  for (const [x, y, z, col, power] of [
    [2, 5, 3, 0xffe8d5, 2.4],
    [-5, 3, -2, 0xc3e8ff, 3.25],
    [2, 0.8, -7, 0xe4f1ff, 1.1],
  ]) {
    add(scene, new T.DirectionalLight(col, power), x, y, z)
  }
  const wash = texture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.59, '#ffffffcc')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  })
  const glow = add(
    scene,
    new T.Mesh(
      new T.PlaneGeometry(3.75, 6.2),
      new T.MeshBasicMaterial({
        map: wash,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    ),
    0,
    0.049,
    0,
  )
  glow.rotation.x = -Math.PI / 2
  let car,
    key,
    id,
    yaw = -1.03,
    pitch = 0.215
  const materials = new Map()
  function model(i, opts) {
    const stamp = [i, opts.rim, opts.wing].join('/')
    if (key !== stamp) {
      if (car) dispose(car.root)
      key = stamp
      id = i
      car = vehicle(scene, i, opts, true)
      car.update(
        {
          x: 0,
          z: 0,
          yaw: 0,
          h: 0,
          lift: 0,
          roll: 0,
          steer: 0,
          v: 0,
          lights: true,
          boost: false,
          brake: false,
          blink: 0,
        },
        0,
        0,
      )
      car.root.position.y = 0
      // Use studio reflections only. Don't reference the driving renderer's
      // live cube target in a second WebGL context.
      car.root.traverse((o) => {
        const m = o.material
        if (!m || (m !== car.coat && !m.userData.window)) return
        if (!materials.has(m)) materials.set(m, m.clone())
        o.material = materials.get(m)
        if (m === car.coat) o.material.userData.previewPaint = true
      })
    }
    car.root.traverse((o) => {
      if (o.material?.userData.previewPaint) o.material.color.setHex(palette[opts.color])
    })
    glow.visible = !!opts.neon
    if (glow.visible)
      glow.material.color.setHex([0, 0x12ceff, 0xbd39ff, 0xff244e][opts.neon]).multiplyScalar(0.84)
  }
  function render(w, h, angle = yaw, elevation = pitch) {
    yaw = angle
    pitch = elevation
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const height = cars[id].height,
      cy = height * 0.49
    const reach = Math.abs(Math.sin(yaw)),
      fore = Math.abs(Math.cos(yaw))
    const halfWidth = 1.09 * fore + 2.38 * reach
    const depth = 2.38 * fore + 1.02 * reach
    const vertical = height * 0.53 + depth * Math.sin(pitch) * 0.72 + 0.13
    const distance =
      Math.max((halfWidth / camera.aspect) * 1.09, vertical) / Math.tan((camera.fov * Math.PI) / 360) +
      0.78 * depth
    const radius = distance * Math.cos(pitch)
    camera.position.set(Math.sin(yaw) * radius, cy + distance * Math.sin(pitch), Math.cos(yaw) * radius)
    camera.lookAt(0, cy - 0.078, 0)
    renderer.render(scene, camera)
  }
  function turn(dx, dy) {
    render(canvas.width, canvas.height, yaw + dx, Math.max(0.02, Math.min(0.82, pitch + dy)))
  }
  // Match the drawing buffer to the visible size after a phone rotates.
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => {
      if (car && canvas.isConnected && canvas.clientWidth) {
        const [w, h] = size(canvas)
        if (w !== canvas.width || h !== canvas.height) render(w, h)
      }
    }).observe(canvas)
  }
  return { canvas, model, render, turn }
}

function size(canvas) {
  const ratio = Math.min(2, Math.max(1.5, window.devicePixelRatio))
  return [
    Math.max(160, Math.round(canvas.clientWidth * ratio)),
    Math.max(112, Math.round(canvas.clientHeight * ratio)),
  ]
}
let display
export function showCar(node, index, options) {
  if (display === undefined) display = studio()
  if (!display) return
  const { canvas, model, render } = display
  model(index, options)
  canvas.className = 'car-preview rotatable'
  canvas.tabIndex = 0
  canvas.setAttribute(
    'aria-label',
    cars[index].name + ' 3D. Geser atau pakai tombol panah untuk memutar mobil.',
  )
  node.replaceWith(canvas)
  render(...size(canvas))
  let pointer,
    x,
    y,
    spin = 0,
    tilt = 0,
    queued = false
  function turn(dx, dy) {
    spin += dx
    tilt += dy
    if (queued) return
    queued = true
    requestAnimationFrame(() => {
      queued = false
      if (canvas.isConnected) display.turn(spin, tilt)
      spin = tilt = 0
    })
  }
  canvas.onpointerdown = (e) => {
    pointer = e.pointerId
    canvas.setPointerCapture(pointer)
    x = e.clientX
    y = e.clientY
  }
  canvas.onpointermove = (e) => {
    if (pointer !== e.pointerId) return
    turn((x - e.clientX) * 0.015, (e.clientY - y) * 0.005)
    x = e.clientX
    y = e.clientY
  }
  canvas.onlostpointercapture = () => (pointer = null)
  canvas.onkeydown = (e) => {
    const move = { ArrowLeft: [0.23, 0], ArrowRight: [-0.23, 0], ArrowUp: [0, 0.07], ArrowDown: [0, -0.07] }[
      e.key
    ]
    if (move) {
      turn(...move)
      e.preventDefault()
    }
  }
}
