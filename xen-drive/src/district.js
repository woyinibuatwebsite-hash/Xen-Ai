import * as T from './three.js'
import { Geo, add, group, plain, chrome, glass, neon, std, texture, shadow } from './geo.js'
import { move, dist, rng } from './network.js'

// The entire set of storefronts and LED panels fits in one shared atlas.
const atlas = new T.Texture()
atlas.colorSpace = T.SRGBColorSpace
atlas.anisotropy = 8
const image = new Image()
image.onload = () => {
  atlas.image = image
  atlas.needsUpdate = true
}
image.src = 'assets/district.webp'
export const market = std({ map: atlas, emissiveMap: atlas, emissive: 0xffffff, roughness: 0.38 })
const led = std({ map: atlas, emissiveMap: atlas, emissive: 0xffffff, roughness: 0.46, metalness: 0.04 })
export function daylight(night) {
  led.emissiveIntensity = 0.61 + night * 0.76
  market.emissiveIntensity = 0.23 + 0.77 * night
}
const metal = 0x262d34
export function atlasFace(b, index, points) {
  const mat = index < 4 ? led : market
  b.face(...points, 0xffffff, mat)
  const u = (index % 2) * 0.5,
    v = 0.75 - Math.floor(index / 2) * 0.25
  const a = b.data.get(mat).uv
  a.splice(-8, 8, u + 0.004, v + 0.004, u + 0.496, v + 0.004, u + 0.496, v + 0.246, u + 0.004, v + 0.246)
}

// A short rear projection from each pane intersects a ceiling, a side wall
// or the back of a room. Mullions and blinds remain on the glass plane.
const light = { value: 0 }
export function nightWindows(night) {
  light.value = night
}
export function interiors(mat, deco) {
  mat.customProgramCacheKey = () => (deco ? 'rooms-stone-14' : 'rooms-glass-14')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.cityNight = light
    shader.vertexShader =
      'varying vec3 wallPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nwallPos=(modelMatrix*vec4(transformed,1.)).xyz;'
      )
    shader.fragmentShader =
      'varying vec3 wallPos;uniform float cityNight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 cell=vMapUv*vec2(${deco ? '6.' : '8.'},8.);
      vec2 windowUV=fract(cell),pane=abs(windowUV-.5);
      float lineWidth=max(fwidth(cell.x),fwidth(cell.y));
      float nearGlass=1.-smoothstep(.16,.75,lineWidth);
      vec2 bound=vec2(${deco ? '.389,.390' : '.464,.446'});
      vec2 aperture=1.-smoothstep(bound-.018,bound,pane);
      float mask=aperture.x*aperture.y*smoothstep(.01,.031,pane.x)*smoothstep(.006,.023,abs(windowUV.y-.76));
      vec3 wn=inverseTransformDirection(normal,viewMatrix);
      vec3 eye=normalize(wallPos-cameraPosition);
      vec3 seed=floor(wallPos*.003)+vec3(floor(cell.x),floor(cell.y),0.);
      float rnd=fract(sin(dot(seed,vec3(146.3,27.57,75.6)))*437.5);
      vec3 d=vec3(dot(eye,vec3(wn.z,0.,-wn.x)),eye.y,max(.04,-dot(wn,eye)));
      vec3 loc=vec3(windowUV-.5,0.);
      vec3 farEdge=vec3(sign(d.xy)*.5,.84);
      vec3 hit=(farEdge-loc)/(d+vec3(.00001));
      vec3 wall=loc+d*min(hit.x,min(hit.y,hit.z));
      float ceiling=smoothstep(.492,.499,wall.y);
      float strip=ceiling*(1.-smoothstep(.023,.039,abs(fract(wall.z*2.)-.57)))*(1.-smoothstep(.24,.32,abs(wall.x)));
      float shade=.66+.34*ceiling-.22*smoothstep(.485,.498,abs(wall.x));
      float curtain=smoothstep(.38,.43,abs(windowUV.x))*step(.71,rnd);
      float screen=step(rnd,.31)*smoothstep(.02,.06,windowUV.y)*step(windowUV.y,.23+rnd);
      vec3 reflectedSky=mix(vec3(.21,.31,.41),vec3(.014,.043,.078),cityNight);
      vec3 r=reflect(eye,wn);
      float angle=atan(r.x,r.z);
      float blocks=floor(angle*11.);
      float skyline=.063+.29*fract(sin(blocks*97.31)*733.5);
      float openSky=smoothstep(skyline-.012,skyline+.012,r.y);
      float rim=pow(1.-max(0.,dot(wn,-eye)),3.);
      float insideLight=step(.69,rnd)*cityNight;
      vec3 lightTone=mix(vec3(1.,.59,.29),vec3(.6,.81,1.),step(.86,rnd));
      vec3 windowColor=outgoingLight*(.39+.47*shade+.11*rnd)*(1.-.39*screen);
      windowColor+=reflectedSky*(.22+.55*rim)*(.11+openSky)*(.77+.23*rnd);
      windowColor+=lightTone*(insideLight*(.085*shade+.57*strip)+curtain*.055);
      outgoingLight=mix(outgoingLight,windowColor,mask*nearGlass);
      outgoingLight*=.71+.29*smoothstep(4.,23.,wallPos.y);
      #include <opaque_fragment>`
      )
  }
  return mat
}

