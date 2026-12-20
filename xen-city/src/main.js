import * as T from './three.js'
import { atmosphere } from './sky.js'
import { city } from './city.js'
import { simulation } from './simulation.js'
import { controls, audio } from './controls.js'
import { icon, $ } from './icons.js'
import { jobs, spots, clamp, dist } from './map.js'
import { paints } from './vehicles.js'
import { hud, drawMap, money, clock, weatherNames } from './hud.js'
const key = 'xencity.aruna.alpha1'
const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
document.body.classList.toggle('touch', touch)
const state = {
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
let saved = false,
  local = true
try {
  const d = JSON.parse(localStorage.getItem(key))
  if (d && typeof d === 'object') {
    saved = true
    for (const k of ['cash', 'completed', 'hour']) if (Number.isFinite(d[k]) && d[k] >= 0) state[k] = d[k]
    state.hour %= 24
    for (const k of ['level', 'mode', 'mission'])
      if (Number.isInteger(d[k])) state[k] = clamp(d[k], k === 'level' ? 0 : -1, k === 'mission' ? 3 : 2)
    if (jobs[state.mission]?.steps[d.step] && Number.isInteger(d.step)) state.step = d.step
    if (Array.isArray(d.paint))
      state.paint = state.paint.map((p, i) =>
        paints[d.paint[i]] && Number.isInteger(d.paint[i]) ? d.paint[i] : p,
      )
    if (typeof d.sound === 'boolean') state.sound = d.sound
  }
} catch {
  local = false
}
let sim,
  renderer,
  sky,
  world,
  scene,
  camera,
  jobTimer = 0,
  last = 0,
  where = '',
  prior = '',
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
const input = controls(() => sim, active, command)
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
function button(cmd, name, ico, desc = '', right = '', selected = false) {
  return `<button class="row ${selected ? 'active' : ''}" data-act="${cmd}">${icon(ico)}<span>${name}${desc ? '<small>' + desc + '</small>' : ''}</span>${right ? '<b>' + right + '</b>' : icon('right')}</button>`
}
const primary = (cmd, text) => `<button class="primary" data-act="${cmd}">${text}</button>`
const choices = (cmd, items, n) =>
  `<div class="choices">${items.map((label, i) => `<button class="option ${n === i ? 'active' : ''}" data-act="${cmd}-${i}">${label}</button>`).join('')}</div>`
function renderPanel() {
  let title = '',
    html = ''
  if (where === 'pause') {
    title = 'Jeda'
    html =
      primary('resume', 'Lanjut main') +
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
  } else if (where === 'settings') {
    title = 'Pengaturan'
    html =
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
      '<span class="tag">Android</span><p>Geser joystick kiri untuk berjalan. Dorong sampai tepi untuk berlari. Geser sisi kanan untuk melihat sekeliling. Dekati mobil, motor, rumah, atau garasi sampai tombol aksi muncul.</p><span class="tag">PC</span><p>WASD atau panah untuk bergerak. Tahan Shift untuk lari, Spasi untuk lompat, E untuk berinteraksi. Seret mouse untuk melihat dan gulir untuk mengatur jarak. M membuka peta, J untuk misi, Esc untuk jeda.</p><span class="tag">Saat berkendara</span><p>Gas dengan W, belok dengan A dan D. Tahan S untuk mengerem lalu mundur. Spasi untuk rem tangan. Berhenti sebelum turun. Ketuk minimap untuk GPS atau nama misi untuk memilih pekerjaan.</p>' +
      primary('close', 'Mengerti')
  } else if (where === 'map') {
    title = 'Teluk Aruna'
    html =
      `<div class="mapbody"><canvas width="744" height="760" id="citymap"></canvas><div class="places">${spots.map((s, i) => button('spot-' + i, s.name, s.icon, '', Math.round(dist(sim.player, s)) + ' m', s === sim.destination())).join('')}</div></div>` +
      '<p>Ketuk lokasi di peta untuk memasang GPS. Peta menghadap utara. R untuk rumah, G untuk garasi.</p>' +
      (sim.waypoint() ? primary('unpin', 'Hapus pin GPS') : '')
  } else if (where === 'jobs') {
    title = 'Misi'
    html =
      jobs
        .map((j, i) =>
          button(
            'job-' + i,
            j.title,
            'flag',
            state.mission === i
              ? 'Lanjutkan • ' + sim.stop()[1]
              : j.steps.map(([n]) => spots[n].name).join(' → '),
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
      button('rest-7', 'Istirahat sampai pagi', 'sun', 'Bangun pukul 07.00') +
      button('rest-17', 'Istirahat sampai senja', 'sun', 'Bangun pukul 17.00') +
      button('rest-21', 'Istirahat sampai malam', 'home', 'Bangun pukul 21.00') +
      primary('resume', 'Keluar rumah')
  } else if (where === 'garage') {
    title = 'Garasi'
    html =
      choices('tab', ['Mobil', 'Motor'], garage) +
      `<p>Saldo ${money(state.cash)} &nbsp; · &nbsp; Cat ${paints[state.paint[garage]][0]}</p><div class="swatches">${paints.map(([n, c], i) => `<button class="swatch ${i === state.paint[garage] ? 'active' : ''}" data-act="paint-${i}" style="background:#${c.toString(16).padStart(6, '0')}" aria-label="Cat ${n}" title="${n}" ${state.cash < 25000 ? 'disabled' : ''}>${i === state.paint[garage] ? icon('check') : ''}</button>`).join('')}</div><p>${state.cash < 25000 ? 'Saldo kurang. Selesaikan misi untuk mendapat uang.' : 'Ketuk warna baru untuk langsung mengecat seharga Rp25.000.'}</p>` +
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
  prior = where === 'pause' ? 'pause' : ''
  where = name
  input.clear()
  sound.tick(null, 0)
  overlay.hidden = false
  screen.hidden = true
  renderPanel()
  box.scrollTop = 0
}
function resume() {
  where = prior = ''
  input.clear()
  overlay.hidden = true
  screen.hidden = !inGame
  last = performance.now()
}
function close() {
  if (prior === 'pause') panel('pause')
  else resume()
}
function sync() {
  $('.sound').innerHTML = icon(state.sound ? 'sound' : 'mute')
  $('#full').hidden = !document.fullscreenEnabled
  $('#start b').textContent = saved || sim ? 'LANJUT MAIN' : 'MULAI MAIN'
}
function resize() {
  if (!renderer) return
  let width = innerWidth,
    height = innerHeight
  const dpr = Math.min(
    devicePixelRatio,
    [0.89, 1.22, 1.64][state.level],
    Math.sqrt([520000, 970000, 1900000][state.level] / (width * height)),
  )
  renderer.setPixelRatio(dpr * scale)
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  if (inGame && sim) renderer.render(scene, camera)
}
async function enter() {
  if (busy) return
  busy = true
  start.disabled = true
  $('#error').textContent = ''
  $('#start b').textContent = 'MEMUAT…'
  sound.ping(0)
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  try {
    if (!sim) {
      renderer = new T.WebGLRenderer({
        canvas: $('#game'),
        antialias: !touch,
        powerPreference: 'high-performance',
      })
      renderer.toneMapping = T.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.085
      scene = new T.Scene()
      camera = new T.PerspectiveCamera(59.5, innerWidth / innerHeight, 0.065, 1024)
      sky = atmosphere(scene, renderer)
      world = city(scene)
      sim = simulation(scene, camera, world, state, { notify, save, money, sound: sound.ping, panel })
      sky.quality(state.level)
      resize()
    }
    inGame = true
    resume()
    step(1 / 60)
    hero.hidden = true
    if (!local) notify('Progres hanya berlaku selama sesi ini')
    save()
  } catch (err) {
    inGame = false
    screen.hidden = true
    hero.hidden = false
    console.error(err)
    $('#error').textContent =
      'Game belum bisa dimuat. Buka di browser dengan WebGL 2 aktif. ' + err.message
  } finally {
    busy = false
    start.disabled = false
    sync()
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
    if (active()) sim.interact()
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
  if (['pause', 'help', 'settings', 'jobs', 'map'].includes(a)) {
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
  if (a === 'full') {
    let op = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    op.then(() => {
      if (where) renderPanel()
    }).catch(() => {
      if (inGame) notify('Layar penuh tidak tersedia')
      else $('#error').textContent = 'Layar penuh tidak tersedia'
    })
    return
  }
  if (a === 'touch') document.body.classList.toggle('touch')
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
  if (a === 'job') {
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
  if (['quality', 'mode', 'sound', 'tab', 'paint', 'touch'].includes(a)) {
    if (where) renderPanel()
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
  save()
  inGame = false
  hero.hidden = false
  resume()
  $('#error').textContent = 'Grafis terhenti. Muat ulang halaman untuk melanjutkan.'
})
function step(dt) {
  const value = input.value(),
    p = sim.player
  const sub = Math.ceil(dt * 60)
  for (let i = 0; i < sub; i++) sim.tick(dt / sub, value)
  state.hour = (state.hour + dt / 52) % 24
  const mode = weather(),
    light = sky.tick(dt, camera, p, state.hour, mode)
  world.tick(p, light, state.level)
  sound.tick(p, light.wet)
  renderer.render(scene, camera)
  hud(dt, sim, world, state, camera, mode)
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
