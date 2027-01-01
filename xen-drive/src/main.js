import { game, loadSave, cars, localHour } from './drive.js'
import { ownerTools } from './owner.js'
import { multiplayer } from './multiplayer.js'
import { drawMap } from './map.js'
import { panels } from './panels.js'
import { inputs, motorAudio } from './controls.js'
import { icon } from './icons.js'
import { hud } from './hud.js'
import { view3D } from './view.js'
import { liteView } from './lite.js'
const $ = (id) => document.getElementById(id),
  key = 'xen-drive.sagara.v1'
let notifyTimer,
  raw,
  storage = true,
  mode = 'home',
  view,
  lite = false,
  wasMuted = 42,
  frame = 0,
  then = 0,
  lastSave = 0
function toast(msg) {
  $('notice').hidden = false
  $('notice').textContent = msg
  clearTimeout(notifyTimer)
  notifyTimer = setTimeout(() => ($('notice').hidden = true), 3100)
}
try {
  raw = JSON.parse(localStorage.getItem(key))
} catch {}
const s = loadSave(raw, matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0)
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(g.saveData()))
  } catch {
    if (storage) toast('Penyimpanan tidak tersedia. Progres hanya untuk sesi ini.')
    storage = false
  }
}
const g = game(s, toast, save),
  map = drawMap(g),
  heads = hud(g, map),
  audio = motorAudio(s, toast)
const owner = ownerTools(g, save, toast, sync)
const online = multiplayer(g, toast)
g.onlinePeers = online.peers
const panel = panels(g, save, map, play, () => unavailable)
const active = () => mode === 'play' && !panel.page()
const input = inputs(g, active, act, () => mode === 'photo', redrawPhoto)
for (const t of document.querySelectorAll('[data-i]')) t.innerHTML = icon(t.dataset.i)
if (!document.fullscreenEnabled) $('home').querySelector('.fullscreen').hidden = true
if (location.protocol === 'file:') $('backToXen').href = 'https://www.xinai.my.id/#games'
function sync() {
  heads.settings()
  $('myCar').innerHTML = `<small>${cars[s.index].type}</small>${cars[s.index].name}`
  document.querySelector('.audio').innerHTML = icon(s.volume ? 'sound' : 'mute')
}
sync()
function pause() {
  cancelAnimationFrame(frame)
  audio.pause()
  input.clear()
  save()
}
function open(name) {
  if (active()) pause()
  panel.open(name)
}
function close() {
  if (!panel.page()) return
  panel.close()
  sync()
  if (active()) play()
}
// Keep one canvas per renderer. A mode change must preserve the current trip.
const hardware = $('world'),
  software = hardware.cloneNode(false)
let webgl,
  light,
  unavailable = false
function activate(fast) {
  const canvas = fast ? software : hardware
  if (canvas !== $('world')) $('world').replaceWith(canvas)
  lite = fast
  if (fast) {
    if (!light) {
      light = liteView(canvas, g)
      input.camera(canvas)
    }
    view = light
  } else {
    if (!webgl) {
      try {
        webgl = view3D(canvas, g)
      } catch (e) {
        console.warn(e)
      }
      if (!webgl) {
        fallback()
        return
      }
      input.camera(canvas)
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault()
        fallback()
      })
    }
    view = webgl
  }
  view.resize()
}
function fallback() {
  unavailable = true
  activate(true)
  toast('Mode ringan aktif · WebGL 2 tidak tersedia')
}
let sample = 0,
  frames = 0
