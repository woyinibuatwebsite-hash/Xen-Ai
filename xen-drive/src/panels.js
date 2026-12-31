import { trips } from './trips.js'
import { showCar } from './showroom.js'
import {
  cars,
  cash,
  modPrices,
  modNames,
  timer,
  weatherNames,
  palette,
  tracks,
  level,
  awards,
} from './drive.js'
import { places, zones, dist } from './network.js'
import { pins, metres } from './map.js'
import { icon } from './icons.js'

const btn = (id, text, kind = 'choice', disabled = false) =>
  `<button data-do="${id}" class="${kind}" ${disabled ? 'disabled' : ''}>${text}</button>`
const tile = (id, svg, label, desc = '', css = '') =>
  btn(id, icon(svg) + `<span>${label}${desc ? `<small>${desc}</small>` : ''}</span>`, 'tile ' + css)
const help = [
  ['W / ↑', 'Gas. Di gigi R, gas untuk mundur.'],
  ['S / ↓', 'Rem. Tahan untuk mundur di mode otomatis.'],
  ['A D / ← →', 'Belok kiri dan kanan'],
  ['Spasi', 'Rem tangan. Untuk drift, tekan bersama gas dan kemudi saat di atas 22 km/j.'],
  ['Shift', 'Tahan untuk nitro. Lepaskan untuk isi ulang.'],
  ['Q / F', 'Turun atau naik gigi manual. Dari 1, berhenti lalu turun ke R.'],
  ['E', 'Gunakan fasilitas saat berhenti di kotak berwarna'],
  ['C', 'Kamera luar, depan, kokpit, atau sinematik'],
  ['Seret', 'Geser kamera dengan jari atau mouse. Ketuk dua kali untuk lurus.'],
  ['M / B', 'Peta atau aktivitas'],
  ['L / H', 'Lampu atau klakson'],
  ['Z / X', 'Sein kiri atau kanan. Tekan lagi untuk mematikan.'],
  ['Esc', 'Jeda atau kembali'],
]
const hex = (c) => '#' + c.toString(16).padStart(6, '0')
export const timeText = (h) =>
  String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60 + 1e-8)).padStart(2, '0')
