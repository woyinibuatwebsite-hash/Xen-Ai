import { reflections } from './reflections.js'
import { effects } from './effects.js'
import * as T from './three.js'
import { vehicle, cockpit } from './motor.js'
import { cars } from './drive.js'
import { pedestrians } from './people.js'
import { world } from './world.js'
import { Geo, add, texture, neon, dispose } from './geo.js'
import { move, dist, clamp, delta, mix, rng } from './network.js'
const vert = `varying vec3 pos;
 void main(){vec4 p=modelMatrix*vec4(position,1.);pos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`
const noise = `
float hash(vec2 p){return fract(sin(dot(p,vec2(41.79,293.13)))*43758.21);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
float field(vec2 p){return .53*noise(p)+.29*noise(2.4*p)+.13*noise(p*5.3)+.05*noise(p*12.);}
uniform vec3 sun,topColor,horizon;
uniform float day,cloud,t;
varying vec3 pos;`
const skyFragment =
  noise +
  `
void main(){
 vec3 d=normalize(pos-cameraPosition);float h=max(d.y,0.),s=max(0.,dot(d,sun));
 vec3 sky=mix(horizon,topColor,pow(smoothstep(0.,.64,h),.56));
 vec2 uv=d.xz/(h+.064)*vec2(1.2,2.8)+vec2(t*.007,0.);
 float f=field(uv);
 float m=smoothstep(.49-.15*cloud,.76,f)*smoothstep(.015,.21,h);
 sky=mix(sky,mix(horizon,vec3(.79,.82,.9)*(.12+.88*day),.45)*(1.-.47*cloud),m);
 sky+=vec3(1.,.57,.22)*(pow(s,22.)*.46+pow(s,270.)*.45+smoothstep(.9996,.9998,s)*1.35)*(1.-cloud);
 sky+=step(.998,hash(floor(d.xy*710.)))*smoothstep(.08,.46,h)*(1.-day)*.6;
 gl_FragColor=vec4(sky,1.); }`
const seaFragment =
  noise +
  `
void main(){
 vec3 ray=normalize(pos-cameraPosition);
 vec2 w=pos.xz*vec2(.21,1.12)+vec2(t*.25,t*.63);
 float f=field(w);float shine=pow(max(0.,dot(reflect(ray,normalize(vec3(f*.2-.1,1.,noise(w)*.3-.15))),sun)),75.);
 vec3 water=mix(vec3(.023,.235,.31),vec3(.068,.65,.69),f)*(.18+.82*day);
 water=mix(water,horizon,.72*pow(1.-abs(ray.y),4.));
 water+=vec3(1.,.74,.4)*shine*(1.-cloud);
 water=mix(water,horizon,smoothstep(140.,1200.,distance(pos,cameraPosition)));
 gl_FragColor=vec4(water,1.);}`
