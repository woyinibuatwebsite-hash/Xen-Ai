// Metres. +X east, +Z south. Heading 0 faces north, positive turns right.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const mix = (a, b, f) => a + (b - a) * f
export const wrap = (v, n) => ((v % n) + n) % n
export const delta = (a, b) => wrap(b - a + Math.PI, Math.PI * 2) - Math.PI
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const move = (p, r = 0, f = 0) => ({
  x: p.x + Math.cos(p.yaw) * r + Math.sin(p.yaw) * f,
  z: p.z + Math.sin(p.yaw) * r - Math.cos(p.yaw) * f,
  h: p.h,
  yaw: p.yaw,
})
export const dir = (a, b) => Math.atan2(b.x - a.x, a.z - b.z)
export const rng = (seed) => () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
export const nodes = {},
  edges = [],
  links = {}
export const zones = [
  'Pusat Sagara',
  'Tol Samudra',
  'Puncak Kala',
  'Pesisir Timur',
  'Bukit Amerta',
  'Teluk Nila',
]
export const X = [-380, -140, 100, 340],
  Z = [-420, -180, 60, 300, 570]
function node(id, x, z, h = 0) {
  nodes[id] = { id, x, z, h, links: [] }
}
X.forEach((x, i) => Z.forEach((z, j) => node('ABCD'[i] + j, x, z)))
node('B5', -140, 875)
node('C5', 100, 875)
node('J', 100, -970, 22)
node('K', -905, -970, 38)
node('M', -1300, 60, 108)
node('N', -805, 735, 43)
const cells = new Map()
const key = (x, z) => Math.floor(x / 50) * 1000 + Math.floor(z / 50)
function connect(a, b, zone, via = [], width = 10) {
  const u = nodes[a],
    v = nodes[b],
    line = [u, ...via.map(([x, z, h = 0]) => ({ x, z, h })), v],
    samples = []
  // Piecewise cubic Hermite curve with controllable grades and horizontal junctions.
  for (let i = 0; i < line.length - 1; i++) {
    const p = line[i],
      q = line[i + 1],
      prev = line[i - 1] || p,
      next = line[i + 2] || q
    const count = Math.ceil(dist(p, q) / 6)
    for (let j = 0; j < count; j++) {
      const t = j / count,
        smooth = t * t * (3 - 2 * t)
      const val = (k) =>
        mix(p[k], q[k], smooth) +
        t *
          (1 - t) *
          ((1 - t) * (q[k] - prev[k]) * (i || k !== 'h' ? 0.5 : 0) -
            t * (next[k] - p[k]) * (i < line.length - 2 || k !== 'h' ? 0.5 : 0))
      samples.push({ x: val('x'), z: val('z'), h: val('h') })
    }
  }
  samples.push({ x: v.x, z: v.z, h: v.h })
  let length = 0
  const edge = { a, b, id: a + b, zone, width, samples }
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i],
      q = samples[i + 1],
      prev = samples[i - 1]
    p.yaw = dir(prev || p, q || p)
    p.s = length
    if (!q) break
    const len = dist(p, q)
    const seg = { p, q, edge, len, dx: q.x - p.x, dz: q.z - p.z }
    const k = key(p.x, p.z)
    if (!cells.has(k)) cells.set(k, [])
    cells.get(k).push(seg)
    length += len
  }
  edge.len = length
  u.links.push({ to: b, edge })
  v.links.push({ to: a, edge })
  links[a + b] = links[b + a] = edge
  edges.push(edge)
}
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 5; j++) {
    const name = 'ABCD'[i]
    if (i < 3) connect(name + j, 'BCD'[i] + j, j < 3 ? 0 : 4)
    if (j < 4) connect(name + j, name + (j + 1), i === 3 ? 3 : j >= 3 ? 4 : 0, [], i === 3 ? 9 : 10)
  }
connect('A4', 'B5', 4, [
  [-374, 720],
  [-305, 836],
])
connect('B4', 'B5', 4)
connect('B5', 'C5', 4)
connect('C4', 'C5', 4)
connect(
  'C5',
  'D4',
  3,
  [
    [258, 855],
    [347, 769],
    [363, 664],
  ],
  9,
)
connect(
  'C0',
  'J',
  1,
  [
    [100, -525, 8],
    [100, -660, 21],
    [100, -840, 22],
  ],
  11,
)
connect(
  'J',
  'K',
  1,
  [
    [-145, -970, 22],
    [-460, -970, 22],
    [-700, -970, 27],
  ],
  11,
)
connect(
  'D0',
  'J',
  3,
  [
    [340, -534, 5],
    [304, -706, 16],
    [269, -893, 22],
    [192, -960, 22],
  ],
  9,
)
connect(
  'K',
  'M',
  2,
  [
    [-1120, -943, 48],
    [-1321, -832, 65],
    [-1380, -685, 80],
    [-1255, -572, 95],
    [-1118, -544, 104],
    [-1048, -453, 118],
    [-1188, -332, 137],
    [-1410, -310, 149],
    [-1510, -187, 141],
    [-1475, -64, 125],
    [-1340, 2, 110],
  ],
  7.7,
)
connect(
  'M',
  'N',
  2,
  [
    [-1260, 205, 101],
    [-1134, 275, 95],
    [-1008, 204, 87],
    [-880, 213, 81],
    [-841, 340, 76],
    [-971, 427, 66],
    [-1170, 459, 60],
    [-1220, 602, 54],
    [-1110, 710, 50],
    [-956, 737, 46],
  ],
  7.7,
)
connect(
  'N',
  'A4',
  4,
  [
    [-636, 713, 28],
    [-496, 607, 6],
  ],
  9,
)
connect(
  'A2',
  'M',
  1,
  [
    [-520, 60, 7],
    [-694, 32, 29],
    [-778, -54, 46],
    [-919, -102, 64],
    [-1054, -70, 79],
    [-1196, 53, 103],
  ],
  11,
)
connect(
  'K',
  'A0',
  1,
  [
    [-860, -756, 33],
    [-738, -636, 22],
    [-534, -587, 14],
    [-396, -538, 5],
  ],
  10,
)

