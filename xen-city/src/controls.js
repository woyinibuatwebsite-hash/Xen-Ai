import { $ } from './icons.js'
import { clamp } from './map.js'
export function controls(get, active, command, canLook = active) {
  const pressed = new Set(),
    pointers = new Map(),
    stick = $('#stick'),
    knob = $('#stick i'),
    surface = $('#game')
  const joystick = { x: 0, y: 0 }
  let finger = null,
    look = null
  const resetStick = () => {
    finger = null
    joystick.x = joystick.y = 0
    knob.style.transform = ''
  }
  function clear() {
    look = null
    resetStick()
    pressed.clear()
    pointers.clear()
    document.querySelectorAll('[data-hold]').forEach((e) => e.classList.remove('on'))
  }
  function value() {
    let on = (key, ...codes) =>
      Number(
        codes.some((c) => pressed.has(c)) || [...pointers.values()].some((b) => b.dataset.hold === key),
      )
    return {
      x: clamp(joystick.x + on('right', 'KeyD', 'ArrowRight') - on('left', 'KeyA', 'ArrowLeft'), -1, 1),
      y: clamp(joystick.y + on('up', 'KeyW', 'ArrowUp') - on('down', 'KeyS', 'ArrowDown'), -1, 1),
      boost: on('boost', 'ShiftLeft', 'ShiftRight') && !!get().player.driving,
      fast: get().player.driving
        ? on('fast', 'Space')
        : on('fast', 'ShiftLeft', 'ShiftRight') || Math.hypot(joystick.x, joystick.y) > 0.945,
    }
  }
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code === 'Escape') {
      if (!e.repeat) command('escape')
      return
    }
    if (
      !active() ||
      ![
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'KeyE',
        'KeyF',
        'KeyJ',
        'KeyM',
        'KeyP',
        'KeyC',
        'KeyB',
        'KeyV',
        'Space',
        'ShiftLeft',
        'ShiftRight',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
      ].includes(e.code)
    )
      return
    e.preventDefault()
    pressed.add(e.code)
    if (!e.repeat) {
      const cmd = {
        KeyE: 'use',
        KeyF: 'use',
        KeyM: 'map',
        KeyJ: 'jobs',
        Space: 'jump',
        KeyP: 'pause',
        KeyC: 'camera',
        KeyB: 'club',
        KeyV: 'view',
      }[e.code]
      if (cmd) command(cmd)
    }
  })
  window.addEventListener('keyup', (e) => pressed.delete(e.code))
  window.addEventListener('blur', clear)
  window.addEventListener('resize', clear)
  surface.oncontextmenu = (e) => e.preventDefault()
  surface.onpointerdown = (e) => {
    if (!canLook()) return
    if (look) return
    surface.setPointerCapture(e.pointerId)
    look = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  surface.onpointermove = (e) => {
    if (!canLook() || look?.id !== e.pointerId) return
    const v = get().view,
      sens = e.pointerType === 'mouse' ? 0.005 : 3.14 / Math.max(310, innerWidth * 0.65)
    v.yaw += (e.clientX - look.x) * sens
    v.pitch = clamp(v.pitch + (e.clientY - look.y) * sens * 0.69, -0.337, 0.99)
    v.drag = 2.35
    look.x = e.clientX
    look.y = e.clientY
  }
  surface.addEventListener(
    'wheel',
    (e) => {
      if (canLook()) {
        e.preventDefault()
        const v = get().view
        v.zoom = clamp(v.zoom + e.deltaY * 0.00086, 0.58, !active() ? 3.45 : 1.82)
      }
    },
    { passive: false },
  )
  function drag(e) {
    if (e.pointerId !== finger) return
    const r = stick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2
    const d = Math.max(r.width * 0.38, Math.hypot(x, y))
    joystick.x = x / d
    joystick.y = -y / d
    knob.style.transform = `translate(${joystick.x * r.width * 0.29}px,${-joystick.y * r.height * 0.29}px)`
  }
  stick.onpointerdown = (e) => {
    if (finger !== null) return
    stick.setPointerCapture(e.pointerId)
    finger = e.pointerId
    drag(e)
  }
  stick.onpointermove = drag
  for (let b of document.querySelectorAll('[data-hold]')) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId)
      b.classList.add('on')
      pointers.set(e.pointerId, b)
    }
  }
  const end = (e) => {
    if (e.pointerId === finger) resetStick()
    if (e.pointerId === look?.id) look = null
    const released = pointers.get(e.pointerId)
    pointers.delete(e.pointerId)
    if (released && ![...pointers.values()].includes(released)) released.classList.remove('on')
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    document.addEventListener(event, end)
  return { clear, value }
}
export function audio(enabled) {
  let ctx,
    gain,
    engine,
    noise,
    master,
    last = 0
  function init() {
    if (!enabled() || !window.AudioContext) return
    if (!ctx) {
      try {
        ctx = new AudioContext()
      } catch {
        return
      }
      master = ctx.createGain()
      master.connect(ctx.destination)
      master.gain.value = 0.37
      engine = ctx.createOscillator()
      engine.type = 'triangle'
      gain = ctx.createGain()
      gain.gain.value = 0
      engine.connect(gain)
      gain.connect(master)
      engine.start()
      const waves = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      let data = waves.getChannelData(0),
        v = 0
      for (let i = 0; i < data.length; i++) {
        v = (v + 0.13 * (Math.random() - 0.5)) * 0.968
        data[i] = v
      }
      let wind = ctx.createBufferSource()
      wind.loop = true
      wind.buffer = waves
      noise = ctx.createGain()
      noise.gain.value = 0
      wind.connect(noise)
      noise.connect(master)
      wind.start()
    }
    ctx.resume().catch(() => {})
  }
  function ping(n) {
    if (!enabled()) return
    init()
    if (!ctx) return
    const notes = n === 1 ? [392, 494, 587, 784] : n === 0 ? [392, 587] : [522]
    notes.forEach((hz, i) => {
      const t = ctx.currentTime + i * 0.093,
        osc = ctx.createOscillator(),
        g = ctx.createGain()
      osc.frequency.value = hz
      osc.connect(g)
      g.connect(master)
      g.gain.setValueAtTime(0.18, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.37)
      osc.start(t)
      osc.stop(t + 0.39)
    })
  }
  function tick(p, wet) {
    if (!ctx) return
    const time = ctx.currentTime,
      speed = Math.abs(p?.velocity || 0)
    master.gain.setTargetAtTime(enabled() ? 0.37 : 0, time, 0.023)
    gain.gain.setTargetAtTime(p?.driving ? 0.19 : 0, time, 0.06)
    engine.frequency.setTargetAtTime(
      (p?.driving === 2 ? 68 : 39) + (speed % 11) * 6 + speed * 1.3,
      time,
      0.054,
    )
    noise.gain.setTargetAtTime(p ? 0.102 + wet * 0.33 + speed * 0.005 : 0, time, 0.08)
    if (p && !p.driving && speed > 1 && !p.y && time - last > 1.15 / speed && enabled()) {
      last = time
      const o = ctx.createOscillator(),
        g = ctx.createGain()
      o.frequency.value = 86
      o.connect(g)
      g.connect(master)
      g.gain.setValueAtTime(0.23, time)
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.073)
      o.start()
      o.stop(time + 0.078)
    }
  }
  return { init, ping, tick }
}
