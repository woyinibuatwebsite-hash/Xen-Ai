import * as T from './three.js'
export const PI = Math.PI,
  TAU = PI * 2
export const mat = (props = {}) =>
  new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...props })
export const base = mat({ roughness: 0.76 }),
  metal = mat({ metalness: 0.48, roughness: 0.28 }),
  glass = mat({ metalness: 0.54, roughness: 0.12 }),
  lit = new T.MeshBasicMaterial({ vertexColors: true })
export const add = (o, obj, x = 0, y = 0, z = 0) => {
  o.add(obj)
  obj.position.set(x, y, z)
  return obj
}
export const group = (o, ...args) => add(o, new T.Group(), ...args)
export const tex = (w, h, draw, color = true) => {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d'), w, h)
  const t = new T.CanvasTexture(el)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  if (color) t.colorSpace = T.SRGBColorSpace
  return t
}
const unitBox = new T.BoxGeometry(),
  unitBall = new T.SphereGeometry(1, 14, 10)
const col = new T.Color(),
  v = new T.Vector3(),
  q = new T.Quaternion(),
  up = new T.Vector3(0, 1, 0)
const matrix = new T.Matrix4(),
  normal = new T.Matrix3(),
  cyl = new Map()
function tubeGeo(a, b, n) {
  const key = a + ',' + b + ',' + n
  if (!cyl.has(key)) cyl.set(key, new T.CylinderGeometry(b, a, 1, n))
  return cyl.get(key)
}
// Merge static parts by material. Positions and normals are transformed only once.
export class Batch {
  buckets = new Map()
  get(m = base) {
    if (!this.buckets.has(m)) this.buckets.set(m, { p: [], n: [], c: [], u: [], i: [] })
    return this.buckets.get(m)
  }
  put(geom, x, y, z, w, h, d, color, m, rot, uvx = 1, uvy = 1) {
    const r = this.get(m),
      offset = r.p.length / 3,
      att = geom.attributes
    col.set(color)
    if (rot?.isQuaternion) q.copy(rot)
    else if (Array.isArray(rot)) q.setFromEuler(new T.Euler(...rot))
    else q.setFromAxisAngle(up, rot || 0)
    matrix
      .makeRotationFromQuaternion(q)
      .scale(v.set(w, h, d))
      .setPosition(x, y, z)
    normal.getNormalMatrix(matrix)
    for (let i = 0; i < att.position.count; i++) {
      v.fromBufferAttribute(att.position, i).applyMatrix4(matrix)
      r.p.push(v.x, v.y, v.z)
      v.fromBufferAttribute(att.normal, i).applyNormalMatrix(normal)
      r.n.push(v.x, v.y, v.z)
      r.c.push(col.r, col.g, col.b)
      r.u.push(att.uv.getX(i) * uvx, att.uv.getY(i) * uvy)
    }
    for (let i of geom.index.array) r.i.push(offset + i)
  }
  box(x, y, z, w, h, d, c, m, rot, u, t) {
    this.put(unitBox, x, y, z, w, h, d, c, m, rot, u, t)
  }
  ball(x, y, z, w, h, d, c, m, rot) {
    this.put(unitBall, x, y, z, w, h, d, c, m, rot)
  }
  tube(a, b, r, s, c, m, n = 8) {
    const len = v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).length()
    if (!len) return
    q.setFromUnitVectors(up, v.normalize())
    this.put(
      tubeGeo(r, s, n),
      (a[0] + b[0]) * 0.5,
      (a[1] + b[1]) * 0.5,
      (a[2] + b[2]) * 0.5,
      1,
      len,
      1,
      c,
      m,
      q,
    )
  }
  quad(a, b, c, d, color, m, u = 1, t = 1, v0 = 0, u0 = 0) {
    const r = this.get(m),
      j = r.p.length / 3
    col.set(color)
    r.p.push(...a, ...b, ...c, ...d)
    r.i.push(j, j + 1, j + 2, j, j + 2, j + 3)
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      .cross({ x: d[0] - a[0], y: d[1] - a[1], z: d[2] - a[2] })
      .normalize()
    for (let k = 0; k < 4; k++) {
      r.n.push(v.x, v.y, v.z)
      r.c.push(col.r, col.g, col.b)
    }
    r.u.push(u0, v0, u + u0, v0, u + u0, t + v0, u0, t + v0)
  }
  floor(x, y, z, w, d, c, m, u = 1, t = 1) {
    const a = x - w / 2,
      b = x + w / 2,
      e = z - d / 2,
      f = z + d / 2
    this.quad([a, y, f], [b, y, f], [b, y, e], [a, y, e], c, m, u, t)
  }
  // Elliptical horizontal sections [height, half width, half depth, zOffset, xOffset]
  shape(rows, color, m, n = 16) {
    const r = this.get(m),
      off = r.p.length / 3
    col.set(color)
    for (let i = 0; i < rows.length; i++) {
      const [y, w, d, z = 0, x = 0] = rows[i],
        lo = rows[Math.max(i - 1, 0)],
        hi = rows[Math.min(i + 1, rows.length - 1)]
      for (let j = 0; j < n; j++) {
        const angle = (TAU * j) / n,
          s = Math.sin(angle),
          c = Math.cos(angle)
        r.p.push(x + w * s, y, z + d * c)
        v.set(d * s, 0, w * c)
        v.y =
          -(
            v.x * ((hi[1] - lo[1]) * s + (hi[4] || 0) - (lo[4] || 0)) +
            v.z * ((hi[2] - lo[2]) * c + (hi[3] || 0) - (lo[3] || 0))
          ) / (hi[0] - lo[0] || 0.001)
        v.normalize()
        r.n.push(v.x, v.y, v.z)
        r.u.push(j / n, i / (rows.length - 1))
        r.c.push(col.r, col.g, col.b)
        if (i) {
          const a = off + (i - 1) * n + j,
            b = off + (i - 1) * n + ((j + 1) % n)
          r.i.push(a, b, b + n, a, b + n, a + n)
        }
      }
    }
  }
  finish(parent, cast = true, receive = true) {
    const out = group(parent)
    for (const [m, r] of this.buckets) {
      const g = new T.BufferGeometry()
      for (const [k, a, n] of [
        ['position', r.p, 3],
        ['color', r.c, 3],
        ['normal', r.n, 3],
        ['uv', r.u, 2],
      ])
        g.setAttribute(k, new T.Float32BufferAttribute(a, n))
      g.setIndex(r.i)
      g.computeBoundingSphere()
      const mesh = add(out, new T.Mesh(g, m))
      mesh.castShadow = cast && !m.isMeshBasicMaterial
      mesh.receiveShadow = receive
    }
    this.buckets.clear()
    return out
  }
}
const smudge = tex(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(7,10,20,.88)')
  g.addColorStop(0.6, 'rgba(8,8,18,.55)')
  g.addColorStop(1, 'rgba(8,10,18,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
export const shade = new T.MeshBasicMaterial({
  map: smudge,
  vertexColors: true,
  depthWrite: false,
  transparent: true,
})
export function shadow(parent, w, d) {
  const batch = new Batch()
  batch.floor(0, 0.023, 0, w, d, 0xffffff, shade)
  return batch.finish(parent, false, false)
}
