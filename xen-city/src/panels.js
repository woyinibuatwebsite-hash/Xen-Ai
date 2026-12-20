import { races, rank, medal, time, price, tokens, jackets } from './activities.js'
import { spots, dist } from './map.js'
import { icon } from './icons.js'
import { money } from './hud.js'

export function button(cmd, name, ico, desc = '', right = '', selected = false, disabled = false) {
  return `<button class="row ${selected ? 'active' : ''}" data-act="${cmd}" ${disabled ? 'disabled' : ''}>${icon(ico)}<span>${name}${desc ? '<small>' + desc + '</small>' : ''}</span>${right ? '<b>' + right + '</b>' : icon('right')}</button>`
}
export const primary = (cmd, text) => `<button class="primary" data-act="${cmd}">${text}</button>`
export const choices = (cmd, items, n) =>
  `<div class="choices">${items.map((label, i) => `<button class="option ${n === i ? 'active' : ''}" data-act="${cmd}-${i}">${label}</button>`).join('')}</div>`

export function workshop(state, i) {
  const upgrades = ['Mesin', 'Handling', 'Nitro'],
    info = [
      'Akselerasi dan kecepatan puncak',
      'Respon setir dan kekuatan rem',
      'Durasi dorongan per tangki',
    ]
  return (
    '<span class="label">Modifikasi performa</span>' +
    upgrades
      .map((name, k) => {
        const n = state.career.tuning[i][k],
          cost = price(n)
        return button(
          'tune-' + k,
          name + '  ·  ' + n + '/3',
          ['gas', 'wheel', 'bolt'][k],
          info[k],
          cost ? money(cost) : 'Maksimal',
          false,
          !cost || state.cash < cost,
        )
      })
      .join('')
  )
}

export function activityPanel(name, sim, state) {
  const c = state.career,
    r = sim.events.trial,
    lv = rank(c)
  const bar = `<div class="career"><div><span>LEVEL ${lv}</span><b>${c.xp % 200} / 200 XP</b></div><progress max="200" value="${c.xp % 200}"></progress>
 <div><small>${state.completed} misi</small><small>${c.wins} finis</small><small>${c.coins.length} / ${tokens.length} koin X</small></div></div>`
  if (name === 'club')
    return [
      'Aktivitas',
      bar +
        button(
          'races',
          'Balapan waktu',
          'race',
          r ? r.route.name + ' · ' + time(r.elapsed) : '3 trek, medali dan rekor',
        ) +
        button('jobs', 'Misi kota', 'flag', sim.current()?.title || 'Pilih pekerjaan baru') +
        button(
          'explore',
          'Jelajah & perjalanan cepat',
          'map',
          'Kunjungi lokasi untuk membuka akses',
          c.places.length + ' / ' + spots.length,
        ) +
        button('outfits', 'Koleksi jaket', 'shirt', jackets[c.jacket][0]) +
        button('camera', 'Mode foto', 'camera', 'Atur sudut dan simpan gambar tanpa HUD') +
        button('view', 'Jarak kamera', 'full', 'Ganti antara dekat, normal, dan jauh') +
        '<p>Naik level setiap 200 XP. Selesaikan misi, cetak waktu balapan, temukan tempat baru atau cari koin X berwarna emas.</p>',
    ]
  if (name === 'races')
    return [
      'Balapan waktu',
      (r
        ? primary('resume', 'Lanjutkan · ' + r.route.name) +
          button('stoprace', 'Akhiri balapan', 'close', 'Kembali ke misi sebelumnya')
        : '') +
        '<p>Naik mobil atau motor dan lewati start biru. Ikuti gerbang sampai finis. Bonus emas Rp50.000 dan perak Rp20.000. Misi kota dijeda selama balapan.</p>' +
        races
          .map((o, i) =>
            button(
              'race-' + i,
              o.name,
              'race',
              'Emas ' +
                o.gold +
                ' dtk · Perak ' +
                o.silver +
                ' dtk<br>' +
                medal(o, c.best[i]) +
                (c.best[i] ? ' · ' + time(c.best[i]) : ''),
              r?.id === i ? 'Ulangi' : money(o.pay),
              r?.id === i,
            ),
          )
          .join('') +
        '<p>Turun saat waktu berjalan mengakhiri balapan. Tekan Shift atau tahan tombol N₂O untuk memakai nitro.</p>',
    ]
  if (name === 'outfits')
    return [
      'Koleksi jaket',
      bar +
        '<div class="wardrobe">' +
        jackets
          .map(
            ([n, color, need], i) =>
              `<button class="option ${i === c.jacket ? 'active' : ''}" data-act="wear-${i}" ${need > lv ? 'disabled' : ''}><i style="color:#${color.toString(16).padStart(6, '0')}">${icon('shirt')}</i>${n}<small>${need > lv ? 'Level ' + need : i === c.jacket ? 'Dipakai' : 'Pakai'}</small></button>`,
          )
          .join('') +
        '</div>',
    ]
  if (name === 'explore') {
    const canTravel = !sim.player.driving && !r && !sim.panorama
    const next = tokens
      .filter((v, i) => !c.coins.includes(i))
      .sort((a, b) => dist(sim.player, a) - dist(sim.player, b))[0]
    return [
      'Jelajah',
      bar +
        (next
          ? button(
              'coin-' + tokens.indexOf(next),
              'Lacak koin X terdekat',
              'star',
              'Kumpulkan semua untuk bonus Rp100.000',
              Math.round(dist(sim.player, next)) + ' m',
              false,
              !!r,
            )
          : '<p>Semua koin X sudah ditemukan!</p>') +
        '<p>' +
        (r
          ? 'Akhiri balapan untuk bepergian.'
          : !canTravel
            ? 'Turun dari kendaraan untuk perjalanan cepat.'
            : 'Pilih lokasi yang sudah dikunjungi untuk langsung pindah. Kendaraan tetap di tempat parkir terakhir.') +
        '</p>' +
        spots
          .map((s, i) => {
            const known = c.places.includes(i)
            return button(
              (known && canTravel ? 'warp-' : 'spot-') + i,
              s.name,
              s.icon,
              known ? 'Sudah dikunjungi' : 'Belum dikunjungi',
              known && canTravel ? 'Pindah' : 'GPS',
              false,
              !!r,
            )
          })
          .join(''),
    ]
  }
  return ['', '']
}