function facing(b, x, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const pt = (u, y, d) => [x + u * c + d * s, y, z - u * s + d * c]
  const box = (u, y, d, w, h, l, color, m = plain) => b.box(...pt(u, y, d), w, h, l, color, m, angle)
  const screen = (idx, u, y, d, w, h) =>
    atlasFace(b, idx, [
      pt(u - w / 2, y - h / 2, d),
      pt(u + w / 2, y - h / 2, d),
      pt(u + w / 2, y + h / 2, d),
      pt(u - w / 2, y + h / 2, d),
    ])
  return { box, pt, screen }
}
export function streetScreens(bucket) {
  for (const [x, z, angle, k, w, y] of [
    [119.7, 110, -1.15, 0, 17, 12.25],
    [80, 111, 1.1, 1, 15, 12.8],
    [119, 5, -2.12, 2, 15, 13.4],
    [80, 4, 2.03, 0, 15, 11.4],
    [119, -126, -1.01, 3, 17, 12],
    [81, -119, 1.27, 2, 16, 16.8],
    [-120, 118, -1.11, 3, 17, 13],
    [-159, 117, 1.1, 2, 14, 12],
    [-120, -128, -1.21, 0, 16, 13.4],
    [-158, -124, 1.2, 1, 16, 12],
    [118, 243, -2.11, 3, 16, 12.4],
    [82, 242, 2.15, 2, 16, 12],
    [280, 42, -2.54, 1, 15, 11],
    [-86, 41, 2.69, 0, 14, 10.8],
    [46, -161, -0.56, 2, 17, 13],
    [156, -162, 0.52, 1, 16, 13],
    [154, 41, 2.64, 3, 17, 13],
    [-198, -161, -0.51, 0, 16, 12.55],
  ]) {
    const b = bucket(x, z),
      { pt, box, screen } = facing(b, x, z, angle)
    const h = w / 2
    box(0, y, 0, w + 0.44, h + 0.51, 0.56, metal)
    screen(k, 0, y, 0.304, w, h)
    box(0, y - h * 0.5 - 0.14, 0.284, w + 0.2, 0.056, 0.072, 0xbecfd3, chrome)
    for (const side of [-1, 1]) {
      const p = side * w * 0.28
      box(p, y, -0.41, 0.31, h + 0.74, 0.47, metal)
      for (let sign of [-1, 1]) {
        box(p, y + sign * h * 0.36, -3.75, 0.25, 0.25, 7.2, metal)
        b.pipe(pt(p, y, -0.52), pt(p, y + sign * h * 0.36, -6.8), 0.115, 0.115, metal, plain, 5, false)
      }
      box(p, y - h * 0.5 - 0.52, 0.33, 1.4, 0.12, 0.3, metal)
      box(p, y - h * 0.5 - 0.59, 0.33, 1.14, 0.05, 0.21, 0xffe1b1, neon)
    }
  }
}

// Storefronts have a covered threshold, a row of recessed windows and a
// separate steel frame. Place the detail on the road-facing side of each bay.
export function serviceFront(b, p, angle) {
  const center = move(p, 16.3 * p.side)
  const { box, screen } = facing(b, center.x, center.z, -angle)
  const h = p.h
  for (const s of [-1, 1]) {
    const index = p.kind === 'dealer' ? 6 : p.kind === 'taxi' ? (s < 0 ? 7 : 4) : p.kind === 'fuel' ? 5 : 6
    screen(index, s * 5.08, h + 2.37, 4.54, 10.06, 4.64)
    box(s * 5.1, h + 4.74, 5.32, 10.2, 0.13, 1.94, 0x20252e)
    box(s * 5.1, h + 4.65, 5.96, 9.82, 0.035, 0.065, 0xffdc9a, neon)
    box(s * 10.3, h + 2.55, 4.72, 0.51, 5.28, 0.65, 0xaeafb1, chrome)
    box(s * 10.32, h + 2.6, 5.1, 0.22, 3.76, 0.08, 0xd5e8ef, neon)
  }
  box(0, h + 2.42, 4.79, 0.28, 4.88, 0.57, metal)
  box(0, h + 5.34, 4.58, 20, 0.97, 0.34, metal)
  box(0, h + 0.07, 5.53, 20.9, 0.105, 1.76, 0x979899)
}

