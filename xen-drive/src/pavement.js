import * as T from './three.js'
import { plain, std, neon, chrome, texture, shadow } from './geo.js'
import { move, rng, onRoad } from './network.js'

// Use a common decal sheet for covers and storm drains. Grime is baked into
// the perimeter, the metal surface still receives sun and headlight.
const hardware = std({
  metalness: 0.39,
  roughness: 0.58,
  alphaTest: 0.21,
  map: texture(512, 256, (c) => {
    const rand = rng(4582)
    c.fillStyle = '#393838'
    c.beginPath()
    c.arc(128, 128, 127, 0, Math.PI * 2)
    c.fill()
    for (let r of [121, 117, 109, 91, 86, 26]) {
      c.beginPath()
      c.arc(128, 128, r, 0, Math.PI * 2)
      c.lineWidth = r === 109 ? 6 : 3
      c.strokeStyle = r === 109 ? '#121316' : '#696b68'
      c.stroke()
    }
    for (let x = -11; x < 12; x++)
      for (let y = -11; y < 12; y++) {
        const radius = Math.hypot(x, y)
        if (radius > 8 || radius < 2.64) continue
        c.fillStyle = '#1c1e22'
        c.fillRect(125 + x * 10, 125 + y * 10, 7, 7)
        c.fillStyle = '#70716f'
        c.fillRect(125 + x * 10, 125 + y * 10, 7, 2)
      }
    c.fillStyle = '#bab5a9'
    c.font = 'bold 29px sans-serif'
    c.fillText('X', 118, 139)
    c.fillStyle = '#62605e'
    c.fillRect(259, 2, 251, 252)
    c.fillStyle = '#28292a'
    c.fillRect(263, 5, 242, 246)
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 2; j++) {
        c.fillStyle = '#7b7a72'
        c.fillRect(269 + j * 117, 9 + i * 20, 114, 8)
        c.fillStyle = '#101115'
        c.fillRect(269 + j * 117, 18 + i * 20, 114, 9)
      }
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = i % 2 ? '#1a151446' : '#dbc29a42'
      c.fillRect(rand() * 512, rand() * 256, 1 + rand() * 2, 1 + rand() * 4)
    }
  }),
})
function cover(b, q, drain) {
  b.floor(q.x, q.h + 0.069, q.z, drain ? 0.42 : 0.89, drain ? 1.11 : 0.89, 0xffffff, hardware, -q.yaw)
  const uv = b.data.get(hardware).uv
  const u = drain ? 0.5 : 0
  uv.splice(-8, 8, u + 0.002, 0, u + 0.498, 0, u + 0.498, 1, u + 0.002, 1)
}
// Paint chips and grit use world coordinates so that the same wear crosses
// markings at a stop line and continues into the crosswalk.
export function lanePaint(mat) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 pavement;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npavement=position;')
    s.fragmentShader =
      'varying vec3 pavement;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      float age=texture2D(map,pavement.xz*.179).r;
      float scuff=texture2D(map,pavement.zx*.36).g;
      diffuseColor.rgb*=mix(.073,.85,smoothstep(.57,.921,min(age,scuff)))*(.3+.77*scuff);
    `
      )
  }
  return mat
}
export function details(g, e, p, q, i, paint, high) {
  const w = e.width
  if (p.s < 17 || q.s > e.len - 17 || e.id === 'PQ') return
  if (!high && i % 6 === 2) {
    for (const s of [-1, 1]) cover(g, move(p, s * (w - 0.84)), true)
    if (i % 12 === 2) cover(g, move(p, -4.36, 1.6), false)
  }
  if (i % 2 === 1) {
    for (const s of [-1, 1]) {
      const j = move(p, 0.255 * s)
      g.box(j.x, j.h + 0.08, j.z, 0.126, 0.049, 0.21, 0x484846, plain, -p.yaw)
      g.box(j.x, j.h + 0.093, j.z, 0.077, 0.021, 0.215, 0xf9c15d, neon, -p.yaw)
    }
  }
  if (!high && (i === 6 || i === e.samples.length - 8)) {
    const rev = i === 6
    const o = rev ? { ...p, yaw: p.yaw + Math.PI } : p
    function at(x, z) {
      const a = move(o, x, z)
      return [a.x, a.h + 0.072, a.z]
    }
    function patch(a, b, c, d) {
      g.face(at(...a), at(...b), at(...c), at(...d), 0xe1ded2, paint)
    }
    for (let k = 0; k < 2; k++) {
      const x = -(k + 0.5) * w * 0.5
      patch([x - 0.14, -2.04], [x + 0.14, -2.04], [x + 0.14, 1.22], [x - 0.14, 1.22])
      for (let s of [-1, 1]) {
        const pts = [
          [x, 1.04],
          [x + s * 0.74, 0.55],
          [x, 2.4],
          [x, 2.4],
        ]
        patch(...(s === 1 ? pts : pts.reverse()))
      }
      if (k) patch([x, -0.72], [x, 0.004], [x - 1.29, 0.82], [x - 1.29, 0.19])
    }
  }
  // Steel bridge expansion joints and shoulder studs.
  if (high && p.h > 2 && i % 10 === 0)
    for (let j of [-0.068, 0.068]) {
      const t = move(p, 0, j)
      g.floor(t.x, t.h + 0.065, t.z, w * 2, 0.083, 0x27272c, plain, -p.yaw)
    }
}
const puddleLight = new T.MeshBasicMaterial({
  map: texture(128, 128, (c) => {
    const a = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [x, v] of [
      [0, 0.58],
      [0.28, 0.36],
      [0.6, 0.117],
      [1, 0],
    ])
      a.addColorStop(x, 'rgba(255,255,255,' + v + ')')
    c.fillStyle = a
    c.fillRect(0, 0, 128, 128)
  }),
  vertexColors: true,
  toneMapped: false,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
})
export function lightPool(g, p, cool) {
  g.floor(p.x, p.h + 0.089, p.z, 16.44, 26.88, cool ? 0x9cdaef : 0xffce8d, puddleLight, -p.yaw)
}
export function lamps(night, wet) {
  puddleLight.visible = night > 0.018
  puddleLight.opacity = night * (0.256 + wet * 0.147)
}
