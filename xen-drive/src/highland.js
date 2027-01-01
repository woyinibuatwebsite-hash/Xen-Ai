import * as T from './three.js'
import { std, texture } from './geo.js'
import { rng } from './network.js'

const needle = texture(384, 768, (c, w, h) => {
  const rand = rng(81)
  function stroke(x, y, X, Y, thick, col) {
    c.strokeStyle = col
    c.lineWidth = thick
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(X, Y)
    c.stroke()
  }
  stroke(192, 768, 191, 24, 6, '#463b32')
  for (let k = 0; k < 109; k++) {
    const t = rand() ** 0.93,
      height = 21 + t * 604,
      side = k % 2 ? 1 : -1
    const tone = rand() * 0.48 + 0.62
    const length = (9 + 162 * t ** 0.78) * (0.42 + rand() * 0.56)
    const angle = rand() * 0.82 - 0.21
    const x0 = 192 + rand() * 5 - 2.5,
      y0 = height
    const x = x0 + side * length,
      y = y0 + angle * length
    stroke(x0, y0, x, y, 1 + 3 * t, '#4a4333')
    for (let j = 0; j < 37; j++) {
      const q = j / 37,
        bx = x0 + (x - x0) * q,
        by = y0 + (y - y0) * q
      const r = (0.3 + 0.7 * (1 - q)) * (11 + rand() * 32) * (0.44 + t)
      const X = bx + side * (3 + rand() * 9),
        Y = by + (j % 3 ? -1 : 0.66) * r
      const light = (19 + rand() * 17 + 7 * (1 - t)) * tone
      stroke(bx, by, X, Y, 1.37 + 1.6 * t, 'hsl(153,26%,' + light + '%)')
      for (let n = 0; n < 5; n++) {
        const pos = n * 0.19
        stroke(
          bx + (X - bx) * pos,
          by + (Y - by) * pos,
          bx + (X - bx) * pos + rand() * 9 - 4,
          by + (Y - by) * pos - 3 - rand() * 9,
          1.67,
          'hsl(127,29%,' + (light + rand() * 13) + '%)'
        )
      }
    }
  }
})
const pine = std({ map: needle, alphaTest: 0.29, side: T.DoubleSide, roughness: 1 })
export function conifer(b, x, y, z, h) {
  const width = h * 0.262,
    r = x * 13 + z * 0.7
  for (let k = 0; k < 3; k++) {
    const a = r + (k * Math.PI) / 3,
      u = width * Math.sin(a),
      v = width * Math.cos(a)
    b.face(
      [x - u, y, z - v],
      [x + u, y, z + v],
      [x + u, y + h, z + v],
      [x - u, y + h, z - v],
      [0xb6bca1, 0xe1e8cc, 0xdad9a3][k],
      pine
    )
  }
}
// Pebble and grass clumps, sampled in world coordinates across sector seams.
const ground = texture(512, 512, (c, w, h) => {
  const rand = rng(8918)
  c.fillStyle = '#b3b09f'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 41000; i++) {
    c.fillStyle = ['#66432751', '#2024124d', '#ebe6c656', '#e9f2af51'][i % 4]
    const size = rand() ** 5 * 5
    c.fillRect(rand() * w, rand() * h, 1.2 + size, 2 + rand() * 6)
  }
})
export const hillside = std({ map: ground, roughness: 0.98, side: T.DoubleSide })
hillside.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 park;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npark=position;')
  shader.fragmentShader =
    'varying vec3 park;\n' +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
    vec2 uv=(park.xz+park.y*vec2(.18,.73));
    vec3 grass=texture2D(map,uv*.131).rgb;
    vec3 shrub=texture2D(map,uv.yx*.0152).rgb;
    vec3 bank=texture2D(map,uv*.0032).rgb;
    float clusters=smoothstep(.23,.46,shrub.r*.45+bank.g*.55);
    diffuseColor.rgb*= (.65*grass+.35*shrub)*mix(vec3(1.13,1.1,1.06),vec3(.39,.65,.75),clusters);
  `
    )
}
