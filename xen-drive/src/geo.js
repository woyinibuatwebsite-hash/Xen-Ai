import * as T from './three.js'
export const tau = Math.PI * 2
export const std = (p = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.81, ...p })
export const plain = std(),
  chrome = std({ metalness: 0.55, roughness: 0.27 }),
  glass = std({ metalness: 0.51, roughness: 0.13 })
export const neon = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
export function add(parent, node, x = 0, y = 0, z = 0) {
  parent.add(node)
  node.position.set(x, y, z)
  return node
}
export const group = (parent, ...args) => add(parent, new T.Group(), ...args)
export function texture(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
const signs = new Map()
export function board(label, bg = '#172039', fg = '#ffffff') {
  const key = label + bg + fg
  if (!signs.has(key)) {
    const map = texture(512, 128, (c, w, h) => {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      c.strokeStyle = fg
      c.lineWidth = 4
      c.strokeRect(7, 7, w - 14, h - 14)
      c.fillStyle = fg
      c.font = 'bold 65px Arial'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(label, w / 2, 69, w - 45)
    })
    signs.set(key, new T.MeshBasicMaterial({ map, toneMapped: false }))
  }
  return signs.get(key)
}
const color = new T.Color(),
  A = new T.Vector3(),
  B = new T.Vector3(),
  Q = new T.Vector3()
const up = new T.Vector3(0, 1, 0),
  orient = new T.Quaternion()
// Static geometry is indexed and grouped into one buffer per material per sector.
export class Geo {
  data = new Map()
  face(a, b, c, d, tint, material = plain, u = 1, v = 1) {
    if (!this.data.has(material)) this.data.set(material, { position: [], color: [], uv: [], index: [] })
    const m = this.data.get(material),
      i = m.position.length / 3
    color.set(tint)
    m.position.push(...a, ...b, ...c, ...d)
    m.uv.push(0, 0, u, 0, u, v, 0, v)
    for (let k = 0; k < 4; k++) m.color.push(color.r, color.g, color.b)
    m.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  box(x, y, z, w, h, d, tint, m, angle = 0, u = 1, v = 1) {
    const s = Math.sin(angle),
      c = Math.cos(angle)
    const pos = (i, j, k) => [
      x + i * w * c * 0.5 + k * d * s * 0.5,
      y + j * h * 0.5,
      z + k * d * c * 0.5 - i * w * s * 0.5,
    ]
    const a = pos(-1, -1, 1),
      b = pos(1, -1, 1),
      e = pos(1, -1, -1),
      f = pos(-1, -1, -1)
    const A = pos(-1, 1, 1),
      B = pos(1, 1, 1),
      E = pos(1, 1, -1),
      F = pos(-1, 1, -1)
    this.face(a, b, B, A, tint, m, u, v)
    this.face(b, e, E, B, tint, m, u, v)
    this.face(e, f, F, E, tint, m, u, v)
    this.face(f, a, A, F, tint, m, u, v)
    this.face(A, B, E, F, tint, m, u, u)
    this.face(f, e, b, a, tint, m)
  }
  floor(x, y, z, w, d, col, m, angle = 0, u = 1, v = 1) {
    const s = Math.sin(angle),
      c = Math.cos(angle)
    const p = (i, k) => [x + i * w * c * 0.5 + k * d * s * 0.5, y, z + k * d * c * 0.5 - i * w * s * 0.5]
    this.face(p(-1, 1), p(1, 1), p(1, -1), p(-1, -1), col, m, u, v)
  }
  pipe(a, b, r, R, tint, m, n = 7, closed = true) {
    A.fromArray(a)
    B.fromArray(b).sub(A)
    if (!B.lengthSq()) return
    orient.setFromUnitVectors(up, B.normalize())
    function p(i, r, o) {
      const t = (i * tau) / n
      Q.set(r * Math.sin(t), 0, r * Math.cos(t)).applyQuaternion(orient)
      return [o[0] + Q.x, o[1] + Q.y, o[2] + Q.z]
    }
    let l = p(0, r, a),
      h = p(0, R, b)
    for (let i = 1; i <= n; i++) {
      const u = p(i, r, a),
        v = p(i, R, b)
      this.face(l, u, v, h, tint, m)
      if (closed) {
        this.face(b, h, v, b, tint, m)
        this.face(a, u, l, a, tint, m)
      }
      l = u
      h = v
    }
  }
  build(parent, shadow = true) {
    const result = group(parent)
    for (const [m, b] of this.data) {
      const geo = new T.BufferGeometry()
      for (const key of ['position', 'uv', 'color'])
        geo.setAttribute(key, new T.Float32BufferAttribute(b[key], key === 'uv' ? 2 : 3))
      geo.setIndex(b.index)
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
      const item = add(result, new T.Mesh(geo, m))
      item.castShadow = shadow && !m.isMeshBasicMaterial
      item.receiveShadow = !m.isMeshBasicMaterial
    }
    this.data.clear()
    return result
  }
}
const shadowTex = texture(128, 128, (c) => {
  const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#070715fa')
  grad.addColorStop(0.56, '#060818c0')
  grad.addColorStop(1, '#09102200')
  c.fillStyle = grad
  c.fillRect(0, 0, 128, 128)
})
export const shadow = new T.MeshBasicMaterial({ transparent: true, map: shadowTex, depthWrite: false })
export function dispose(root) {
  root.removeFromParent()
  root.traverse((x) => {
    if (x.geometry) x.geometry.dispose()
  })
}
