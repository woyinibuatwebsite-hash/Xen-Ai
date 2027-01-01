import { sheltered } from './trips.js'
import { clamp } from './network.js'
const holds = {
  KeyW: 'gas',
  ArrowUp: 'gas',
  KeyS: 'brake',
  ArrowDown: 'brake',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'stop',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
  KeyH: 'horn',
}
const pressed = {
  KeyE: 'interact',
  KeyC: 'cam',
  KeyL: 'lights',
  KeyZ: 'bl',
  KeyX: 'br',
  KeyQ: 'down',
  KeyF: 'up',
  KeyM: 'map',
  KeyB: 'activities',
}
export function inputs(g, active, act, photo, redraw) {
  const keys = new Set(),
    fingers = new Map()
  let drag, turn
  const wheel = document.getElementById('wheel')
  let wheelValue = 0
  function rotate(value) {
    wheelValue = clamp(value, -1, 1)
    wheel.firstElementChild.style.transform = 'rotate(' + wheelValue * 132 + 'deg)'
  }
  wheel.onpointerdown = (e) => {
    if (turn || !active()) return
    e.preventDefault()
    const { left, top, width, height } = wheel.getBoundingClientRect()
    const x = left + width / 2,
      y = top + height / 2
    turn = {
      id: e.pointerId,
      x,
      y,
      dx: e.clientX,
      r: width * 0.46,
      angle: Math.atan2(e.clientY - y, e.clientX - x),
      slide: Math.hypot(e.clientY - y, e.clientX - x) < 0.28 * width,
      total: 0,
    }
    wheel.setPointerCapture(e.pointerId)
    wheel.classList.add('turning')
  }
  wheel.onpointermove = (e) => {
    if (e.pointerId !== turn?.id) return
    if (turn.slide) return rotate((e.clientX - turn.dx) / turn.r)
    const a = Math.atan2(e.clientY - turn.y, e.clientX - turn.x)
    const diff = a - turn.angle
    turn.total = clamp(turn.total + Math.atan2(Math.sin(diff), Math.cos(diff)), -2.3, 2.3)
    turn.angle = a
    rotate(turn.total / 2.3)
  }
  function releaseWheel() {
    turn = null
    wheel.classList.remove('turning')
    rotate(0)
  }
  wheel.onlostpointercapture =
    wheel.onpointerup =
    wheel.onpointercancel =
      (e) => {
        if (e.pointerId === turn?.id) releaseWheel()
      }
  const down = (name) =>
    [...keys].some((k) => holds[k] === name) || [...fingers.values()].some((t) => t.dataset.hold === name)
  function read() {
    return {
      x: turn ? wheelValue : Number(down('right')) - Number(down('left')),
      gas: down('gas'),
      back: down('brake'),
      stop: down('stop'),
      boost: down('boost'),
      horn: down('horn'),
    }
  }
  function clear() {
    releaseWheel()
    keys.clear()
    for (const t of fingers.values()) t.classList.remove('down')
    fingers.clear()
    drag = null
  }
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const code = e.code
    if (code === 'Escape') {
      if (!e.repeat) act('escape')
      return
    }
    if (!active()) {
      if (!e.repeat && ['map', 'activities'].includes(pressed[code])) act('toggle-' + pressed[code])
      return
    }
    if (holds[code] || pressed[code]) e.preventDefault()
    if (holds[code]) keys.add(code)
    if (!e.repeat && pressed[code]) act(pressed[code])
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  for (const t of document.querySelectorAll('[data-hold]')) {
    t.onpointerdown = (e) => {
      if (!active()) return
      e.preventDefault()
      t.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId, t)
      t.classList.add('down')
    }
    t.onpointerup =
      t.onpointercancel =
      t.onlostpointercapture =
        (e) => {
          fingers.delete(e.pointerId)
          if (!down(t.dataset.hold)) t.classList.remove('down')
        }
  }
  function camera(el) {
    el.oncontextmenu = (e) => e.preventDefault()
    el.onpointerdown = (e) => {
      if ((!active() && !photo()) || drag) return
      drag = e
      el.setPointerCapture(e.pointerId)
    }
    el.onpointermove = (e) => {
      if (drag?.pointerId !== e.pointerId || (!active() && !photo())) return
      const rate = (g.s.sense * 4.3) / Math.max(560, innerWidth)
      g.camYaw += (e.clientX - drag.clientX) * rate
      g.camPitch = clamp(g.camPitch + (e.clientY - drag.clientY) * rate * 0.61, -0.33, 0.62)
      drag = e
      g.look = 2
      redraw()
    }
    el.ondblclick = () => {
      g.camYaw = g.camPitch = 0
      redraw()
    }
    el.onpointerup =
      el.onpointercancel =
      el.onlostpointercapture =
        (e) => {
          if (drag?.pointerId === e.pointerId) drag = null
        }
  }
  return { read, clear, camera }
}
export function motorAudio(s, toast) {
  let ctx,
    main,
    base,
    growl,
    buzz,
    lowpass,
    engine,
    horn,
    road,
    wind,
    rollers,
    roadFilter,
    muffle,
    tunnel,
    hiss,
    rubber,
    shiftSound,
    lastGear,
    last = 0
  const tone = (wave, n, level, target) => {
    const o = ctx.createOscillator(),
      gain = ctx.createGain()
    o.type = wave
    o.frequency.value = n
    gain.gain.value = level
    o.connect(gain).connect(target)
    o.start()
    return o
  }
  function init() {
    if (!s.volume) return
    try {
      if (!ctx) {
        ctx = new AudioContext()
        main = ctx.createGain()
        main.gain.value = 0
        const limit = ctx.createDynamicsCompressor()
        limit.threshold.value = -10
        limit.ratio.value = 5
        main.connect(limit).connect(ctx.destination)
        engine = ctx.createGain()
        muffle = ctx.createBiquadFilter()
        muffle.type = 'lowpass'
        engine.connect(muffle).connect(main)
        // Early wall reflections decay in two staggered taps.
        tunnel = ctx.createGain()
        tunnel.gain.value = 0
        muffle.connect(tunnel)
        for (const delay of [0.069, 0.149]) {
          const echo = ctx.createDelay(0.4),
            feedback = ctx.createGain(),
            filter = ctx.createBiquadFilter()
          echo.delayTime.value = delay
          filter.frequency.value = 1450
          feedback.gain.value = delay < 0.1 ? 0.39 : 0.26
          tunnel.connect(echo).connect(filter).connect(feedback)
          feedback.connect(echo)
          feedback.connect(main)
        }
        lowpass = ctx.createBiquadFilter()
        lowpass.type = 'lowpass'
        lowpass.connect(engine)
        base = tone('sawtooth', 50, 0.19, lowpass)
        rollers = tone('triangle', 30, 0.26, lowpass)
        const real = Float32Array.from([0, 0, 0.16, -0.09, 0.17, 0.13, -0.13, 0.19, -0.08, 0.05, 0.08])
        const imag = Float32Array.from([0, 0.4, 0.51, 0.12, 0.32, 0.12, 0.08, 0.09, 0.04, 0.02, 0.016])
        base.setPeriodicWave(ctx.createPeriodicWave(real, imag))
        growl = tone('triangle', 100, 0.34, lowpass)
        buzz = tone('sawtooth', 56, 0.14, lowpass)
        horn = ctx.createGain()
        horn.gain.value = 0
        horn.connect(main)
        tone('square', 359, 0.14, horn)
        tone('triangle', 453, 0.26, horn)
        let buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
          arr = buffer.getChannelData(0)
        for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1
        road = ctx.createBufferSource()
        road.buffer = buffer
        road.loop = true
        function noiseBand(f, q) {
          const band = ctx.createBiquadFilter(),
            gain = ctx.createGain()
          band.type = 'bandpass'
          band.frequency.value = f
          band.Q.value = q
          gain.gain.value = 0
          road.connect(band).connect(gain).connect(main)
          return gain
        }
        hiss = noiseBand(4230, 1.72)
        rubber = noiseBand(1390, 5.5)
        shiftSound = noiseBand(189, 0.78)
        const band = (roadFilter = ctx.createBiquadFilter())
        band.type = 'bandpass'
        band.frequency.value = 852
        wind = ctx.createGain()
        wind.gain.value = 0
        road.connect(band).connect(wind).connect(main)
        road.start()
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    } catch {
      toast('Audio tidak tersedia di browser ini')
    }
  }
  const set = (a, v) => {
    a.cancelScheduledValues(ctx.currentTime)
    a.setTargetAtTime(v, ctx.currentTime, 0.034)
  }
  function play(g, input) {
    if (!main) return
    const { p } = g,
      cylinders = [6, 4, 6, 10, 4, 12][g.carId],
      rate = Math.min(425, (p.rpm * cylinders) / 120),
      speed = clamp(Math.abs(p.v) / 70, 0, 1),
      tunnelNow = sheltered(g.road),
      wet = g.weather === 3 && !tunnelNow,
      cabin = s.cam === 2
    if (lastGear !== p.gear && lastGear !== undefined && p.v > 4) {
      shiftSound.gain.cancelScheduledValues(ctx.currentTime)
      shiftSound.gain.setValueAtTime(0.51, ctx.currentTime)
      shiftSound.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16)
    }
    lastGear = p.gear
    set(muffle.frequency, cabin ? 954 : 3980)
    const load = p.shiftTime ? 0.39 : input.gas ? 1 : 0.56
    const pulse = Math.sin(g.clock * 41) * 0.004 + Math.sin(g.clock * 18) * 0.008
    const thump = clamp(Math.abs(p.heaveRate ?? 0) * 0.39 + (p.rattle || 0) * 0.26, 0, 0.35)

    set(tunnel.gain, tunnelNow ? 0.81 : 0.035)
    set(hiss.gain, wet ? (0.093 + 0.19 * speed) * (cabin ? 0.63 : 1) : 0.014 * speed)
    set(rubber.gain, (wet ? 0.32 : 0.65) * Math.abs(p.slip))
    set(roadFilter.frequency, 392 + speed * 745 + (wet ? 530 : 0))
    set(rollers.frequency, 19 + p.rpm / 94)
    set(main.gain, s.volume * 0.007)
    set(engine.gain, g.current().fuel > 0 && g.current().damage < 100 ? load * 0.79 : 0)
    set(base.frequency, rate * (1 + pulse))
    set(growl.frequency, rate * 1.986)
    set(buzz.frequency, rate * (g.carId === 2 ? 0.493 : 0.508))
    set(lowpass.frequency, 53 + rate * (input.gas ? 4.21 : 2.12) + (p.boost ? 460 : 0))
    set(horn.gain, input.horn ? 1 : 0)
    set(
      wind.gain,
      thump +
        0.0028 * Math.abs(p.v) +
        (input.stop && Math.abs(p.v) > 3 ? 0.29 : 0) +
        (wet ? 0.08 : 0) +
        g.hit * 0.86
    )
    set(road.playbackRate, p.boost ? 2.5 : 0.76 + Math.abs(p.v) / 55)
    if (g.race?.wait > 0) {
      let n = Math.ceil(g.race.wait)
      if (n !== last) {
        const gain = ctx.createGain()
        gain.gain.value = 0.15
        gain.connect(main)
        const note = tone('sine', n === 1 ? 880 : 540, 1, gain)
        note.stop(ctx.currentTime + 0.11)
        note.onended = () => gain.disconnect()
      }
      last = n
    } else last = 0
  }
  return {
    init,
    play,
    pause: () => {
      if (main) set(main.gain, 0)
      lastGear = undefined
    },
  }
}
