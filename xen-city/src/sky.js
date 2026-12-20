import * as T from './three.js'
import { tex, add, TAU } from './mesh.js'
import { rng, clamp, ease } from './map.js'
const rnd = rng(90)
const noise = tex(
  256,
  256,
  (c, w, h) => {
    const t = c.createImageData(w, h)
    for (let i = 0; i < t.data.length; i += 4) {
      t.data[i] = 255 * rnd()
      t.data[i + 1] = 255 * rnd()
      t.data[i + 2] = 255 * rnd()
      t.data[i + 3] = 255
    }
    c.putImageData(t, 0, 0)
  },
  false,
)
noise.minFilter = T.LinearFilter
const common = `
 uniform float tm,day,rain,warm;
 uniform sampler2D grain;
 uniform vec3 sun,top,horizon;
 varying vec3 w;
 float noiseAt(vec2 p){return texture2D(grain,p/256.).r;}
 float fbm(vec2 p){return .53*noiseAt(p)+.26*noiseAt(p*2.25)+.14*noiseAt(p*4.2)+.07*noiseAt(p*8.5);}
`
const skyFrag =
  common +
  `
 void main(){
  vec3 d=normalize(w-cameraPosition);
  float h=max(d.y,.001);
  float alignment=max(dot(d,sun),0.);
  float glow=pow(alignment,8.);
  vec3 color=mix(horizon,top,pow(min(h,1.),.425));
  vec3 amber=mix(vec3(1.,.77,.54),vec3(1.,.244,.038),warm);
  vec2 uv=d.xz*2.7/(h+.05)+tm*.022;
  float cloud=smoothstep(.425-.14*rain,.755,fbm(uv)+.067*fbm(uv*5.5));
  vec3 vapor=mix(vec3(.035,.046,.096),mix(vec3(.83,.87,.91),vec3(.88,.446,.2),warm),day);
  color=mix(color,vapor*(.52+glow*.46-rain*.4),cloud*.84*smoothstep(0.,.23,h));
  color+=(.17+warm*.47)*amber*glow*day*(1.-rain);
  color+=vec3(1.,.61,.24)*(pow(alignment,330.)*1.2+smoothstep(.99953,.99962,alignment)*8.)*day*(1.-rain)*(.98-.68*cloud);
  float moon=dot(d,normalize(vec3(.4,.51,-.9)));
  color+=(1.-day)*(vec3(.4,.69,1.)*(.16*pow(max(moon,0.),55.)+1.6*smoothstep(.99949,.99961,moon)) + step(.997,noiseAt(floor(d.xz*450./(h+.4))+.5))*smoothstep(.08,.55,h)*.66)*(1.-cloud);
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`
const oceanFrag =
  common +
  `
 void main(){
  vec2 uv=w.xz*vec2(.67,1.95);
  float f=fbm(uv*.49+vec2(tm*.4,tm*.19));
  vec3 n=normalize(vec3(.13*(f-.5),1.,.23*(noiseAt(uv+tm*.41)-.5)+.063*sin(uv.y+tm*1.4)));
  vec3 eye=normalize(w-cameraPosition);
  vec3 refl=reflect(eye,n);
  float spec=pow(max(0.,dot(sun,refl)),175.)*(1.-rain);
  vec3 water=mix(vec3(.013,.13,.21),vec3(.015,.43,.4),clamp((260.-w.x)/54.,0.,1.))*day+vec3(.006,.019,.036);
  vec3 color=mix(water*(.72+f*.5),horizon*.52,pow(1.-max(.0,-eye.y),9.)) + vec3(1.,.52,.19)*spec*day*2.;
  color+=smoothstep(.68,.78,f+.2*sin(w.x*2.2+tm*1.3))*clamp(1.-abs(w.x-210.)*.23,0.,1.)*day;
  color=mix(color,horizon,smoothstep(55.,480.,distance(cameraPosition,w)));
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`
const vertexShader = `varying vec3 w;
 void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`