const labels = {
  pause: 'Jeda',
  trips: 'Rute Sinematik',
  garage: 'Garasi',
  dealer: 'Dealer',
  profile: 'Profil pengemudi',
  map: 'Peta Sagara',
  settings: 'Pengaturan',
  controls: 'Kontrol',
  activities: 'Aktivitas',
}
const services = {
  garage: 'Garasi',
  dealer: 'Dealer',
  fuel: 'SPBU',
  shop: 'Bengkel',
  taxi: 'Taksi',
  park: 'Parkir',
}
const swatches = ['Biru', 'Putih', 'Hijau', 'Oranye', 'Ungu', 'Merah', 'Grafit', 'Kuning']
function silhouette(o, i) {
  const tint = hex(palette[o.color]),
    rim = ['#c0ccde', '#3d4550', '#f2b467'][o.rim],
    top = [37, 27, 15, 43, 22, 46][i]
  return `<svg class="car-preview" viewBox="0 0 350 138" aria-label="${cars[i].name}">
  <defs>
   <linearGradient id="carpaint" x1="0" y1="0" x2=".1" y2="1"><stop stop-color="#e5eeff"/><stop offset=".15" stop-color="${tint}"/><stop offset=".61" stop-color="${tint}"/><stop offset="1" stop-color="#11121f"/></linearGradient>
   <linearGradient id="window" x2=".7" y2="1"><stop stop-color="#8993b7"/><stop offset="1" stop-color="#101327"/></linearGradient>
  </defs>
  ${o.neon ? `<ellipse cx="175" cy="118" rx="146" ry="9" fill="${['', '#12ceff', '#bd39ff', '#ff244e'][o.neon]}" opacity=".8"/>` : ''}
  <ellipse cx="175" cy="115" rx="158" ry="8" fill="#080916"/>
  ${o.wing ? '<path d="M26 63l6-12H15v-5h45v5H40l5 14" fill="#090e18" stroke="#939ab5"/>' : ''}
  <path fill="url(#carpaint)" d="M22 64L62 ${i === 2 || i === 4 ? top + 5 : 58}Q105 ${top} 155 ${top}H173Q205 ${top} 248 62L301 70Q330 75 330 97L326 105H23L14 95Z"/>
  <path fill="url(#window)" d="M77 61L${i === 2 || i === 4 ? 83 : 111} ${top + 8}Q186 ${top - 6} 207 ${top + 13}L236 62Z"/>
  <path stroke="#10132b" stroke-width="5" d="M147 ${top + 4}l-5 ${58 - top}"/>
  <path fill="#ffffff59" d="M37 66L303 69 138 72Z"/>
  <path d="M24 76h28l-6-7H20z" fill="#ff435f"/><path fill="#cefcff" d="M288 76L320 78 325 85H302Z"/>
  <path d="M106 91l133-12-14 13-114 8z" fill="#0609166b"/>
  ${[76, 271].map((x) => `<g transform="translate(${x} 96)"><circle r="24" fill="#080914"/><circle r="16" stroke="${rim}" stroke-width="2" fill="#121528"/>${Array.from({ length: [5, 9, 6][o.rim] }, (_, a) => `<path transform="rotate(${(a * 360) / [5, 9, 6][o.rim]})" d="M-2 0L0-15H3L2 0" fill="${rim}"/>`).join('')}<circle fill="#171a25" r="4"/></g>`).join('')}
 </svg>`
}
export function panels(g, store, map, play, isLite) {
  const { s, p } = g,
    $ = (id) => document.getElementById(id),
    box = $('content')
  const stack = []
  let inspect = s.index
  const showcase = (a, i, dealer) => `<div class="displayCar${dealer ? ' dealerView' : ''}">
    ${
      dealer
        ? `<div class="modelNav">
      <button data-do="preview-0" aria-label="Model sebelumnya"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 5L8 12l7 7"/></svg></button>
      <strong>${cars[i].name} <small>· ${cars[i].type}</small></strong>
      <button data-do="preview-1" aria-label="Model berikutnya"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 5L8 12l7 7"/></svg></button>
    </div>`
        : ''
    }
    ${silhouette(a, i)}
    <span class="orbitGuide">Geser untuk memutar</span></div>`

  const options = (key, values, n) =>
    `<div class="options">${values.map((label, i) => btn(key + '-' + i, label, 'choice' + (n === i ? ' sel' : ''))).join('')}</div>`
  const choice = (label, key, values) =>
    `<div class="opt">${label}${options(key, values, Number(s[key]))}</div>`
  const slider = (label, key, min, max, step) =>
    `<div class="opt"><label for="${key}">${label} · <span id="out-${key}">${formatted(key)}</span></label><input id="${key}" type="range" min="${min}" max="${max}" value="${s[key]}" step="${step}"/></div>`
  const formatted = (k) =>
    k === 'hour' ? timeText(s.hour) : k === 'volume' ? s[k] + '%' : s[k].toFixed(1) + '×'
  const page = () => stack.at(-1)
  function build(name) {
    const a = g.current(),
      car = cars[s.index],
      job = g.job,
      r = g.race,
      active = job || r || g.drift
    switch (name) {
      case 'trips':
        if (active)
          return (
            '<p>Selesaikan atau batalkan aktivitas dulu untuk berganti rute.</p>' +
            btn('activities', 'Buka aktivitas', 'primary')
          )
        return (
          (g.tour
            ? '<div class="group">' +
              btn('go', 'Lanjut', 'primary') +
              btn('return', 'Kembali ke mobil sendiri') +
              '</div>'
            : '') +
          '<p>Pilih rute untuk langsung menyetir mobil pinjaman. Garasi dan saldo tetap sama. Pilih 3D dan grafis Medium atau High untuk melihat pantulan.</p>' +
          '<div class="tripGrid">' +
          trips
            .map((t, i) =>
              btn(
                'tour-' + i,
                '<span class="tripNo">0' +
                  (i + 1) +
                  '　/　' +
                  timeText(t.hour) +
                  '</span><b>' +
                  t.title +
                  '</b><span>' +
                  t.desc +
                  '</span><small>' +
                  cars[t.car].name +
                  '　→</small>',
                'trip trip' + i + (g.tour?.id === i ? ' sel' : ''),
              ),
            )
            .join('') +
          '</div>'
        )
      case 'pause':
        if (g.tour)
          return (
            btn('go', icon('play') + 'Lanjut · ' + g.tour.title, 'primary') +
            '<div class="group">' +
            tile('trips', 'flag', 'Ganti rute') +
            tile('tour-' + g.tour.id, 'car', 'Ulangi rute') +
            tile('photo', 'camera', 'Mode foto') +
            tile('settings', 'gear', 'Pengaturan') +
            tile('controls', 'help', 'Kontrol') +
            tile('return', 'garage', 'Kembali ke mobil sendiri', cars[s.index].name) +
            tile('home', 'home', 'Menu utama') +
            '</div>'
          )
        return (
          btn('go', icon('play') + 'Lanjut berkendara', 'primary') +
          `<div class="group">
     ${tile('trips', 'flag', 'Rute Sinematik', '6 rute · mobil pinjaman')}
     ${tile('map', 'map', 'Peta', zones[g.zone])}
     ${tile('activities', 'flag', 'Aktivitas', g.drift ? 'Drift Rush' : r ? r.t.title : job ? 'Taksi' : 'Pilih tantangan')}
     ${tile('profile', 'star', 'Pencapaian', 'Level ' + level(s))}
     ${tile('garage', 'garage', 'Garasi', car.name)}
     ${tile('photo', 'camera', 'Mode foto', 'Putar kamera dan simpan')}
     ${tile('settings', 'gear', 'Pengaturan')}
     ${tile('controls', 'help', 'Kontrol')}
     ${tile('tow', 'tool', 'Derek gratis', active ? 'Batalkan aktivitas dan pulang' : 'Kembali ke garasi')}
     ${tile('home', 'home', 'Menu utama', 'Simpan dan jeda')}
    </div>`
        )
      case 'settings':
        return (
          (isLite()
            ? '<p>Mode ringan aktif. WebGL 2 tidak tersedia. Kualitas mengatur resolusi tampilan.</p>'
            : choice('Tampilan', 'lite', ['3D', 'Lite'])) +
          choice('Grafis', 'quality', ['Low', 'Medium', 'High']) +
          `<div class="opt">Suasana ${options('scene', ['Siang', 'Senja', 'Hujan malam'], s.weather === 3 && s.hour >= 18 ? 2 : s.weather === 1 && s.hour >= 17 && s.hour < 18 ? 1 : s.weather === 1 && s.hour >= 10 && s.hour < 15 ? 0 : -1)}</div>` +
          choice('Transmisi', 'manual', ['Otomatis', 'Manual']) +
          choice('Tombol sentuh', 'touch', ['Mati', 'Aktif']) +
          choice('Kemudi HP', 'wheel', ['Tombol', 'Setir putar']) +
          choice('Kamera', 'cam', ['Luar', 'Depan', 'Kokpit', 'Sinematik']) +
          choice('Panah di aspal', 'guide', ['Mati', 'Aktif']) +
          choice('Lampu otomatis', 'autoLight', ['Mati', 'Aktif']) +
          slider('Respons setir', 'steerSense', 0.6, 1.4, 0.1) +
          slider('Volume', 'volume', 0, 100, 1) +
          slider('Sensitivitas', 'sense', 0.3, 2, 0.1) +
          slider('Waktu', 'hour', 0, 23.99, 0.01) +
          `<h3>Cuaca</h3>${options('weather', weatherNames, s.weather)}
      <div class="group">${tile('controls', 'help', 'Kontrol')}${document.fullscreenEnabled ? tile('full', 'full', document.fullscreenElement ? 'Keluar layar penuh' : 'Layar penuh') : ''}</div>`
        )
      case 'controls':
        return (
          '<p>Di HP, tahan kemudi dan pedal bersamaan. Untuk setir putar, sentuh lingkaran lalu putar jari atau geser ke samping. Lepaskan untuk kembali lurus. Ketuk minimap untuk GPS atau ikon bendera untuk aktivitas. Putar HP mendatar agar pandangan lebih luas.</p>' +
          help
            .map(([k, v]) => `<div class="opt"><kbd>${k}</kbd><span class="flex">${v}</span></div>`)
            .join('')
        )
      case 'profile':
        return `<h3>Level ${level(s)} · ${s.xp} XP</h3><p>${300 - (s.xp % 300)} XP menuju level berikutnya. Jarak tempuh ${metres(s.distance)} · ${s.jobs} perjalanan taksi.</p>
      <h3>Pencapaian · ${s.badges.filter(Boolean).length} / 7</h3><p>Setiap pencapaian memberi 200 kredit dan 75 XP.</p>
      <div class="group">${awards.map((v, i) => `<div class="tile ${s.badges[i] ? 'sel' : ''}">${icon(s.badges[i] ? 'star' : 'flag')}<span>${v}<small>${s.badges[i] ? 'Diraih' : ['Tempuh 500 m', 'Menangi balapan', 'Antar satu penumpang', 'Parkir di kotak bertanda', 'Kunjungi semua kawasan', 'Miliki keenam mobil', 'Raih 1.000 poin di Drift Rush'][i]}</small></span></div>`).join('')}</div>
      <h3>Rekor Drift Rush · ${s.driftBest.toLocaleString('id-ID')}</h3><h3>Catatan tercepat</h3>${tracks.map((t, i) => `<div class="stat">${t.title} <b>${s.records[i] ? timer(s.records[i]) : '—'}</b></div>`).join('')}`
      case 'activities':
        if (g.drift)
          return `<h3>Drift Rush · ${Math.ceil(g.drift.left)} detik</h3><p>Tetap di lingkaran. Gas, belok, dan tekan rem tangan secara bersamaan di atas 22 km/j. Jaga selip agar pengali naik hingga 5×. Tabrakan memutus kombo.</p><div class="group">${btn('go', 'Lanjut', 'primary')}${btn('cancel', 'Batalkan')}</div>`
        if (active)
          return `<h3>${r ? r.t.title : 'Taksi · ' + g.mark.name}</h3><p>${r ? `Gerbang ${r.k + 1} dari ${r.gates.length} · ${timer(r.time)}` : `${job.on ? 'Antar' : 'Jemput'} penumpang dengan berhenti di area kuning lalu tekan E atau tombol interaksi. Tarif ${cash(job.fare)}.`}</p><div class="group">${btn('go', 'Lanjut', 'primary')}${btn('cancel', 'Batalkan aktivitas')}</div>`
        return (
          tile('trips', 'flag', 'Rute Sinematik', '6 rute · mobil pinjaman') +
          `<div class="group three">${tile('go', 'car', 'Jelajah bebas', 'Tanpa batas waktu')}${tile('taxi', 'pin', 'Kerja taksi', 'Jemput lalu antar')}${tile('park', 'park', 'Parkir presisi', 'Sejajarkan · +230 ₡')}</div>
      <div class="driftEntry"><div><span class="tiny">TELUK NILA &nbsp; / &nbsp; 90 DETIK</span><h2>Drift Rush</h2><small>Rekor ${s.driftBest.toLocaleString('id-ID')} poin</small></div>${btn('drift', 'Mulai ' + icon('play'), 'primary')}</div>
      <p>Di arena, tahan gas, belok, dan tekan rem tangan saat kecepatan di atas 22 km/j. Hindari pagar agar kombo bertahan.</p>
      <h3>Balapan</h3><p>Pilih mode untuk pindah ke garis start. Lewati semua gerbang biru sesuai urutan. Kemenangan memberi 1.150 kredit dan 240 XP. Di Kejar Waktu, mobil transparan mengikuti rekaman terbaikmu jika sudah tersedia.</p>
      ${tracks.map((t, i) => `<div class="opt"><span class="flex">${t.title} <small>${s.ghosts[i].length ? '◈ ' : ''}${metres(t.length)} · ${timer(t.target)}</small></span>${options('race' + i, ['Kejar waktu', 'Lawan NPC'], -1)}</div>`).join('')}
      <div class="group">${tile('map', 'map', 'Peta & fasilitas')}${tile('profile', 'star', 'Pencapaian')}</div>`
        )
      case 'dealer':
      case 'garage': {
        const sale = name === 'dealer'
        let listing = cars
          .map((c, i) => {
            const owned = s.garage[i].owned
            if (!sale && !owned) return ''
            const pick = s.index === i
            const label = pick ? 'Dipakai' : owned ? 'Pakai' : 'Beli ' + cash(c.cost)
            return `<div class="tile"><span>${c.name} <small>${c.type} · ${Math.round((c.max + s.garage[i].upgrades[0] * 3) * 3.6)} km/j</small></span>${btn('car-' + i, label, 'choice' + (pick ? ' sel' : ''), pick || active || (!owned && c.cost > s.money))}</div>`
          })
          .join('')
        return (
          (sale ? showcase(s.garage[inspect], inspect, true) : '') +
          (active ? '<p>Selesaikan aktivitas dulu untuk mengganti mobil.</p>' : '') +
          `<div class="group">${listing}${!sale ? tile('dealer', 'car', 'Dealer', 'Lihat semua mobil') : ''}</div>` +
          (sale
            ? btn('garage', 'Buka garasi', 'glass')
            : `<div class="split"><div>
      <h3>${car.name} · ${car.type}</h3>${showcase(a, s.index, false)}
      <div class="options" id="swatches">${palette.map((c, i) => `<button class="swatch ${i === a.color ? 'sel' : ''}" data-do="color-${i}" style="background:${hex(c)}" aria-label="Cat ${swatches[i]}"></button>`).join('')}</div>
      <h3>Velg</h3>${options('rim', ['Silver', 'Karbon', 'Emas'], a.rim)}<h3>Spoiler</h3>${options('wing', ['Lepas', 'Pasang'], Number(a.wing))}
      <h3>Neon bawah mobil</h3>${options('neon', ['Mati', 'Es', 'Ungu', 'Merah'], a.neon)}</div>
      <div><h3>Peningkatan</h3>${modNames.map((name, i) => `<div class="stat"><span>${name} <small>${a.upgrades[i]}/3</small></span>${btn('mod-' + i, a.upgrades[i] === 3 ? 'Maks' : '+ ' + cash(modPrices[a.upgrades[i]]), 'choice', a.upgrades[i] === 3 || s.money < modPrices[a.upgrades[i]] || active)}</div>`).join('')}
      <p>Bahan bakar ${Math.ceil(a.fuel)}% · Kerusakan ${Math.round(a.damage)}%</p><br>${btn('go', 'Kendarai ' + car.name, 'primary')}</div></div>`)
        )
      }
      case 'map':
        if (g.tour)
          return (
            '<div class="mapView"><canvas id="bigmap" aria-label="Rute"></canvas></div><p>' +
            g.tour.title +
            ' · ' +
            g.tour.desc +
            '</p>' +
            btn('go', 'Lanjut', 'primary')
          )
        return `<p>${active ? 'Rute terkunci selama aktivitas.' : 'Ketuk jalan atau pilih fasilitas. Berhenti di kotak bertanda untuk berinteraksi.'}</p><div class="mapView"><canvas id="bigmap" aria-label="Peta jalan"></canvas><div class="routeList">${places.map((v, i) => btn('pin-' + i, `<b style="background:${pins[v.kind]}">${i + 1}</b><span>${v.name}<small>${services[v.kind]}</small></span>`, v === g.mark ? 'sel' : 'poi', !!active)).join('')}</div></div>
     <div class="group">${active ? btn('activities', 'Aktivitas') : g.mark ? btn('cancel', 'Hapus GPS') : btn('park', 'Cari parkir')}${btn('go', 'Berkendara', 'primary')}</div>`
    }
  }
  function paint(scroll = 0) {
    const name = page()
    $('overlay').hidden = !name
    $('hud').inert = $('home').inert = !!name
    if (!name) return
    $('panelTitle').textContent = labels[name]
    $('balance').textContent = g.tour ? cars[g.carId].name : cash(s.money)
    box.innerHTML = build(name)
    if ((name === 'garage' || name === 'dealer') && !isLite() && !s.lite) {
      const id = name === 'garage' ? s.index : inspect
      try {
        showCar(box.querySelector('.car-preview'), id, s.garage[id])
      } catch (e) {
        console.warn('Pratinjau mobil 3D tidak tersedia', e)
      }
    }
    box.scrollTop = scroll
    if (name === 'map') {
      const el = $('bigmap')
      map.paint(el, true)
      el.onclick = (e) => {
        if (!g.tour && !g.race && !g.job && !g.drift && g.pin(map.resolve(e))) play()
      }
    }
  }
  function open(name) {
    if (name === 'dealer') inspect = s.index
    if (stack.includes(name)) stack.splice(stack.indexOf(name) + 1)
    else stack.push(name)
    paint()
  }
  function reset() {
    stack.length = 0
    paint()
  }
  function close() {
    stack.pop()
    paint()
  }
  function refresh() {
    paint(box.scrollTop)
  }
  function action(doWhat) {
    if (labels[doWhat]) {
      open(doWhat)
      return
    }
    const [key, v] = doWhat.split('-'),
      i = Number(v)
    if (key === 'tour' || key === 'return') {
      if (key === 'tour' ? g.startTour(i) : g.endTour()) play()
      return
    }
    if (key === 'preview') {
      inspect = (inspect + (i ? 1 : -1) + cars.length) % cars.length
      refresh()
      box.querySelector('[data-do="' + doWhat + '"]')?.focus({ preventScroll: true })
      return
    }
    if (key === 'pin') {
      if (g.pin(places[i])) play()
      return
    }
    if (key === 'park') {
      const nearest = places
        .filter((t) => t.kind === 'park' && t.id !== s.parked)
        .sort((a, b) => dist(a, p) - dist(b, p))[0]
      if (g.pin(nearest)) play()
      return
    }
    if (key === 'drift') {
      g.driftRun()
      play()
      return
    }
    if (key === 'taxi') {
      g.taxi()
      play()
      return
    }
    if (key === 'tow') {
      g.tow()
      play()
      return
    }
    if (key === 'cancel') {
      g.cancel()
      play()
      return
    }
    if (key.startsWith('race')) {
      g.startRace(Number(key.slice(4)), !!i)
      play()
      return
    }
    if (key === 'scene') {
      s.hour = [13, 17.55, 20.5][i]
      s.weather = i === 2 ? 3 : 1
      g.weather = s.weather
      g.lighting(true)
    }
    if (key === 'car') {
      if (g.select(i) && page() === 'dealer') open('garage')
    }
    if (key === 'mod') g.upgrade(i)
    if (key === 'color' || key === 'rim' || key === 'neon') g.current()[key] = i
    if (key === 'wing') g.current().wing = !!i
    if (['manual', 'touch', 'wheel', 'lite', 'autoLight', 'guide'].includes(key)) {
      s[key] = !!i
      if (key === 'autoLight') g.lighting(true)
      if (key === 'manual' && p.v < -0.3) p.gear = -1
    }
    if (['quality', 'weather', 'cam'].includes(key)) {
      s[key] = i
      if (key === 'cam') g.camYaw = g.camPitch = 0
    }
    store()
    refresh()
  }
  box.oninput = (e) => {
    const k = e.target.id
    if (!['hour', 'sense', 'volume', 'steerSense'].includes(k)) return
    s[k] = +e.target.value
    $('out-' + k).textContent = formatted(k)
    store()
  }
  return { open, close, reset, refresh, page, action, labels }
}
