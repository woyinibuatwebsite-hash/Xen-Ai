import * as T from './three.js'
import { atmosphere } from './sky.js'
import { city } from './city.js'
import { simulation } from './simulation.js'
import { controls, audio } from './controls.js'
import { icon, $ } from './icons.js'
import { jobs, spots, clamp, dist } from './map.js'
import { paints } from './vehicles.js'
import { hud, drawMap, money, clock, weatherNames } from './hud.js'
import { races, career, tokens, rank } from './activities.js'
import { activityPanel, workshop, button, choices, primary } from './panels.js'
import { streetEffects } from './landmarks.js'
import { overhead } from './lite.js'
const key = 'xencity.aruna.alpha1'
const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
const state = {
  started: false,
  touch,
  level: touch ? 1 : 2,
  hour: 17.18,
  mode: -1,
  mission: 0,
  step: 0,
  cash: 50000,
  paint: [0, 4],
  sound: true,
  completed: 0,
}
let local = true
try {
  const d = JSON.parse(localStorage.getItem(key))
  if (d && typeof d === 'object') {
    state.started = d.started === true || (d.started == null && Number.isFinite(d.hour))
    if (typeof d.touch === 'boolean') state.touch = d.touch
    for (const k of ['cash', 'completed', 'hour']) if (Number.isFinite(d[k]) && d[k] >= 0) state[k] = d[k]
    state.hour %= 24
    for (const k of ['level', 'mode', 'mission'])
      if (Number.isInteger(d[k]))
        state[k] = clamp(d[k], k === 'level' ? 0 : -1, k === 'mission' ? jobs.length - 1 : 2)
    if (jobs[state.mission]?.steps[d.step] && Number.isInteger(d.step)) state.step = d.step
    if (Array.isArray(d.paint))
      state.paint = state.paint.map((p, i) =>
        Number.isInteger(d.paint[i]) && paints[d.paint[i]] ? d.paint[i] : p,
      )
    state.career = career(d.career, state.completed)
    if (typeof d.sound === 'boolean') state.sound = d.sound
  }
} catch {
  local = false
}
document.body.classList.toggle('touch', state.touch)
const backToXen = $('#backToXen')
backToXen.hidden = !/^https?:$/.test(location.protocol) || !/\/xen-city(?:\/|$)/.test(location.pathname)
let sim,
  renderer,
  lite,
  sky,
  world,
  scene,
  camera,
  effects,
  photoView,
  jobTimer = 0,
  last = 0,
  where = '',
  historyPanels = [],
  inGame = false,
  busy = false,
  garage = 0,
  toastTimer,
  scale = 1
const overlay = $('#overlay'),
  box = $('#box'),
  hero = $('#hero'),
  screen = $('#hud'),
  start = $('#start')
const active = () => inGame && !where
const sound = audio(() => state.sound)
const input = controls(
  () => sim,
  active,
  command,
  () => active() || where === 'camera',
)
const options = ['Low', 'Medium', 'High']
const weather = () =>
  state.mode === -1 ? [0, 1, 2, 1, 0, 0, 1, 0][Math.floor(state.hour / 3)] : state.mode
