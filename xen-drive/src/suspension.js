import { clamp, mix } from './network.js'

// Wheelbase, body roll per g, pitch per g and spring frequency. The wheels
// follow the road grade while the sprung mass moves relative to the axles.
const tune = [
  [2.655, 0.043, 0.024, 2.26],
  [2.987, 0.057, 0.032, 1.86],
  [2.994, 0.074, 0.041, 1.53],
  [2.749, 0.032, 0.019, 2.64],
  [2.565, 0.056, 0.035, 2.02],
  [2.757, 0.029, 0.017, 2.81],
]
export function resetChassis(p) {
  for (const key of [
    'grade',
    'pitch',
    'pitchRate',
    'rollRate',
    'heaveRate',
    'ride',
    'rideRate',
    'tread',
    'frontAngle',
    'shiftTime',
    'curb',
    'rattle',
    'lateral',
    'longitudinal',
  ])
    p[key] = 0
}
function spring(p, key, rate, goal, hz, dt, damping = 0.76) {
  const omega = 2 * Math.PI * hz
  p[rate] += ((goal - p[key]) * omega * omega - 2 * damping * omega * p[rate]) * dt
  p[key] += p[rate] * dt
}
export function chassisStep(p, id, dt, travel, curb, grade, acceleration, yawRate) {
  if (dt <= 0) return
  const [axles, lean, dive, hz] = tune[id]
  const v = Math.abs(p.v)
  p.tread += Math.sign(p.v) * travel
  p.grade = mix(p.grade, grade, 1 - Math.exp(-dt * 20))
  const lateral = clamp((yawRate * p.v) / 9.81, -1.34, 1.34)
  const longitudinal = clamp(acceleration / 9.81, -1.48, 1.3)
  p.lateral = mix(p.lateral, lateral, 1 - Math.exp(-dt * 10))
  p.longitudinal = mix(p.longitudinal, longitudinal, 1 - Math.exp(-dt * 14))
  // Even when the wheel is at full lock the tyre angle at speed is small.
  const radiusAngle = Math.atan((axles * yawRate) / (Math.sign(p.v || 1) * Math.max(0.4, v)))
  p.frontAngle = mix(p.steer * 0.54, radiusAngle, clamp((v - 1) / 6, 0, 1))
  spring(p, 'roll', 'rollRate', lean * p.lateral, hz, dt)
  spring(p, 'pitch', 'pitchRate', dive * p.longitudinal, hz * 1.12, dt, 0.69)
  const step = clamp(curb / 0.41, 0, 1)
  if (Math.abs(step - p.curb) > 0.0001) {
    const kick = (step - p.curb) * Math.min(v * 0.051, 0.42)
    p.heaveRate += kick
    p.rattle = Math.min(1, p.rattle + Math.abs(kick) * 1.8)
  }
  p.curb = step
  p.rattle *= Math.exp(-dt * 7)
  const roadNoise = Math.sin(p.tread * 1.41) + 0.5 * Math.sin(p.tread * 3.69) + 0.3 * Math.sin(p.tread * 6.37)
  const uneven = (0.004 + step * 0.008) * roadNoise * clamp(v / 12, 0, 1)
  spring(p, 'ride', 'rideRate', 0.053 * step, hz * 1.7, dt)
  spring(p, 'lift', 'heaveRate', uneven - 0.008 * Math.abs(p.longitudinal), hz * 1.23, dt, 0.53)
  p.lift = clamp(p.lift, -0.042, 0.057)
  p.tilt = p.grade + p.pitch
}

// Smooth traffic turns between the incoming and outgoing lanes without
// forcing both directions to share the centre point of each junction.
export function trafficPose(line, d, lane) {
  const a = line.at(d)
  const u = a.leg,
    local = u.end - u.start - a.remain
  const run = 12
  if (local >= run && a.remain >= run) {
    a.x += Math.cos(a.yaw) * lane
    a.z += Math.sin(a.yaw) * lane
    return a
  }
  const signed = local < run ? local : -a.remain
  const t = (signed + run) / (2 * run),
    j = d - signed
  const from = line.at(j - run),
    to = line.at(j + run)
  const dx = Math.cos(from.yaw),
    dz = Math.sin(from.yaw),
    ex = Math.cos(to.yaw),
    ez = Math.sin(to.yaw)
  const x0 = from.x + dx * lane,
    z0 = from.z + dz * lane
  const x2 = to.x + ex * lane,
    z2 = to.z + ez * lane
  const mid = line.at(j)
  const mag = 1 + dx * ex + dz * ez
  const offset = lane / Math.max(mag, 0.85)
  const x1 = mid.x + (dx + ex) * offset,
    z1 = mid.z + (dz + ez) * offset
  const f = 1 - t
  a.x = f * f * x0 + 2 * f * t * x1 + t * t * x2
  a.z = f * f * z0 + 2 * f * t * z1 + t * t * z2
  a.yaw = Math.atan2(f * (x1 - x0) + t * (x2 - x1), -f * (z1 - z0) - t * (z2 - z1))
  return a
}
