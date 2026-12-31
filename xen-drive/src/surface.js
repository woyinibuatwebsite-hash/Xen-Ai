// Uniform cubic B-spline subdivision on a regular quad cage. The boundary
// curves are clamped so adjacent panels can share an exact rim.
import * as T from './three.js'

function refine(row, loop) {
  const out = [],
    n = row.length
  for (let i = 0; i < n; i++) {
    const a = row[(i + n - 1) % n],
      b = row[i],
      c = row[(i + 1) % n]
    if (!loop && (i === 0 || i === n - 1)) out.push(b)
    else out.push(b.map((v, k) => (a[k] + 6 * v + c[k]) / 8))
    if (loop || i < n - 1) out.push(b.map((v, k) => (v + c[k]) * 0.5))
  }
  return out
}
const transpose = (rows) => rows[0].map((_, i) => rows.map((row) => row[i]))
export function subdivide(grid, levels, closed = false) {
  for (let k = 0; k < levels; k++) {
    grid = grid.map((row) => refine(row, closed))
    grid = transpose(transpose(grid).map((row) => refine(row, false)))
  }
  return grid
}

// Many separate strips can use one draw call. Normals are shared within
// each strip, never across seams between different sheet-metal panels.
export class Panels {
  parts = new Map()
  grid(m, grid, level = 0, closed = false, flip = false, color = 0xffffff) {
    const rows = subdivide(grid, level, closed)
    let b = this.parts.get(m)
    if (!b) this.parts.set(m, (b = { positions: [], indices: [], colors: [] }))
    const w = rows[0].length,
      offset = b.positions.length / 3
    const tint = new T.Color(color)
    rows.forEach((row, i) =>
      row.forEach(([x, y, z], j) => {
        b.positions.push(x, y, z)
        b.colors.push(tint.r, tint.g, tint.b)
        if (i === 0 || (!closed && j === w - 1)) return
        const a = offset + (i - 1) * w + j,
          d = a + w,
          c = d + 1 - (j === w - 1 ? w : 0),
          e = c - w
        if (flip) b.indices.push(a, d, e, e, d, c)
        else b.indices.push(a, e, d, d, e, c)
      }),
    )
    return rows
  }
  // Parallel-transport the cross section to avoid twists on tight bends.
  tube(m, path, r, sides = 6, color = 0xffffff) {
    const line = path.map((p) => new T.Vector3(...p)),
      axis = new T.Vector3(),
      normal = new T.Vector3(),
      y = new T.Vector3()
    const grid = line.map((p, i) => {
      axis.subVectors(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)]).normalize()
      if (i === 0) normal.set(Math.abs(axis.x) < 0.75 ? 1 : 0, Math.abs(axis.x) < 0.75 ? 0 : 1, 0)
      y.crossVectors(axis, normal).normalize()
      normal.crossVectors(y, axis)
      const width = typeof r === 'number' ? r : r[i]
      return Array.from({ length: sides }, (_, j) => {
        const a = (Math.PI * 2 * j) / sides
        return p
          .clone()
          .addScaledVector(normal, width * Math.cos(a))
          .addScaledVector(y, width * Math.sin(a))
          .toArray()
      })
    })
    this.grid(m, grid, 0, true, false, color)
  }
  build(node, shadow = true) {
    for (const [m, b] of this.parts) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
      g.setIndex(b.indices)
      g.computeVertexNormals()
      const part = new T.Mesh(g, m)
      node.add(part)
      part.castShadow = shadow && !m.userData.lamp
      part.receiveShadow = shadow
    }
    this.parts.clear()
  }
}