function notify(msg) {
  clearTimeout(toastTimer)
  $('#toast').textContent = msg
  toastTimer = setTimeout(() => ($('#toast').textContent = ''), 2850)
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state))
    local = true
  } catch {
    local = false
  }
}
function renderPanel() {
  let title = '',
    html = ''
  if (where === 'pause') {
    title = 'Jeda'
    html =
      primary('resume', 'Lanjut main') +
      (sim.panorama ? button('usewheel', 'Turun dari bianglala', 'wheel') : '') +
      button(
        'club',
        'Aktivitas',
        'star',
        'Balap, jelajah, jaket dan mode foto',
        'LV ' + rank(state.career),
      ) +
      (sim.events.trial
        ? button('races', sim.events.trial.route.name, 'race', 'Lanjut atau hentikan balapan')
        : '') +
      button(
        'jobs',
        'Misi',
        'flag',
        sim.current()?.title || 'Jelajah bebas',
        state.completed + ' selesai',
      ) +
      button('map', 'Peta & GPS', 'map') +
      button('settings', 'Pengaturan', 'settings') +
      button('help', 'Kontrol', 'gamepad') +
      button('reset', 'Kembali ke titik awal', 'reset', 'Panggil kedua kendaraan ke Jl. Samudra') +
      button(
        'title',
        'Menu awal',
        'home',
        local ? 'Progres tersimpan di browser ini' : 'Penyimpanan lokal tidak tersedia',
      )
    if (!backToXen.hidden)
      html += '<a class="row" href="../#games">' + icon('left') + 'Kembali ke Xen AI</a>'
  } else if (['club', 'races', 'outfits', 'explore'].includes(where)) {
    ;[title, html] = activityPanel(where, sim, state)
  } else if (where === 'settings') {
    title = 'Pengaturan'
    html =
      (lite
        ? '<p>Mode ringan 2D aktif karena WebGL 2 tidak tersedia. Kualitas mengatur resolusi gambar.</p>'
        : '') +
      '<span class="label">Kualitas grafis</span>' +
      choices('quality', options, state.level) +
      '<span class="label">Cuaca</span>' +
      choices('mode', ['Auto', ...weatherNames], state.mode + 1) +
      '<span class="label">Suara dan layar</span>' +
      button('sound', 'Efek suara', state.sound ? 'sound' : 'mute', '', state.sound ? 'Aktif' : 'Mati') +
      (document.fullscreenEnabled
        ? button('full', document.fullscreenElement ? 'Keluar layar penuh' : 'Layar penuh', 'full')
        : '') +
      button(
        'touch',
        'Kontrol sentuh',
        'gamepad',
        '',
        document.body.classList.contains('touch') ? 'Aktif' : 'Mati',
      ) +
      primary('close', 'Selesai')
  } else if (where === 'help') {
    title = 'Kontrol'
    html =
      '<span class="tag">Android</span><p>Geser joystick kiri untuk berjalan. Dorong sampai tepi untuk berlari. Geser sisi kanan untuk melihat sekeliling. Dekati mobil, motor, rumah, atau garasi sampai tombol aksi muncul.</p><span class="tag">PC</span><p>WASD atau panah untuk bergerak. Tahan Shift untuk lari, Spasi untuk lompat, E untuk berinteraksi. Seret mouse untuk melihat dan gulir untuk mengatur jarak. M membuka peta, J untuk misi, B untuk aktivitas, V untuk jarak kamera, C untuk foto dan Esc untuk jeda.</p><span class="tag">Saat berkendara</span><p>Gas dengan W, belok dengan A dan D. Tahan S untuk mengerem lalu mundur. Spasi untuk rem tangan. Tahan Shift atau N₂O untuk nitro. Lepas agar terisi lagi. Berhenti sebelum turun. Ketuk minimap untuk GPS atau nama misi untuk memilih pekerjaan. Ketuk bintang di sebelah saldo untuk balapan, mode foto, atau perjalanan cepat.</p>' +
      primary('close', 'Mengerti')
  } else if (where === 'map') {
    title = 'Teluk Aruna'
    html =
      `<div class="mapbody"><canvas width="744" height="760" id="citymap"></canvas><div class="places">${spots.map((s, i) => button('spot-' + i, s.name, s.icon, '', Math.round(dist(sim.player, s)) + ' m', s === sim.destination())).join('')}</div></div>` +
      (sim.events.trial
        ? '<p>Rute balapan aktif. Akhiri balapan untuk memasang GPS baru.</p>'
        : '<p>Ketuk peta untuk GPS. R rumah, G garasi, M mobil, dan S sepeda motor. Tanda emas adalah koin X.</p>') +
      button('explore', 'Jelajah & perjalanan cepat', 'star', 'Pindah ke tempat yang pernah dikunjungi') +
      (sim.waypoint() ? primary('unpin', 'Hapus pin GPS') : '')
  } else if (where === 'jobs') {
    title = 'Misi'
    html =
      button('races', 'Balapan waktu', 'race', 'Pilih salah satu dari tiga trek') +
      (sim.events.trial ? '<p>Memilih misi mengakhiri balapan.</p>' : '') +
      jobs
        .map((j, i) =>
          button(
            'job-' + i,
            j.title,
            j.photo ? 'camera' : j.needs ? 'gas' : 'flag',
            state.mission === i
              ? 'Lanjutkan • ' + sim.stop()[1]
              : (j.needs === 1 ? 'Mobil · ' : j.needs === 2 ? 'Motor · ' : j.photo ? 'Foto · ' : '') +
                  j.steps.map(([n]) => spots[n].name).join(' → '),
            money(j.pay),
            state.mission === i,
          ),
        )
        .join('') +
      '<p>Dekati tiap tujuan untuk menyelesaikan misi. Memilih misi lain mengulang tahapan. Hadiah masuk ke saldo saat tujuan terakhir tercapai.</p>' +
      primary('free', 'Jelajah bebas')
  } else if (where === 'home') {
    title = 'Rumah Xin'
    html =
      `<p>${clock(state.hour)} &nbsp; · &nbsp; ${money(state.cash)} &nbsp; · &nbsp; ${state.completed} misi selesai</p>` +
      button('outfits', 'Ganti jaket', 'shirt') +
      button('rest-7', 'Istirahat sampai pagi', 'sun', 'Bangun pukul 07.00') +
      button('rest-17', 'Istirahat sampai senja', 'sun', 'Bangun pukul 17.00') +
      button('rest-21', 'Istirahat sampai malam', 'home', 'Bangun pukul 21.00') +
      primary('resume', 'Keluar rumah')
  } else if (where === 'garage') {
    title = 'Garasi'
    html =
      choices('tab', ['Mobil', 'Motor'], garage) +
      `<p>Saldo ${money(state.cash)} &nbsp; · &nbsp; Cat ${paints[state.paint[garage]][0]}</p><div class="swatches">${paints.map(([n, c], i) => `<button class="swatch ${i === state.paint[garage] ? 'active' : ''}" data-act="paint-${i}" style="background:#${c.toString(16).padStart(6, '0')}" aria-label="Cat ${n}" title="${n}" ${state.cash < 25000 ? 'disabled' : ''}>${i === state.paint[garage] ? icon('check') : ''}</button>`).join('')}</div><p>${state.cash < 25000 ? 'Saldo kurang. Selesaikan misi untuk mendapat uang.' : 'Ketuk warna baru untuk langsung mengecat seharga Rp25.000.'}</p>` +
      workshop(state, garage) +
      primary('call', 'Panggil ' + (garage ? 'motor' : 'mobil') + ' ke seberang') +
      button('resume', 'Keluar garasi', 'enter')
  }
  box.className = where
  box.innerHTML =
    `<div class="head"><div><div class="tag">XEN CITY &nbsp; / &nbsp; NEW ERA</div><h2 id="title">${title}</h2></div><button data-act="close" class="square" aria-label="Tutup">${icon('close')}</button></div>` +
    html
  if (where === 'map')
    drawMap(sim, world, (p) => {
      sim.pin(p)
      resume()
    })
}
function panel(name) {
  if (where && where !== name) historyPanels.push(where)
  where = name
  input.clear()
  sound.tick(null, 0)
  overlay.hidden = false
  hero.inert = true
  screen.hidden = true
  renderPanel()
  box.scrollTop = 0
  box.querySelector('.head button').focus({ preventScroll: true })
}
function resume() {
  if (where === 'camera') {
    $('#photo').hidden = true
    const { shot, ...v } = photoView
    Object.assign(sim.view, v)
    photoView = null
  }
  where = ''
  historyPanels.length = 0
  input.clear()
  overlay.hidden = true
  hero.inert = false
  screen.hidden = !inGame
  last = performance.now()
}
function close() {
  if (where !== 'camera' && historyPanels.length) {
    const name = historyPanels.pop()
    where = ''
    panel(name)
  } else resume()
}
function sync() {
  $('.sound').innerHTML = icon(state.sound ? 'sound' : 'mute')
  $('#full').hidden = !document.fullscreenEnabled
  $('#start b').textContent = state.started ? 'LANJUT MAIN' : 'MULAI MAIN'
}
function resize() {
  if (!camera || (!renderer && !lite)) return
  let width = innerWidth,
    height = innerHeight
  const dpr = Math.min(
    devicePixelRatio,
    [0.89, 1.22, 1.64][state.level],
    Math.sqrt([520000, 970000, 1900000][state.level] / (width * height)),
  )
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  if (lite) {
    lite.resize(dpr * scale)
    lite.render(0, weather())
    return
  }
  renderer.setPixelRatio(dpr * scale)
  renderer.setSize(width, height, false)
  if (inGame && sim) renderer.render(scene, camera)
}
function startGraphics() {
  const canvas = $('#game')
  let context = null
  try {
    context = canvas.getContext('webgl2', { antialias: !touch, powerPreference: 'high-performance' })
    if (context) {
      renderer = new T.WebGLRenderer({ canvas, context })
      renderer.toneMapping = T.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.085
      sky = atmosphere(scene, renderer)
      sky.quality(state.level)
    }
  } catch {
    renderer?.dispose()
    renderer = sky = null
  }
  if (!renderer) lite = overhead($('#lite'), world, sim, state)
}
function useLite() {
  if (!sim || lite) return
  lite = overhead($('#lite'), world, sim, state)
  renderer?.dispose()
  renderer = sky = null
  resize()
  notify('Mode ringan 2D aktif')
}
async function enter() {
  if (busy) return
  busy = true
  start.disabled = true
  $('#error').textContent = ''
  $('#start b').textContent = 'MEMUAT…'
  try {
    sound.ping(0)
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    if (!sim) {
      scene = new T.Scene()
      camera = new T.PerspectiveCamera(59.5, innerWidth / innerHeight, 0.065, 1024)
      world = city(scene)
      sim = simulation(scene, camera, world, state, { notify, save, money, sound: sound.ping, panel })
      effects = streetEffects(scene, sim, state)
    }
    if (!renderer && !lite) {
      startGraphics()
      resize()
    }
    inGame = true
    resume()
    step(1 / 60)
    hero.hidden = true
    state.started = true
    if (lite) notify('WebGL 2 tidak tersedia · Mode ringan 2D aktif')
    if (!local) notify('Progres hanya berlaku selama sesi ini')
    save()
  } catch (err) {
    inGame = false
    screen.hidden = true
    hero.hidden = false
    console.error(err)
    sound.tick(null, 0)
    $('#error').textContent = 'Game belum bisa dimuat. Coba muat ulang halaman. ' + err.message
  } finally {
    busy = false
    start.disabled = false
    sync()
  }
}
function startPhoto() {
  photoView = { ...sim.view }
  where = 'camera'
  input.clear()
  sound.tick(null, 0)
  screen.hidden = overlay.hidden = true
  $('#photo').hidden = false
  $('#photoHint').textContent = sim.atPhoto()
    ? 'Lokasi misi · Ambil foto'
    : 'Geser untuk mengatur sudut pandang'
  if (sim.atPhoto() && !sim.panorama) {
    const point = sim.destination()
    const [x, z] = point === spots[9] ? [190, 49] : point === spots[10] ? [194, -158] : [205, -80]
    sim.view.yaw = Math.atan2(x - sim.player.x, sim.player.z - z)
    sim.view.pitch = point === spots[3] ? 0.08 : 0
    sim.view.framing = point === spots[3] ? 0 : 0.45
    sim.view.zoom = lite ? 1.4 : point === spots[3] ? 1.72 : 2.6
  }
  drawPhoto()
}
function drawPhoto() {
  sim.follow(0)
  if (lite) lite.render(0, weather(), true)
  else {
    effects(0, true)
    sky.tick(0, camera, sim.player, state.hour, weather())
    renderer.render(scene, camera)
  }
}
function capture() {
  try {
    drawPhoto()
    const canvas = lite ? $('#lite') : $('#game')
    const a = document.createElement('a')
    a.download = 'XEN-CITY-' + Date.now() + '.jpg'
    a.href = canvas.toDataURL('image/jpeg', 0.94)
    if (a.href.length < 100) throw Error('Kanvas kosong')
    document.body.append(a)
    a.click()
    a.remove()
    if (sim.atPhoto()) sim.photograph()
    else notify('Foto diambil · Cek unduhan browser')
    resume()
  } catch {
    $('#photoHint').textContent = 'Gagal mengambil gambar. Coba ulang.'
  }
}
function command(cmd) {
  if (busy || !cmd) return
  const [a, b] = cmd.split('-'),
    n = Number(b)
  if (a === 'start') {
    enter()
    return
  }
  if (a === 'escape') {
    if (where) close()
    else if (inGame) panel('pause')
    return
  }
  if (a === 'use') {
    if (active()) {
      const old = sim.player.driving,
        wheel = sim.panorama
      sim.interact()
      if (old !== sim.player.driving || wheel !== sim.panorama) input.clear()
    }
    return
  }
  if (a === 'jump') {
    if (active()) sim.jump()
    return
  }
  if (a === 'close') {
    close()
    return
  }
  if (a === 'resume') {
    resume()
    return
  }
  if (a === 'camera') {
    startPhoto()
    return
  }
  if (a === 'usewheel') {
    if (sim.panorama) sim.interact()
    resume()
    return
  }
  if (a === 'shutter' && where === 'camera') {
    capture()
    return
  }
  if ((a === 'zoomin' || a === 'zoomout') && where === 'camera') {
    sim.view.zoom = clamp(
      sim.view.zoom + (a === 'zoomin' ? -0.23 : 0.23),
      0.58,
      sim.panorama ? 1.35 : lite ? 1.98 : 3.45,
    )
    drawPhoto()
    return
  }
  if (a === 'view') {
    if (sim.panorama) {
      sim.view.zoom = sim.view.zoom < 1 ? 1.28 : 0.7
      resume()
      return
    }
    sim.view.zoom = sim.view.zoom < 0.9 ? 1 : sim.view.zoom < 1.25 ? 1.57 : 0.73
    resume()
    notify('Kamera ' + (sim.view.zoom === 1 ? 'normal' : sim.view.zoom < 1 ? 'dekat' : 'jauh'))
    return
  }
  if (['pause', 'help', 'settings', 'jobs', 'map', 'races', 'outfits', 'explore', 'club'].includes(a)) {
    panel(a)
    return
  }
  if (a === 'title') {
    inGame = false
    hero.hidden = false
    save()
    sync()
    resume()
    return
  }
  if (a === 'full' && document.fullscreenEnabled) {
    let op = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    op.then(() => {
      if (where && where !== 'camera') renderPanel()
    }).catch(() => {
      if (where)
        box
          .querySelector('.head')
          .insertAdjacentHTML('afterend', '<p role="alert">Layar penuh tidak tersedia.</p>')
      else if (inGame) notify('Layar penuh tidak tersedia')
      else $('#error').textContent = 'Layar penuh tidak tersedia'
    })
    return
  }
  if (a === 'touch') {
    state.touch = !state.touch
    document.body.classList.toggle('touch', state.touch)
  }
  if (a === 'sound') {
    state.sound = !state.sound
    sound.tick(null, 0)
    if (state.sound) sound.ping(0)
    sync()
  }
  if (a === 'mode') state.mode = n - 1
  if (a === 'quality') {
    state.level = n
    scale = 1
    sky?.quality(n)
    resize()
  }
  if (a === 'tab') garage = n
  if (a === 'paint') sim.paint(garage, n)
  if (a === 'race' && races[n]) sim.race(n)
  if (a === 'stoprace') {
    sim.events.cancel()
    notify('Balapan dihentikan')
  }
  if (a === 'coin') sim.pin(tokens[n])
  if (a === 'warp') sim.fastTravel(n)
  if (a === 'wear') sim.wear(n)
  if (a === 'tune') sim.events.tune(garage, n)
  if (a === 'job') {
    sim.events.cancel()
    if (state.mission !== n) sim.startJob(n)
    else if (sim.waypoint()) sim.pin(null)
  }
  if (a === 'free') sim.startJob(-1)
  if (a === 'spot') sim.pin(spots[n])
  if (a === 'unpin') sim.pin(null)
  if (a === 'rest') {
    state.hour = n
    notify('Bangun pukul ' + clock(n))
  }
  if (a === 'call') sim.call(garage)
  if (a === 'reset') sim.reset()
  save()
  if (['quality', 'mode', 'sound', 'tab', 'paint', 'touch', 'tune'].includes(a)) {
    if (where && where !== 'camera') renderPanel()
  } else resume()
}
document.addEventListener('click', (e) => {
  if (e.target === overlay) close()
  else command(e.target.closest('[data-act]')?.dataset.act)
})
window.addEventListener('resize', resize)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && active()) {
    save()
    panel('pause')
  }
})
window.addEventListener('pagehide', () => {
  if (sim) save()
})
$('#game').addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  if (!sim || lite) return
  save()
  useLite()
})
function step(dt) {
  const value = input.value(),
    p = sim.player
  const sub = Math.ceil(dt * 60)
  for (let i = 0; i < sub; i++) sim.tick(dt / sub, value)
  state.hour = (state.hour + dt / 52) % 24
  const mode = weather()
  if (!lite) {
    const light = sky.tick(dt, camera, p, state.hour, mode)
    world.tick(p, light, state.level, dt)
    effects(dt, !!sim.panorama)
    try {
      renderer.render(scene, camera)
    } catch (error) {
      console.warn('Beralih ke mode ringan', error)
      useLite()
    }
  }
  sound.tick(p, mode === 2 ? 1 : 0)
  hud(dt, sim, world, state, camera, mode, lite?.render(dt, mode))
  jobTimer += dt
  if (jobTimer > 6) {
    save()
    jobTimer = 0
  }
}
let sample = 0,
  slow = 0
function loop(time) {
  requestAnimationFrame(loop)
  let raw = (time - last) / 1e3
  last = time
  if (where === 'camera') {
    const v = sim.view
    if (photoView?.shot !== [v.yaw, v.pitch, v.zoom].join('/')) {
      photoView.shot = [v.yaw, v.pitch, v.zoom].join('/')
      drawPhoto()
    }
    return
  }
  if (!active()) return
  step(clamp(raw, 0.001, 0.084))
  if (raw > 0.04) slow++
  if (++sample === 100) {
    let next = clamp(scale + (slow > 43 ? -0.09 : slow < 5 ? 0.04 : 0), 0.68, 1)
    if (Math.abs(next - scale) > 0.004) {
      scale = next
      resize()
    }
    sample = slow = 0
  }
}
sync()
requestAnimationFrame(loop)