function coach() {
  const b = new Geo(),
    shell = new T.Group()
  // Longitudinally ribbed stainless steel with a wraparound glazed band.
  b.box(0, 0.31, 0, 17.35, 0.4, 2.47, 0x1d2732)
  b.box(0, 1.59, 0, 17.65, 2.29, 2.97, 0xd7dee3, chrome)
  b.box(0, 2.89, 0, 17.22, 0.36, 2.74, 0xc4ccd0)
  for (const side of [-1, 1]) {
    b.box(0, 1.85, side * 1.493, 17.69, 1.34, 0.04, 0x182335, glass)
    b.box(0, 1.04, side * 1.519, 17.69, 0.19, 0.06, 0x107d83)
    b.box(0, 0.87, side * 1.519, 17.69, 0.067, 0.05, 0xffaa42)
    b.box(0, 2.617, side * 1.503, 17.64, 0.043, 0.04, 0x4ff7d8, neon)
    for (let i = -5; i <= 5; i++) {
      const x = i * 1.535
      if (Math.abs(i) === 4 || i === 0) {
        b.box(x, 1.51, side * 1.532, 1.45, 2.18, 0.092, 0x9daeba, chrome)
        b.box(x, 1.52, side * 1.585, 0.047, 2.18, 0.032, metal)
        for (let k of [-1, 1]) b.box(x + k * 0.353, 1.84, side * 1.588, 0.52, 0.891, 0.04, 0x365d68, glass)
      } else {
        b.box(x, 1.87, side * 1.532, 1.38, 0.97, 0.04, i % 3 ? 0xffe9bf : 0xbddfe4, neon)
        b.box(x, 1.49, side * 1.563, 1.394, 0.28, 0.023, 0x374653, glass)
        b.box(x + 0.24, 1.82, side * 1.576, 0.058, 1.1, 0.023, metal)
      }
    }
    b.box(side * 8.7, 1.86, 0, 0.42, 1.28, 2.58, 0x18343e, glass)
    b.box(side * 8.81, 0.86, 0, 0.21, 0.49, 2.7, 0x138089)
    for (const k of [-1, 1]) b.box(side * 8.957, 0.91, k * 0.879, 0.14, 0.179, 0.53, 0xffffd1, neon)
    b.box(side * 5, 3.13, 0, 3.9, 0.25, 1.98, 0x788388)
    b.box(side * 5, 0.21, 0, 3.7, 0.39, 2.96, metal)
  }
  return b.build(shell, false)
}
export function transit(scene, bucket) {
  streetScreens(bucket)
  for (const x of [-377, 337]) {
    const b = bucket(x, 60)
    b.box(x, 17.42, 60, 46, 0.68, 17.8, 0x5c7079)
    for (const side of [-1, 1]) {
      b.box(x, 14.89, 60 + side * 8.55, 46, 5.16, 0.31, 0x254355, glass)
      b.box(x, 16.93, 60 + side * 8.8, 46, 0.09, 0.28, 0xffbd64, neon)
      for (let i = -20; i <= 20; i += 4) b.box(x + i, 15.2, 60 + side * 8.81, 0.14, 4.25, 0.21, metal)
    }
  }
  const proto = coach()
  const trains = [1, -1].map((dir) => {
    const convoy = group(scene, 0, 12.54, 60 + dir * 4.1)
    for (const m of proto.children) {
      const instances = add(convoy, new T.InstancedMesh(m.geometry, m.material, 4))
      for (let j = 0; j < 4; j++)
        instances.setMatrixAt(j, new T.Matrix4().makeTranslation((j - 1.5) * 18.21, 0, 0))
    }
    return convoy
  })
  return (p, time) => {
    for (let i = 0; i < 2; i++) {
      const a = trains[i],
        theta = time * 0.053 + (i ? 3.86 : 0.35)
      a.position.x = -20 + 321 * Math.sin(theta)
      a.visible = Math.abs(p.z - 60) < 343 && Math.abs(p.x - a.position.x) < 373
    }
  }
}
