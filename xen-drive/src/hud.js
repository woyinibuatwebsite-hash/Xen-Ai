import { cash, weatherNames, timer } from './drive.js'
import { zones } from './network.js'
import { timeText } from './panels.js'
import { nextTurn } from './map.js'
const $ = (id) => document.getElementById(id)
const put = (id, v) => {
  if ($(id).textContent !== String(v)) $(id).textContent = v
}
const actions = {
  garage: 'Buka garasi',
  dealer: 'Buka dealer',
  fuel: 'Isi penuh',
  shop: 'Perbaiki',
  park: 'Parkir',
  taxi: 'Jemput',
}
export function hud(g, map) {
  let last = -1
  const { p, s } = g
  function settings() {
    document.body.classList.toggle('touch', s.touch)
    document.body.classList.toggle('manual', s.manual)
    document.body.classList.toggle('wheel', s.wheel)
    document.body.classList.toggle('tour', !!g.tour)
    document.body.classList.toggle('minimal', g.tour?.id === 0 || g.tour?.id === 1 || g.tour?.id === 4)
  }
  function draw(lite, force = false) {
    const r = g.race,
      j = g.job,
      a = g.current()
    put('count', r?.wait > 0 ? Math.ceil(r.wait) : r && r.time < 0.55 ? 'GAS' : g.flash > 0 ? '✓' : '')
    $('tint').className = g.hit > 0.35 ? 'hit' : p.boost ? 'boost' : ''
    if (!force && g.clock - last < 0.073) return
    last = g.clock
    map.paint($('mini'))
    put('zone', g.tour?.title || zones[g.zone])
    if (g.tour) {
      put('compactSpeed', Math.round(Math.abs(p.v) * 3.6))
      put('compactGear', p.gear < 0 ? 'R' : p.gear)
      $('revRing').setAttribute('stroke-dashoffset', String(100 - p.rpm / 81))
      $('revRing').style.stroke = p.rpm > 6900 ? '#ff5353' : 'white'
      $('gasBar').style.setProperty('--fill', p.gas ? '100%' : '0%')
      $('brakeBar').style.setProperty('--fill', p.brake ? '100%' : '0%')
    }
    put('wallet', cash(s.money))
    put('speed', Math.round(Math.abs(p.v) * 3.6))
    put('rev', Math.round(p.rpm) + ' RPM')
    put('gearNum', p.gear < 0 ? 'R' : (s.manual ? 'M' : 'D') + p.gear)
    put('gasLeft', Math.ceil(a.fuel) + '%')
    put('damage', Math.round(a.damage) + '%')
    $('gasLeft').style.color = a.fuel < 15 ? '#ff805f' : 'white'
    $('damage').style.color = a.damage > 70 ? '#ff805f' : 'white'
    $('rpm').style.setProperty('--rev', 100 - p.rpm / 81 + '%')
    $('nitro').style.setProperty('--nos', p.nitro * 100 + '%')
    put('conditions', (lite ? 'Lite · ' : '') + timeText(s.hour) + ' · ' + weatherNames[g.weather])
    $('objective').hidden = !g.mark || !!g.tour
    const d = g.drift || (g.tour?.drift ? g.tour : null)
    $('driftScore').hidden = !d
    if (d) {
      put('driftClock', g.tour ? 'DRIFT' : Math.ceil(d.left) + ' s')
      put('driftValue', Math.floor(d.score ?? d.points).toLocaleString('id-ID'))
      put('multiplier', '×' + d.mult)
      $('driftScore').classList.toggle('sliding', d.grace > 0)
      $('driftScore').style.setProperty('--left', ((d.left ?? 90) / 90) * 100 + '%')
      put(
        'driftTip',
        d.grace > 0
          ? 'DRIFT'
          : p.v <= 6
            ? 'GAS > 22 KM/J'
            : s.touch
              ? 'GAS + BELOK + REM TANGAN'
              : 'W + A/D + SPASI',
      )
    }
    $('dials').classList.toggle('boosting', p.boost)
    $('dials').classList.toggle('redline', p.rpm > 6900)
    const k = Math.round(Math.max(0, 100 - (100 * Math.abs(p.v)) / 100))
    $('speedArc').setAttribute('stroke-dashoffset', String(k))

    if (g.mark && !g.tour) {
      let title = r
        ? `${r.k + 1}/${r.gates.length} · ${timer(r.time)}` +
          (r.duel ? ' · VS NPC' : ' / ' + timer(r.t.target))
        : (j ? (j.on ? 'Antar · ' : 'Jemput · ') : '') + (g.mark.name || 'Titik GPS')
      put('mission', title)
      const cue = nextTurn(g)
      put('guide', cue.text)
      $('objective').classList.toggle('soon', cue.soon)
      const arrow = $('navArrow')
      if (arrow.dataset.turn !== cue.turn) {
        arrow.dataset.turn = cue.turn
        arrow.setAttribute(
          'd',
          {
            left: 'M18 21v-8a5 5 0 0 0-5-5H4m5-5L4 8l5 5',
            right: 'M6 21v-8a5 5 0 0 1 5-5h9m-5-5 5 5-5 5',
            ahead: 'M12 21V3m-7 7 7-7 7 7',
            back: 'M5 21V10a7 7 0 0 1 14 0v8m-4-4 4 4 4-4',
            end: 'M4 12l5 5L20 6',
          }[cue.turn],
        )
      }
    }
    let msg = []
    if (g.tour && a.damage >= 100) msg.push('Mogok · Jeda untuk ulangi rute')
    if (!g.tour && (!a.fuel || a.damage >= 100)) msg.push('Mogok · Jeda untuk derek')
    if (p.lights && !g.tour) msg.push('Lampu')
    if (!d && Math.abs(p.slip) > 0.23) msg.push('DRIFT')
    if (p.blink && g.clock % 1 < 0.54) msg.push(p.blink < 0 ? '◀ KIRI' : 'KANAN ▶')
    if (p.boost) msg.push('NITRO')
    put('status', msg.join(' · '))
    for (const [key, set] of [
      ['lights', p.lights],
      ['bl', p.blink < 0],
      ['br', p.blink > 0],
    ])
      document.querySelector('[data-do="' + key + '"]').classList.toggle('on', !!set)
    const v = !g.tour && g.place
    $('context').hidden = !v || !!r
    if (v && !r) {
      let label = actions[v.kind]
      if (v.kind === 'taxi' && j?.on && g.mark === v) label = 'Turunkan penumpang'
      if (v.kind === 'fuel') label += ' · ' + cash(Math.ceil((100 - a.fuel) * 1.5))
      if (v.kind === 'shop') label += ' · ' + cash(Math.ceil(a.damage * 3))
      put('context', Math.abs(p.v) > 1.1 ? 'Berhenti · ' + v.name : (s.touch ? '' : '[E] ') + label)
    }
  }
  return { settings, draw }
}
