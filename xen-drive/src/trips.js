import { links, onRoad, move, dist, itinerary, clamp } from './network.js'

// Entry, destination and lane are measured along the same road spline as traffic.
export const trips = [
  {
    title: 'Lintas Malam',
    desc: 'Terowongan Kala menuju kota',
    car: 3,
    color: 1,
    hour: 21.1,
    weather: 1,
    cam: 0,
    road: 'KA0',
    start: 223,
    finish: 841,
    yaw: 0.18,
    wing: true,
    pack: 'K A0 B0 C0 J K',
  },
  {
    title: 'Danau Aurora',
    desc: 'Hutan musim gugur dan pegunungan',
    car: 5,
    color: 6,
    hour: 20.7,
    weather: 1,
    cam: 0,
    road: 'MN',
    start: 342,
    finish: 1660,
    yaw: -0.56,
    wing: false,
  },
  {
    title: 'Jalur Palma',
    desc: 'Pesisir siang dengan setir putar',
    car: 3,
    color: 1,
    hour: 13.4,
    weather: 1,
    cam: 0,
    road: 'D0J',
    start: 545,
    finish: 31,
    yaw: 1.1,
    wing: false,
    wheel: true,
  },
  {
    title: 'Drift Lentera',
    desc: 'Jalan layang dan lampion sore',
    car: 1,
    color: 6,
    hour: 17.32,
    weather: 1,
    cam: 3,
    road: 'C2C3',
    start: 70,
    finish: 14,
    yaw: 0,
    wing: false,
    drift: true,
  },
  {
    title: 'Kota dari Kokpit',
    desc: 'Hujan di kaca dan lalu lintas kota',
    car: 1,
    color: 6,
    hour: 20.8,
    weather: 3,
    cam: 2,
    road: 'C2C3',
    start: 113,
    finish: 16,
    yaw: 0,
    wing: false,
    pack: 'C3 C2 C1 C0 B0 B1 B2 B3 C3',
  },
  {
    title: 'Badai Samudra',
    desc: 'Reli malam di jalan pesisir',
    car: 4,
    color: 7,
    hour: 22.3,
    weather: 3,
    cam: 0,
    road: 'D0J',
    start: 627,
    finish: 19,
    yaw: 0.17,
    wing: false,
    pack: 'J D0 D1 D2 C2 C1 C0 J',
  },
]
export function sheltered(road) {
  return (
    !!road &&
    ((road.edge.id === 'KA0' && road.s > 160 && road.s < 518) ||
      (road.edge.id === 'D0J' && road.s > 209 && road.s < 360))
  )
}
const fleets = new Map()
function addConvoy(g, t) {
  if (!t.pack) return
  for (const reverse of [false, true]) {
    const route = reverse ? t.pack.split(' ').reverse().join(' ') : t.pack
    if (!fleets.has(route)) fleets.set(route, itinerary(route))
    const line = fleets.get(route)
    const section = line.parts.find((a) => a.edge === links[t.road])
    const from = section.start + (section.rev ? section.edge.len - t.start : t.start)
    let i = 0
    for (const gap of reverse ? [43, 85, 145, 210, 278] : [32, 61, 106, 162, 218, 285]) {
      const lane = ++i % 2 ? -3.2 : -6.72
      const d = from + (reverse ? -gap : gap)
      const q = line.at(d, lane)
      if (g.traffic.some((o) => dist(q, o) < 12) || dist(g.p, q) < 16) continue
      g.traffic.push({
        ...q,
        d,
        line,
        lane,
        style: (i + (reverse ? 1 : 0)) % 4,
        color: [1, 6, 2, 0, 6, 1, 5][i],
        v: 9 + i,
        max: 11 + i * 1.6,
      })
    }
  }
}
export function tours(g) {
  const { s, p, traffic } = g
  let previous
  function endTour() {
    if (!previous) return false
    Object.assign(s, previous.settings)
    g.tour = null
    g.cancel()
    g.setPosition(previous.p)
    Object.assign(p, previous.p)
    Object.assign(g, previous.state)
    traffic.splice(0, traffic.length, ...previous.traffic)
    previous = null
    g.lighting(true)
    return true
  }
  function startTour(id) {
    const trip = trips[id]
    if (!trip || g.race || g.job || g.drift) return false
    endTour()
    const { hour, weather, cam, wheel } = s
    const { camYaw, camPitch, look, mark, gps, clock, hit, flash } = g
    previous = {
      settings: { hour, weather, cam, wheel },
      p: { ...p },
      state: { camYaw, camPitch, look, mark, gps, clock, hit, flash, weather: g.weather },
      traffic: traffic.map((o) => ({ ...o })),
    }
    g.cancel()
    const e = links[trip.road],
      rev = trip.finish < trip.start
    const start = move(onRoad(e, trip.start, rev), -3.25)
    g.setPosition(start)
    g.flash = 0
    p.nitro = 1
    p.tilt = Math.atan2(onRoad(e, trip.start + 2).h - onRoad(e, trip.start - 2).h, 4) * (rev ? -1 : 1)
    g.tour = {
      ...trip,
      id,
      entered: clock,
      points: 0,
      combo: 0,
      grace: 0,
      mult: 1,
      vehicle: {
        color: trip.color,
        wing: trip.wing,
        upgrades: [0, 0, 0, 0],
        damage: 0,
        fuel: 100,
        rim: trip.car === 4 ? 0 : 1,
        neon: 0,
      },
    }
    Object.assign(s, { hour: trip.hour, weather: trip.weather, cam: trip.cam, wheel: trip.wheel ?? wheel })
    g.weather = s.weather
    g.camYaw = trip.yaw
    g.look = trip.yaw ? 1.05 : 0
    for (let i = traffic.length - 1; i >= 0; i--) {
      const b = traffic[i]
      if (dist(b, p) < (trip.drift ? 220 : 24)) traffic.splice(i, 1)
      else b.hidden = false
    }
    addConvoy(g, trip)
    g.lighting(true)
    if (!trip.drift) {
      const dest = trip.road === 'C2C3' ? onRoad(links.C0C1, 33, true) : onRoad(e, trip.finish, rev)
      g.pin({ ...dest, name: trip.title })
    }
    return true
  }
  function updateTour(dt) {
    const t = g.tour
    if (!t?.drift) return
    if (g.hit > 0) t.combo = t.grace = 0
    else if (p.v > 6 && Math.abs(p.slip) > 0.15) {
      t.grace = 1.45
      t.combo += dt
      t.mult = clamp(1 + Math.floor(t.combo / 2), 1, 5)
      t.points += dt * p.v * Math.abs(p.slip) * t.mult * 8
    } else if ((t.grace -= dt) <= 0) t.combo = 0
    if (!t.combo) t.mult = 1
  }
  // Only the car and scene are temporary. A player's graphics or volume changes persist.
  return { startTour, endTour, updateTour, saveData: () => (previous ? { ...s, ...previous.settings } : s) }
}
