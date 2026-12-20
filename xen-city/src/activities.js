import { spots, dist, clamp } from './map.js'

// Save only lifetime progress. A live time trial never continues on a fresh page.
const circuit = (name, gold, silver, pay, line) => ({
  name,
  gold,
  silver,
  pay,
  gates: line.map(([x, z], i) => {
    const [a, b] = i ? line[i - 1] : line[1]
    const [u, v] = line[i + 1] || [x, z]
    const turn = (x - a) * (v - z) - (z - b) * (u - x)
    return {
      x,
      z,
      turn: turn > 0 ? 'Kanan' : turn < 0 ? 'Kiri' : '',
      across: x !== a,
      name: i === 0 ? 'Start' : i === line.length - 1 ? 'Finis' : 'Gerbang ' + i,
    }
  }),
})
export const races = [
  circuit('Sprint Samudra', 15, 23, 80000, [
    [160, 107],
    [160, 32],
    [160, -48],
    [160, -123],
    [160, -221],
  ]),
  circuit('Putaran Aruna', 50, 74, 140000, [
    [160, 107],
    [160, 0],
    [0, 0],
    [0, 160],
    [160, 160],
    [160, 107],
  ]),
  circuit('Lintas Kota', 95, 145, 225000, [
    [80, 160],
    [-160, 160],
    [-160, 0],
    [-80, 0],
    [-80, -160],
    [80, -160],
    [80, -80],
    [160, -80],
    [160, 160],
    [80, 160],
  ]),
]
export const tokens = [
  [176, 108],
  [205, 12],
  [204, -80],
  [178, -210],
  [185, 218],
  [72, 48],
  [8, 199],
  [-129, 88],
  [-232, 40],
  [-99, -232],
  [-8, -110],
  [87, -208],
].map(([x, z], i) => ({ x, z, coin: true, name: 'Koin X ' + (i + 1) }))
export const jackets = [
  ['Midnight', 0x20242b, 1],
  ['Aruna', 0x087e86, 1],
  ['Lava', 0xe3411a, 2],
  ['Cobalt', 0x2650cd, 3],
  ['Sakura', 0xcf4780, 4],
  ['Solar', 0xffae15, 5],
]
export const rank = (c) => 1 + Math.floor(c.xp / 200)
export const medal = (r, t) =>
  !t ? 'Belum dicoba' : t <= r.gold ? 'Emas' : t <= r.silver ? 'Perak' : 'Perunggu'
export const time = (t) =>
  Math.floor(t / 60) +
  ':' +
  String(Math.floor(t % 60)).padStart(2, '0') +
  '.' +
  String(Math.floor(t * 100) % 100).padStart(2, '0')
export const price = (n) => [40000, 80000, 145000][n]
export function career(source, completed = 0) {
  const d = source || {}
  const num = (v, m = 1e8) => (Number.isSafeInteger(v) ? clamp(v, 0, m) : 0)
  const indexes = (arr, n) =>
    Array.isArray(arr) ? [...new Set(arr.filter((v) => Number.isInteger(v) && v >= 0 && v < n))] : []
  const result = {
    xp: d.xp == null ? num(completed * 80) : num(d.xp),
    coins: indexes(d.coins, tokens.length),
    places: indexes(d.places, spots.length),
    jacket: num(d.jacket, jackets.length - 1),
    best: races.map((r, i) => {
      const t = d.best?.[i]
      return Number.isFinite(t) && t > 0 && t < 86400 ? t : 0
    }),
    tuning: [0, 1].map((i) => [0, 1, 2].map((j) => num(d.tuning?.[i]?.[j], 3))),
    wins: num(d.wins),
  }
  if (jackets[result.jacket][2] > rank(result)) result.jacket = 0
  return result
}
export function activities(player, state, ui) {
  const c = state.career
  let trial = null
  const gate = () => trial?.route.gates[trial.index]
  function begin(i) {
    if (!races[i]) return
    trial = { route: races[i], id: i, index: 0, elapsed: 0 }
    ui.notify(player.driving ? 'Lewati gerbang biru untuk mulai' : 'Naik kendaraan, lalu lewati start')
  }
  function cancel() {
    trial = null
  }
  function award(xp, pay, msg) {
    const prev = rank(c)
    c.xp += xp
    state.cash += pay
    ui.save()
    ui.sound(1)
    ui.notify(
      msg +
        (pay ? '  +' + ui.money(pay) : '') +
        '  ·  +' +
        xp +
        ' XP' +
        (rank(c) > prev ? '  ·  Level ' + rank(c) : ''),
    )
  }
  function explore() {
    for (let i = 0; i < spots.length; i++) {
      if (dist(player, spots[i]) < 10 && !c.places.includes(i)) {
        c.places.push(i)
        c.xp += 20
        ui.save()
        if (!trial) ui.notify(spots[i].name + ' ditemukan  ·  +20 XP')
      }
    }
    for (let i = 0; i < tokens.length; i++) {
      if (Math.abs(player.x - tokens[i].x) > 2.2 || c.coins.includes(i)) continue
      if (dist(player, tokens[i]) < 2.15) {
        c.coins.push(i)
        const all = c.coins.length === tokens.length
        award(all ? 120 : 35, all ? 110000 : 10000, 'Koin X ' + c.coins.length + '/' + tokens.length)
        break
      }
    }
  }
  function tick(dt) {
    explore()
    if (!trial) return
    if (trial.index) trial.elapsed += dt
    const dest = gate()
    if (
      !player.driving ||
      Math.abs(player.x - dest.x) > (dest.across ? 3 : 6.5) ||
      Math.abs(player.z - dest.z) > (dest.across ? 6.5 : 3)
    )
      return
    const { elapsed: t, route: r, id } = trial
    if (++trial.index < r.gates.length) {
      ui.sound(0)
      ui.notify(trial.index === 1 ? 'Mulai!' : dest.name + '  ·  ' + time(t))
      return
    }
    const record = !c.best[id] || t < c.best[id]
    if (record) c.best[id] = t
    c.wins++
    trial = null
    const bonus = t <= r.gold ? 50000 : t <= r.silver ? 20000 : 0
    award(
      100 + bonus / 1000,
      r.pay + bonus,
      medal(r, t) + '  ' + time(t) + (record ? '  ·  Rekor baru' : ''),
    )
  }
  function tune(i, k) {
    const n = c.tuning[i]?.[k],
      cost = price(n)
    if (!cost || state.cash < cost) return false
    state.cash -= cost
    c.tuning[i][k]++
    ui.save()
    ui.sound(0)
    return true
  }
  return {
    begin,
    gate,
    cancel,
    tick,
    award,
    tune,
    get trial() {
      return trial
    },
  }
}