// Nila circuit. Both causeways remain accessible in free roam.
node('P', 775, 60, 7)
node('Q', 775, 300, 7)
node('R', 1350, 180, 7)
for (const [a, b, z] of [
  ['D2', 'P', 60],
  ['D3', 'Q', 300],
]) {
  connect(
    a,
    b,
    5,
    [
      [411, z, 2],
      [498, z, 7],
      [568, z, 7],
      [679, z, 7],
    ],
    11,
  )
}
connect('P', 'Q', 5, [], 12)
connect(
  'P',
  'R',
  5,
  [
    [775, -52, 7],
    [858, -165, 7],
    [1003, -176, 7],
    [1100, -89, 9],
    [1224, -104, 14],
    [1336, -9, 13],
  ],
  12,
)
connect(
  'R',
  'Q',
  5,
  [
    [1336, 372, 7],
    [1260, 467, 7],
    [1125, 491, 7],
    [938, 491, 7],
    [823, 462, 7],
    [775, 395, 7],
  ],
  12,
)
export const arena = { x: 775, z: 180, h: 7, yaw: 0, radius: 58 }
export const signals = Object.values(nodes).filter((n) => n.links.length >= 3 && n.h === 0 && n.z <= 570)
export function green(n, now, vertical) {
  const phase = wrap(now + n.x * 0.02 + n.z * 0.034, 22)
  return vertical ? phase < 10 : phase >= 11 && phase < 21
}
export function interpolate(p, q, t) {
  return {
    x: mix(p.x, q.x, t),
    z: mix(p.z, q.z, t),
    h: mix(p.h, q.h, t),
    yaw: p.yaw + delta(p.yaw, q.yaw) * t,
  }
}
export function onRoad(e, s, reverse = false) {
  s = clamp(s, 0, e.len)
  let l = 0,
    r = e.samples.length - 1
  while (r - l > 1) {
    const i = (r + l) >> 1
    if (e.samples[i].s > s) r = i
    else l = i
  }
  const p = e.samples[l],
    q = e.samples[r],
    o = interpolate(p, q, (s - p.s) / (q.s - p.s))
  if (reverse) o.yaw += Math.PI
  return { ...o, s, edge: e }
}
export function nearest(pos, local = false) {
  let best = Infinity,
    seg,
    t
  function check(list) {
    if (!list) return
    for (const b of list) {
      const x = pos.x - b.p.x,
        z = pos.z - b.p.z
      const u = clamp((x * b.dx + z * b.dz) / (b.len * b.len), 0, 1)
      const d = (x - u * b.dx) ** 2 + (z - u * b.dz) ** 2
      if (d < best) {
        best = d
        seg = b
        t = u
      }
    }
  }
  const k = key(pos.x, pos.z)
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) check(cells.get(k + i * 1000 + j))
  if (!local && best > 42 * 42) for (const list of cells.values()) check(list)
  if (!seg) return null
  const { p, q, edge, len } = seg
  return { ...interpolate(p, q, t), edge, s: p.s + len * t, d: Math.sqrt(best) }
}
export const places = []
function place(id, name, kind, ab, offset, side = 1) {
  const edge = links[ab],
    p = onRoad(edge, edge.len * offset)
  places.push({ ...move(p, side * (edge.width + 4)), edge, s: p.s, side, id, name, kind, zone: edge.zone })
}
// Pull-outs are modelled as part of the drivable surface, off the through lanes.
place('garage', 'Garasi Utama', 'garage', 'C2C3', 0.53)
place('dealer', 'Galeri Motor', 'dealer', 'B2C2', 0.55, -1)
place('fuel', 'SPBU Sagara', 'fuel', 'C1C2', 0.53, -1)
place('shop', 'Bengkel Timur', 'shop', 'D2D3', 0.43)
place('hotel', 'Hotel Lentera', 'taxi', 'B0B1', 0.5)
place('port', 'Pelabuhan', 'taxi', 'D0D1', 0.53, -1)
place('park', 'Taman Amerta', 'park', 'B4C4', 0.44, 1)
place('beach', 'Pantai Biru', 'park', 'D3D4', 0.6, -1)
place('villa', 'Vila Selatan', 'taxi', 'B5C5', 0.5, -1)
place('mall', 'Pasar Kota', 'taxi', 'A2B2', 0.55, 1)
place('west', 'SPBU Barat', 'fuel', 'A3A4', 0.46)
place('hill', 'Pos Kala', 'park', 'KM', 0.55, 1)
place('cafe', 'Kafe Lereng', 'taxi', 'MN', 0.4, -1)
place('clinic', 'Bengkel Amerta', 'shop', 'C4C5', 0.47)
place('marina', 'Marina Nila', 'taxi', 'D2P', 0.65, -1)
place('pit', 'Pit Nila', 'shop', 'D3Q', 0.65, 1)
export const byId = Object.fromEntries(places.map((p) => [p.id, p]))
export function surface(pos) {
  const n = nearest(pos, true)
  if (!n) return null
  const bay = places.find((a) => a.edge === n.edge && Math.abs(a.s - n.s) < 22)
  const side = (pos.x - n.x) * Math.cos(n.yaw) + (pos.z - n.z) * Math.sin(n.yaw)
  const wide = bay && bay.side * side > 0 ? 11 * clamp((22 - Math.abs(bay.s - n.s)) / 7, 0, 1) : 0
  if (n.edge.id === 'PQ') {
    const d = dist(pos, arena)
    if (arena.radius - d > n.edge.width - n.d)
      return { ...n, x: arena.x, z: arena.z, d, side, limit: arena.radius, shoulder: 0 }
  }
  // Service bays are already included in limit. Elevated links and mountain roads have rails.
  const shoulder = [0, 4].includes(n.edge.zone) ? 12 : n.edge.zone === 3 && n.h < 1 ? 7 : 0
  return { ...n, side, limit: n.edge.width + wide, shoulder }
}
export function slice(e, a, b) {
  let list = e.samples.filter((v) => v.s > Math.min(a, b) && v.s < Math.max(a, b))
  if (a > b) list.reverse()
  return [onRoad(e, a), ...list, onRoad(e, b)]
}
// Dijkstra from both endpoints of the player's current link, including a direct same-link option.
export function route(start, end) {
  const a = nearest(start),
    b = nearest(end)
  const cost = {},
    prev = {},
    todo = new Set(Object.keys(nodes))
  cost[a.edge.a] = a.s
  cost[a.edge.b] = a.edge.len - a.s
  while (todo.size) {
    let u
    for (const id of todo) if ((cost[id] ?? Infinity) < (cost[u] ?? Infinity)) u = id
    if (!u) break
    todo.delete(u)
    for (const { edge, to } of nodes[u].links)
      if (todo.has(to) && cost[u] + edge.len < (cost[to] ?? Infinity)) {
        cost[to] = cost[u] + edge.len
        prev[to] = u
      }
  }
  const l = cost[b.edge.a] + b.s,
    r = cost[b.edge.b] + b.edge.len - b.s
  if (a.edge === b.edge && Math.abs(a.s - b.s) <= Math.min(l, r))
    return [start, ...slice(a.edge, a.s, b.s), end]
  let id = l <= r ? b.edge.a : b.edge.b
  const path = [id]
  while (prev[id]) {
    id = prev[id]
    path.unshift(id)
  }
  const out = [start, ...slice(a.edge, a.s, id === a.edge.a ? 0 : a.edge.len)]
  for (let i = 1; i < path.length; i++) {
    const e = links[path[i - 1] + path[i]]
    out.push(...(e.a === path[i - 1] ? e.samples : [...e.samples].reverse()))
  }
  const e = b.edge
  out.push(...slice(e, path.at(-1) === e.a ? 0 : e.len, b.s), end)
  return out
}
export const total = (line) => line.reduce((d, p, i) => (i ? d + dist(line[i - 1], p) : 0), 0)
// Directed continuous itinerary, used for AI, races and validation.
export function itinerary(ids) {
  const names = ids.split(' '),
    parts = []
  let length = 0
  for (let i = 1; i < names.length; i++) {
    const edge = links[names[i - 1] + names[i]]
    const rev = edge.b === names[i - 1]
    parts.push({ edge, rev, start: length, stop: nodes[names[i]], end: length + edge.len })
    length += edge.len
  }
  function at(d, lane = 0) {
    const s = wrap(d, length),
      leg = parts.find((a) => s < a.end) || parts[0]
    const t = s - leg.start,
      p = onRoad(leg.edge, leg.rev ? leg.edge.len - t : t, leg.rev)
    // Ease to the centre at tight urban junctions before steering into the next lane.
    const q = move(p, lane * clamp(Math.min(t, leg.end - s) / 17, 0, 1))
    return { ...q, leg, remain: leg.end - s }
  }
  const line = parts.flatMap((a) => (a.rev ? [...a.edge.samples].reverse() : a.edge.samples))
  return { length, parts, at, line }
}