function atmosphere(scene) {
  const rnd = rng(65)
  const env = texture(768, 384, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    for (const [y, col] of [
      [0, '#6484c6'],
      [0.36, '#a4ceff'],
      [0.48, '#ffdabf'],
      [0.51, '#35394d'],
      [1, '#293043'],
    ])
      g.addColorStop(y, col)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 44; i++) {
      const x = rnd() * w,
        y = h * 0.51 - rnd() * 70
      c.fillStyle = i % 2 ? '#141628' : '#35455b'
      c.fillRect(x, y, 9 + rnd() * 41, h * 0.54 - y)
      c.fillStyle = '#eff7ff'
      c.fillRect(x, y, 2, h * 0.5 - y)
    }
    c.fillRect(30, 80, 160, 9)
    c.fillRect(431, 132, 192, 10)
  })
  env.mapping = T.EquirectangularReflectionMapping
  scene.environment = env
  const u = {
    sun: { value: new T.Vector3() },
    horizon: { value: new T.Color() },
    topColor: { value: new T.Color() },
    day: { value: 1 },
    cloud: { value: 0 },
    t: { value: 0 },
  }
  const shader = (fragmentShader, side) =>
    new T.ShaderMaterial({ vertexShader: vert, fragmentShader, uniforms: u, side })
  const sky = add(scene, new T.Mesh(new T.SphereGeometry(3200, 30, 16), shader(skyFragment, T.BackSide)))
  // Draw the sky only where no opaque geometry has written depth.
  // A distant background also needs to fit inside the local reflection probe.
  sky.material.vertexShader = `varying vec3 pos;
    void main() {
      vec4 p=modelMatrix*vec4(position,1.);
      pos=p.xyz; gl_Position=projectionMatrix*viewMatrix*p;
      gl_Position.z=gl_Position.w*.9999999;
    }`
  sky.renderOrder = 100
  sky.frustumCulled = false
  sky.material.depthWrite = false
  const sea = add(
    scene,
    new T.Mesh(new T.PlaneGeometry(6200, 6200), shader(seaFragment, T.FrontSide)),
    0,
    -0.89,
    0,
  )
  sea.rotation.x = -Math.PI / 2
  const key = add(scene, new T.DirectionalLight(0xffebd1, 2.45))
  scene.add(key.target)
  Object.assign(key.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 0.5, far: 245 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.044
  key.shadow.bias = -0.00021
  const hemi = add(scene, new T.HemisphereLight(0xd2ecff, 0xe5cfbe, 1.15))
  const beam = add(scene, new T.SpotLight(0xfff7d4, 0, 64, 0.55, 0.55, 1.55))
  scene.add(beam.target)
  const point = add(scene, new T.PointLight(0x89b5ff, 0, 17, 1.6))
  let cloud = 0
  function update(game, cam, dt) {
    const { s, p, clock, weather } = game,
      t = ((s.hour - 6) * Math.PI) / 12,
      alt = Math.sin(t),
      day = clamp((alt + 0.18) * 3.7, 0, 1),
      warm = clamp(1.12 - Math.abs(alt) * 2.83, 0, 1),
      night = 1 - day
    cloud = mix(cloud, [0, 0, 0.47, 0.94][weather], dt === 0 ? 1 : 1 - Math.exp(-dt * 1.8))
    u.day.value = day
    u.cloud.value = cloud
    u.t.value = clock
    u.sun.value.set(0.012 + alt * 0.38, alt, Math.cos(t)).normalize()
    const col = new T.Color()
    u.horizon.value
      .setRGB(0.115, 0.175, 0.35)
      .lerp(col.setRGB(0.75, 0.874, 1), day)
      .lerp(col.setRGB(1, 0.724, 0.524), warm * day)
      .lerp(col.setRGB(0.51, 0.57, 0.69).multiplyScalar(0.25 + 0.75 * day), cloud)
    u.topColor.value
      .setRGB(0.018, 0.023, 0.1)
      .lerp(col.setRGB(0.092, 0.43, 0.82), day)
      .lerp(col.setRGB(0.16, 0.32, 0.505), warm)
      .lerp(col.setRGB(0.19, 0.23, 0.32).multiplyScalar(0.22 + day), cloud)
    sky.position.copy(cam.position)
    scene.fog.color.copy(u.horizon.value).convertSRGBToLinear()
    // Clear air above the bay keeps the wheel visible even on the low preset.
    const bay = clamp((p.x - 530) / 200, 0, 1)
    scene.fog.density = [0.0076, 0.0056, 0.00395][s.quality] * (1 - 0.28 * bay) + cloud * 0.0027
    scene.environmentIntensity = (0.23 + 0.67 * day) * (1 - cloud * 0.38)
    key.target.position.set(Math.round(p.x), Math.round(p.h), Math.round(p.z))
    key.position.copy(key.target.position).addScaledVector(u.sun.value, 92)
    key.position.y = p.h + Math.max(26, Math.abs(alt) * 90)
    key.intensity = 0.26 + day * (3.15 - warm * 0.65) * (1 - cloud * 0.92)
    key.color.set(0xc6dcff).lerp(col.set(0xfff8ea), day).lerp(col.set(0xffa666), warm)
    hemi.color.set(0x95baf5).lerp(col.set(0xe1eeff), day)
    hemi.groundColor.set(0x8f93bd).lerp(col.set(0xc1afa3), day)
    hemi.intensity = 0.57 + day * (0.98 - 0.3 * cloud)
    const a = move(p, 0, 2.41),
      b = move(p, 0, 26)
    beam.position.set(a.x, p.h + 0.87, a.z)
    beam.target.position.set(b.x, p.h - 0.9 + Math.sin(p.tilt) * 26, b.z)
    beam.intensity = p.lights ? 288 : 0
    const post = move(game.road, 8, 7)
    point.position.set(post.x, p.h + 7, post.z)
    point.intensity = s.quality ? 120 * night : 0
    return [night, Math.max(0, cloud * 2 - 1)]
  }
  return { key, update }
}
export function view3D(canvas, game) {
  const { p, s } = game
  const ctx = canvas.getContext('webgl2', { antialias: s.quality > 0, powerPreference: 'high-performance' })
  if (!ctx) return null
  const renderer = new T.WebGLRenderer({ canvas, context: ctx })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    cam = add(scene, new T.PerspectiveCamera(63, 1, 0.064, 4000))
  cam.layers.enable(1)

  scene.fog = new T.FogExp2(0xaed1ee, 0.005)
  const sky = atmosphere(scene),
    area = world(scene),
    walk = pedestrians(scene),
    inside = cockpit(cam)
  inside.root.traverse((o) => o.layers.set(1))
  const updateReflections = reflections(renderer, scene, cam)
  const models = new Map(),
    pool = [],
    gate = new Geo()
  for (let k of [-1, 1]) {
    gate.box(k * 8, 2.53, 0, 0.19, 5.1, 0.23, 0x52ecff, neon)
    gate.box(k * 7.68, 2.53, 0, 0.09, 5.1, 0.14, 0xf7fbff, neon)
  }
  gate.box(0, 5.11, 0, 16.2, 0.17, 0.25, 0x7bfaff, neon)
  gate.box(0, 0.122, 0, 15.8, 0.032, 0.28, 0x50e6ff, neon)
  const checkpoint = gate.build(scene, false)
  gate.floor(
    0,
    0.16,
    0,
    5.5,
    9,
    0x53e9ff,
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.46 }),
  )
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5
    gate.pipe([0, 2.35, 0], [Math.sin(a) * 0.84, 3.34, Math.cos(a) * 0.84], 0.078, 0.078, 0x78f7ff, neon)
    gate.pipe([0, 4.26, 0], [Math.sin(a) * 0.84, 3.34, Math.cos(a) * 0.84], 0.078, 0.078, 0xffffff, neon)
  }
  const pin = gate.build(scene, false)
  const updateFX = effects(scene, game)
  const rival = vehicle(scene, 3, { color: 3 })
  let car,
    version = '',
    level = -1,
    ratio = 1,
    follow = p.yaw,
    lastPos = { ...p }
  function resize() {
    const w = innerWidth,
      h = innerHeight
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    renderer.setPixelRatio(
      ratio *
        Math.min(
          devicePixelRatio,
          [0.84, 1.18, 1.65][s.quality],
          Math.sqrt([500000, 1080000, 2048000][s.quality] / (w * h)),
        ),
    )
    renderer.setSize(w, h, false)
  }
  function quality() {
    level = s.quality
    ratio = 1
    resize()
    renderer.shadowMap.enabled = level > 0
    sky.key.castShadow = level > 0
    sky.key.shadow.map?.dispose()
    sky.key.shadow.map = null
    sky.key.shadow.mapSize.setScalar(level === 2 ? 2048 : 1024)
    scene.traverse((o) => {
      if (o.material) o.material.needsUpdate = true
    })
  }
  function aim(dt) {
    if (dist(p, lastPos) > 12 || dt === 0) follow = p.yaw
    else follow += delta(follow, p.yaw) * (1 - Math.exp(-dt * 9))
    lastPos.x = p.x
    lastPos.z = p.z
    const yaw = (s.cam === 0 ? follow : p.yaw) + game.camYaw,
      h = cars[s.index].height
    let pitch = -p.tilt * Math.cos(game.camYaw) + game.camPitch
    const target = new T.Vector3()
    if (!s.cam) {
      const portrait = cam.aspect < 1
      const compact = s.touch && !portrait && innerHeight <= 720
      const width = 2.22 * Math.abs(Math.cos(game.camYaw)) + 4.68 * Math.abs(Math.sin(game.camYaw))
      const fit = portrait ? width / (cam.aspect * 1.08) + 0.8 : 0
      const length = Math.max(fit, game.drift ? 8.3 : compact ? 6.91 : 6.47) + Math.abs(p.v) * 0.021
      const r = clamp(0.171 + pitch, 0.04 - p.tilt, 0.94)
      cam.position.set(
        p.x - Math.sin(yaw) * Math.cos(r) * length,
        p.h + h * 0.802 + Math.sin(r) * length,
        p.z + Math.cos(yaw) * Math.cos(r) * length,
      )
      cam.position.y = Math.max(p.h + 0.8, cam.position.y)
      const focus =
        game.zoom > 1
          ? mix(1.14, h * 0.54, Math.min(1, (game.zoom - 1) * 2))
          : compact || portrait
            ? 0.75 + h * 0.22
            : 1.07 + h * 0.24
      target.set(p.x, p.h + focus, p.z)
    } else {
      const a = move(p, s.cam === 1 ? 0 : 0.337, s.cam === 1 ? 1.55 : -0.14)
      cam.position.set(a.x, p.h + (s.cam === 1 ? h * 0.77 + 0.15 : h * 0.89) + p.lift, a.z)
      pitch += s.cam === 1 ? 0.051 : 0.066
      target.set(
        a.x + Math.sin(yaw) * Math.cos(pitch),
        cam.position.y - Math.sin(pitch),
        a.z - Math.cos(yaw) * Math.cos(pitch),
      )
    }
    cam.lookAt(target)
    cam.rotateZ(p.roll * (s.cam === 2 ? 0.68 : 0.21))
    cam.fov = (s.cam === 2 ? 72 : 54) + (cam.aspect < 1 ? 14 : 0) + Math.abs(p.v) * 0.126 + (p.boost ? 6 : 0)
    if (!s.cam && game.drift) cam.fov += 10
    if (game.zoom) cam.fov = clamp(cam.fov / game.zoom, 24, 106)
    cam.updateProjectionMatrix()
    inside.root.visible = s.cam === 2
    if (inside.root.visible) inside.update(p, cam.aspect, s.index)
  }
  function render(dt) {
    if (level !== s.quality) quality()
    const opts = game.current(),
      sig = [s.index, opts.color, opts.rim, opts.wing].join('-')
    if (version !== sig) {
      if (car) dispose(car.root)
      car = vehicle(scene, s.index, opts, true)
      version = sig
    }
    car.update(p, dt, game.clock)
    car.root.visible = !s.cam
    aim(dt)
    let count = 0
    for (const bot of game.traffic) {
      if (bot.hidden || dist(bot, p) > [96, 150, 236][level]) continue
      const id = bot.style + ':' + bot.color
      if (!models.has(id)) {
        const t = vehicle(scene, bot.style, { color: bot.color })
        t.root.removeFromParent()
        models.set(id, t.root)
      }
      let slot = pool[count]
      if (!slot || slot.id !== id) {
        slot?.obj.removeFromParent()
        slot = pool[count] = { id, obj: add(scene, models.get(id).clone()) }
      }
      slot.obj.visible = true
      slot.obj.position.set(bot.x, bot.h + 0.034, bot.z)
      slot.obj.rotation.y = -bot.yaw
      count++
    }
    for (let n = count; n < pool.length; n++) pool[n].obj.visible = false
    rival.root.visible = !!game.race?.rival
    if (rival.root.visible) rival.update(game.race.rival, dt, game.clock)
    checkpoint.visible = !!game.race
    pin.visible = !game.race && !!game.mark
    if (game.mark) {
      const o = game.race ? checkpoint : pin,
        q = game.mark
      o.position.set(q.x, q.h, q.z)
      o.rotation.y = -q.yaw
    }
    const [night, wet] = sky.update(game, cam, dt)
    area(p, s.quality, game.clock, night, wet)
    walk(game)
    updateFX(night, wet)
    updateReflections(game, car, wet, dt, ratio)
    renderer.render(scene, cam)
  }
  resize()
  return {
    render,
    resize,
    renderer,
    adapt(slow) {
      const next = clamp(ratio + (slow ? -0.085 : 0.035), 0.66, 1)
      if (Math.abs(next - ratio) > 0.01) {
        ratio = next
        resize()
      }
    },
  }
}