function loop(now) {
  if (!active() || document.hidden) return
  const elapsed = (now - then) / 1000
  then = now
  const dt = Math.min(0.12, Math.max(0, elapsed))
  const data = input.read()
  const count = Math.ceil(dt * 60)
  for (let i = 0; i < count; i++) g.tick(dt / count, data)
  owner.apply()
  online.tick()
  if (!lite) {
    sample += elapsed
    frames++
    if (sample > 2.6) {
      const fps = frames / sample
      if (fps < 27 || fps > 53) view.adapt(fps < 27)
      sample = frames = 0
    }
  }
  try {
    view.render(dt)
  } catch (e) {
    if (lite) throw e
    console.warn('Mode ringan', e)
    fallback()
  }
  audio.play(g, data)
  heads.draw(lite)
  if (g.clock - lastSave >= 5) {
    save()
    lastSave = g.clock
  }
  frame = requestAnimationFrame(loop)
}
function play() {
  if (mode === 'loading') return
  pause()
  audio.init()
  panel.reset()
  sync()
  document.activeElement?.blur()
  const launch = () => {
    s.hour = localHour()
    g.weather = s.weather || [1, 2, 3, 2, 1, 1, 2, 1][Math.floor(s.hour / 3)]
    g.lighting()
    activate(s.lite || unavailable)
    sample = frames = 0
    lastSave = g.clock
    try {
      view.render(0)
    } catch (e) {
      console.warn(e)
      fallback()
      view.render(0)
    }
    mode = 'play'
    online.start()
    $('home').hidden = $('load').hidden = true
    $('hud').hidden = false
    heads.draw(lite, true)
    then = performance.now()
    frame = requestAnimationFrame(loop)
    if (document.hidden) open('pause')
  }
  if (view && lite === (s.lite || unavailable)) launch()
  else {
    mode = 'loading'
    $('load').hidden = false
    requestAnimationFrame(() => requestAnimationFrame(launch))
  }
}
let priorCamera
function redrawPhoto() {
  if (mode !== 'photo') return
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    if (mode === 'photo') view.render(0)
  })
}
function takePhoto() {
  view.render(0)
  $('world').toBlob(
    (blob) => {
      if (!blob) {
        toast('Gagal membuat foto')
        return
      }
      const a = document.createElement('a')
      a.download = 'XEN-DRIVE-' + Date.now() + '.jpg'
      a.href = URL.createObjectURL(blob)
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 12000)
    },
    'image/jpeg',
    0.96
  )
}
$('zoom').oninput = () => {
  g.zoom = +$('zoom').value
  redrawPhoto()
}
function act(id) {
  if (mode === 'photo') {
    if (id === 'snap') takePhoto()
    if (['escape', 'photoExit'].includes(id)) {
      mode = 'play'
      g.zoom = 1
      Object.assign(g, priorCamera)
      $('photoUI').hidden = true
      $('hud').hidden = false
      input.clear()
      view.render(0)
      open('pause')
    }
    return
  }
  if (id === 'photo' && mode === 'play') {
    pause()
    panel.reset()
    priorCamera = { camYaw: g.camYaw, camPitch: g.camPitch, look: g.look }
    mode = 'photo'
    $('hud').hidden = true
    $('tint').className = ''
    $('notice').hidden = true
    $('photoUI').hidden = false
    $('zoom').value = 1
    g.zoom = 1
    redrawPhoto()
    return
  }

  if (mode === 'loading') return
  if (id === 'escape') {
    if (panel.page()) close()
    else if (active()) open('pause')
    return
  }
  if (id.startsWith('toggle-')) {
    if (panel.page() === id.slice(7) || (g.tour && id === 'toggle-activities' && panel.page() === 'trips'))
      close()
    return
  }
  if (id === 'full') {
    const task = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    task
      .then(() => {
        if (panel.page()) panel.refresh()
      })
      .catch(() => toast('Layar penuh tidak tersedia'))
    return
  }
  if (id === 'sound') {
    if (s.volume) {
      wasMuted = s.volume
      s.volume = 0
    } else s.volume = wasMuted
    sync()
    save()
    return
  }
  if (id === 'go') {
    play()
    return
  }
  if (id === 'home') {
    g.endTour()
    pause()
    mode = 'home'
    online.stop()
    panel.reset()
    sync()
    $('home').hidden = false
    $('hud').hidden = true
    $('tint').className = ''
    return
  }
  if (id === 'close') {
    close()
    return
  }
  if (g.tour && ['activities', 'garage', 'dealer', 'profile'].includes(id)) id = 'trips'
  if (Object.hasOwn(panel.labels, id)) {
    open(id)
    return
  }
  if (panel.page()) {
    panel.action(id)
    sync()
    return
  }
  if (!active()) return
  const p = g.p
  switch (id) {
    case 'interact': {
      const name = g.service()
      if (name) open(name)
      break
    }
    case 'cam':
      s.cam = (s.cam + 1) % 4
      g.camYaw = g.camPitch = 0
      toast(['Kamera luar', 'Kamera depan', 'Kokpit', 'Kamera sinematik'][s.cam])
      save()
      break
    case 'lights':
      p.lights = !p.lights
      break
    case 'bl':
      g.signal(-1)
      break
    case 'br':
      g.signal(1)
      break
    case 'up':
    case 'down':
      if (!s.manual) toast('Aktifkan transmisi manual di pengaturan')
      else g.shift(id === 'up' ? 1 : -1)
      break
  }
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-do]')
  if (el && !el.disabled) act(el.dataset.do)
})
window.addEventListener('resize', () => {
  view?.resize()
  if (panel.page() === 'map') panel.refresh()
  if (active()) heads.draw(lite, true)
  redrawPhoto()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (active()) open('pause')
    else save()
  }
})
window.addEventListener('blur', input.clear)
window.addEventListener('pagehide', () => {
  pause()
})
window.addEventListener('pageshow', (e) => {
  if (e.persisted && active()) open('pause')
  redrawPhoto()
})

// A route link opens the selector. A tap still starts audio and rendering.
if (location.hash === '#rute') open('trips')
