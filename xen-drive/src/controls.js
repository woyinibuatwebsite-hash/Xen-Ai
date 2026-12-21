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
  let drag
  const down = (name) =>
    [...keys].some((k) => holds[k] === name) || [...fingers.values()].some((t) => t.dataset.hold === name)
  function read() {
    return {
      x: Number(down('right')) - Number(down('left')),
      gas: down('gas'),
      back: down('brake'),
      stop: down('stop'),
      boost: down('boost'),
      horn: down('horn'),
    }
  }
  function clear() {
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
        main.connect(ctx.destination)
        engine = ctx.createGain()
        engine.connect(main)
        lowpass = ctx.createBiquadFilter()
        lowpass.type = 'lowpass'
        lowpass.connect(engine)
        base = tone('sawtooth', 50, 0.24, lowpass)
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
        const band = ctx.createBiquadFilter()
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
      rate = 24 + p.rpm / 43
    set(main.gain, s.volume * 0.007)
    set(engine.gain, g.current().fuel > 0 && g.current().damage < 100 ? (input.gas ? 0.86 : 0.46) : 0)
    set(base.frequency, rate)
    set(growl.frequency, rate * 2.04)
    set(buzz.frequency, rate * 0.97)
    set(lowpass.frequency, rate * 3.6 + (p.boost ? 460 : 0))
    set(horn.gain, input.horn ? 1 : 0)
    set(
      wind.gain,
      0.0028 * Math.abs(p.v) +
        (input.stop && Math.abs(p.v) > 3 ? 0.29 : 0) +
        (g.weather === 3 ? 0.08 : 0) +
        g.hit * 0.86,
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
    },
  }
}