export function atmosphere(scene, renderer) {
  const u = {}
  for (const [key, value] of Object.entries({
    tm: 0,
    sun: new T.Vector3(),
    top: new T.Color(),
    horizon: new T.Color(),
    day: 0,
    rain: 0,
    warm: 0,
    grain: noise,
  }))
    u[key] = { value }
  const shader = (fragmentShader, side) =>
    new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, side })
  const sky = add(scene, new T.Mesh(new T.SphereGeometry(850, 36, 20), shader(skyFrag, T.BackSide)))
  sky.material.depthWrite = false
  sky.renderOrder = -9
  sky.frustumCulled = false
  const sea = add(
    scene,
    new T.Mesh(new T.PlaneGeometry(1550, 1550), shader(oceanFrag, T.FrontSide)),
    0,
    -0.31,
    0,
  )
  sea.rotation.x = -Math.PI / 2
  const hemi = add(scene, new T.HemisphereLight(0xd8edff, 0xe1c3a0, 1.8)),
    key = add(scene, new T.DirectionalLight(0xffe8bd, 3))
  add(scene, key.target)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -38, right: 38, bottom: -38, top: 38, near: 0.5, far: 172 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.032
  key.shadow.bias = -0.00019
  renderer.shadowMap.type = T.PCFSoftShadowMap
  scene.fog = new T.FogExp2(0xf5dbba, 0.0048)
  // Coherent sky and city reflection probe for PBR surfaces.
  const env = tex(1024, 512, (c, w, h) => {
    let g = c.createLinearGradient(0, 0, 0, 512)
    for (const [a, b] of [
      [0, '#5173a1'],
      [0.4, '#adddff'],
      [0.48, '#fff2ce'],
      [0.51, '#90735c'],
      [0.56, '#43414a'],
      [1, '#172431'],
    ])
      g.addColorStop(a, b)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 160; i++) {
      c.fillStyle = rnd() < 0.25 ? '#7c7468' : '#354159'
      c.fillRect(1024 * rnd(), 263, 5 + rnd() * 24, -(5 + rnd() * 64))
    }
    c.fillStyle = '#fff'
    c.fillRect(205, 166, 34, 78)
  })
  env.mapping = T.EquirectangularReflectionMapping
  scene.environment = env
  const coords = new Float32Array(820 * 6)
  for (let i = 0; i < coords.length; i += 6) {
    coords[i] = rnd() * 44 - 22
    coords[i + 1] = rnd() * 24
    coords[i + 2] = rnd() * 44 - 22
    coords[i + 3] = coords[i] - 0.055
    coords[i + 4] = coords[i + 1] - 0.6
    coords[i + 5] = coords[i + 2]
  }
  const drops = add(
    scene,
    new T.LineSegments(
      new T.BufferGeometry(),
      new T.LineBasicMaterial({ transparent: true, opacity: 0.31, depthWrite: false, color: 0xddebff }),
    ),
  )
  drops.geometry.setAttribute('position', new T.BufferAttribute(coords, 3))
  drops.frustumCulled = false
  const daySky = new T.Color(0x59697e),
    dayFog = new T.Color(0xadb8c7),
    tone = new T.Color(),
    mix = (color, b, t) => color.lerp(tone.set(b), t)
  let view = 0,
    weather = 0
  function quality(level) {
    renderer.shadowMap.enabled = level !== 0
    key.castShadow = level !== 0
    const size = [512, 1024, 2048][level]
    if (key.shadow.mapSize.x !== size) {
      key.shadow.map?.dispose()
      key.shadow.map = null
      key.shadow.mapSize.set(size, size)
    }
    scene.traverse((o) => {
      if (o.material) o.material.needsUpdate = true
    })
    view = [0.0065, 0.0043, 0.00345][level]
  }
  function tick(dt, camera, p, hour, mode) {
    u.tm.value += dt
    sky.position.copy(camera.position)
    const t = ((hour - 6) / 24) * TAU,
      s = Math.sin(t),
      day = clamp((s + 0.16) * 3.2, 0, 1),
      warm = clamp(1.3 - Math.abs(s) * 3.25, 0, 1)
    weather = ease(weather, mode === 2 ? 1 : mode === 1 ? 0.54 : 0, 1.4, dt)
    u.day.value = day
    u.warm.value = warm
    u.rain.value = weather
    u.sun.value.set(0.32, s, Math.cos(t)).normalize()
    mix(
      mix(mix(u.top.value.set(0x060d29), 0x216cae, day), 0x334f79, warm * day),
      tone.set(0x151f36).lerp(daySky, day),
      weather,
    )
    mix(
      mix(mix(u.horizon.value.set(0x364872), 0xbdddf1, day), 0xff9d69, warm * day),
      tone.set(0x303951).lerp(dayFog, day),
      weather,
    )
    scene.fog.color.copy(u.horizon.value)
    scene.fog.density = view + 0.0037 * weather
    const sun = u.sun.value
    key.target.position.set(Math.round(p.x), 0, Math.round(p.z))
    key.position.copy(key.target.position).addScaledVector(sun, 65)
    key.position.y = Math.max(21, Math.abs(sun.y) * 65)
    key.intensity = 0.38 + day * (3.25 - 0.77 * warm) * (1 - weather * 0.93)
    mix(mix(key.color.set(0x94baff), 0xfff5e4, day), 0xffac65, day * warm)
    hemi.intensity = 0.61 + day * 1.16 - 0.4 * weather * day
    mix(hemi.color.set(0x9cadff), 0xd7eaff, day)
    mix(hemi.groundColor.set(0x75679a), 0xd6ad8a, day)
    scene.environmentIntensity = 0.19 + day * 0.52
    drops.visible = weather > 0.56
    if (drops.visible) {
      drops.position.set(p.x, -2, p.z)
      drops.material.opacity = (weather - 0.55) * 0.77
      for (let i = 1; i < coords.length; i += 6) {
        coords[i] = (coords[i] + 24 - dt * 16) % 24
        coords[i + 3] = coords[i] - 0.6
      }
      drops.geometry.attributes.position.needsUpdate = true
    }
    return { night: 1 - day, wet: Math.max(0, weather * 2 - 1) }
  }
  return { quality, tick }
}
