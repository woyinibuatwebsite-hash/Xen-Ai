import { interpolate, mix, clamp, dist } from './network.js'
const axis = (x, min, max) => (Number.isFinite(x) ? clamp(x, min, max) : 0)
const index = (x, len) => (Number.isInteger(x) && x >= 0 && x < len ? x : 0)

export function sampleCar(g, id, seq) {
  const { p } = g,
    a = g.current(),
    round = (x, n) => Math.round((x || 0) * n) / n
  return {
    id,
    seq,
    style: g.carId,
    color: a.color,
    wing: !!a.wing,
    x: round(p.x, 100),
    z: round(p.z, 100),
    h: round(p.h + p.ride, 100),
    yaw: round(p.yaw, 10000),
    v: round(p.v, 100),
    slope: round(p.grade, 1000),
    pitch: round(p.pitch, 1000),
    roll: round(p.roll, 1000),
    steer: round(p.frontAngle, 1000),
    brake: !!p.brake,
    blink: p.blink,
    lights: !!p.lights,
  }
}

// Buffer one network interval in local monotonic time. Sequence numbers are
// optional to allow players still on the previous client to stay visible.
export function receiveCar(peers, self, q, now) {
  if (!q || typeof q.id !== 'string' || !q.id.length || q.id === self || q.id.length > 80) return
  if (
    ![q.x, q.z, q.h, q.yaw].every(Number.isFinite) ||
    Math.abs(q.x) > 3000 ||
    Math.abs(q.z) > 3000 ||
    Math.abs(q.h) > 350 ||
    Math.abs(q.yaw) > 1e6
  )
    return
  const previous = peers.get(q.id)
  const seq = Number.isSafeInteger(q.seq) ? q.seq : undefined
  if (previous && seq !== undefined && seq <= previous.seq) return
  const pose = {
    x: q.x,
    z: q.z,
    h: q.h,
    yaw: q.yaw,
    seen: now,
    seq,
    style: index(q.style, 6),
    color: index(q.color, 8),
    wing: q.wing === true,
    v: axis(q.v, -18, 130),
    slope: axis(q.slope, -0.82, 0.82),
    pitch: axis(q.pitch, -0.13, 0.13),
    roll: axis(q.roll, -0.17, 0.17),
    steer: axis(q.steer, -0.7, 0.7),
    blink: [1, -1].includes(q.blink) ? q.blink : 0,
    brake: q.brake === true,
    lights: q.lights === true,
  }
  if (
    !previous ||
    now - previous.seen > 1200 ||
    dist(previous.to, pose) > 39 ||
    previous.style !== pose.style
  ) {
    if (!previous && peers.size >= 128) return
    peers.set(q.id, { ...pose, from: pose, to: pose, span: 1 })
    return
  }
  const from = {
    x: previous.x,
    z: previous.z,
    h: previous.h,
    yaw: previous.yaw,
    v: previous.v,
    roll: previous.roll,
    pitch: previous.pitch,
    slope: previous.slope,
    steer: previous.steer,
  }
  Object.assign(previous, {
    from,
    to: pose,
    span: clamp(now - previous.seen, 72, 185),
    seq,
    seen: now,
    brake: pose.brake,
    lights: pose.lights,
    blink: pose.blink,
    wing: pose.wing,
    color: pose.color,
  })
}
export function movePeers(peers, now) {
  for (const [id, q] of peers) {
    if (now - q.seen > 12000) {
      peers.delete(id)
      continue
    }
    const t = clamp((now - q.seen) / q.span, 0, 1)
    const a = q.from,
      b = q.to
    Object.assign(q, interpolate(a, b, t))
    for (const k of ['v', 'roll', 'slope', 'pitch', 'steer']) q[k] = mix(a[k], b[k], t)
  }
}
