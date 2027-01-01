import { cabinHardware } from './cabin.js'
import { lens } from './lens.js'
import { sheltered } from './trips.js'
import { reflections } from './reflections.js'
import { effects } from './effects.js'
import * as T from './three.js'
import { vehicle, cockpit, poseTraffic } from './motor.js'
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
uniform float day,cloud,t,aurora,mountains;
varying vec3 pos;`
const skyFragment =
  noise +
  `
void main(){
 vec3 d=normalize(pos-cameraPosition);float h=max(d.y,0.),s=max(0.,dot(d,sun));
 vec3 sky=mix(horizon,topColor,pow(smoothstep(0.,.64,h),.56));
 // Two cloud decks are advected at different altitudes. Forward scatter
 // brings out the silver lining when looking toward the sun.
 vec2 uv=d.xz/(h+.087)*vec2(1.38,1.69)+vec2(t*.006,-t*.002);
 float coarse=field(uv*.61+8.);
 float f=field(uv+coarse*1.92);
 float detail=field(uv*5.3+.87*f);
 float mass=coarse*.38+f*.45+detail*.17;
 float m=smoothstep(.48-.207*cloud,.68-.075*cloud,mass)*smoothstep(.008,.14,h);
 float edge=clamp((field(uv+coarse*1.92+.089*sun.xz)-f)*2.5,-.3,.4);
 float glow=pow(s,12.);
 float silver=pow(s,32.)*(1.-smoothstep(.28,.96,m));
 float dusk=day*smoothstep(.44,.98,1.-abs(sun.y));
 vec3 scatter=mix(vec3(.926,.969,1.),vec3(1.,.74,.55),dusk);
 vec3 shade=mix(vec3(.42,.54,.683),vec3(.382,.388,.488),dusk);
 vec3 cloudColor=mix(scatter,shade,clamp(.14+m*.62+edge+.27*cloud-.28*glow,0.,1.));
 cloudColor*=mix(vec3(.064,.093,.146),vec3(1.),day)*(1.-.38*cloud);
 sky=mix(sky,cloudColor,m);
 sky+=vec3(1.,.68,.35)*(glow*.27+silver*.41+pow(s,260.)*.7+smoothstep(.99972,.99989,s)*1.5)*(1.-cloud)*(1.-.85*m)*day;
 // An offset lunar orbit retains a visible moon near twilight.
 vec3 moon=normalize(vec3(-sun.z*.82-.19,.21+.24*abs(sun.y),sun.x-.46));
 float lunar=max(0.,dot(d,moon)),r=length(d-moon);
 float disc=(1.-smoothstep(.014,.0157,r))*(.73+.29*noise(d.xy*252.));
 vec3 lunarGlow=vec3(.71,.84,.99)*(disc+.24*pow(lunar,236.)+.063*pow(lunar,18.));
 float spark=step(.998,hash(floor(d.xz/max(.031,h)*184.)))*smoothstep(.13,.56,h)*.47;
 sky+=(lunarGlow+spark)*(1.-day)*(1.-cloud)*(1.-.8*m);
 if(aurora>.002 && h>.0){
   float a=atan(d.x,-d.z);
   float noise0=field(vec2(a*3.5+.073*t,1.9));
   for(int i=0;i<2;i++){
     float k=float(i);
     float f1=a*(4.2+k)+.13*t+k*1.5;
     float edge=.09+.075*k+.054*sin(f1)+.027*sin(f1*2.7)+.082*noise0;
     float y=h-edge;
     float ray=noise(vec2(a*173.+t,1.43+k))+noise(vec2(a*46.-t*.76,.08))*.93;
     float ribbon=smoothstep(-.036,.023,y)*exp(-max(y,0.)*10.5)*(.23+.42*ray);
     sky+=mix(vec3(.048,.91,.48),vec3(.29,.07,.6),smoothstep(.04,.23,y))*ribbon*aurora;
   }
 }
 if (mountains>.01 && d.y<.38){
   float a=atan(d.x,-d.z);
   vec2 axis=vec2(a*6.,1.26);
   float ridge=.037+.21*field(axis)+.103*noise(vec2(a*12.,.4))+.032*field(axis*21.);
   vec2 rock=vec2(a*41.+d.y*17.,d.y*21.);
   float strata=field(vec2(a*17.,d.y*7.))-.52;
   float ledge=field(rock+vec2(strata*4.86,0.));
   ledge=ledge*.76+.24*field(rock*7.+ledge*3.7);
   float cuts=field(vec2(a*551.+d.y*237.+strata*24.,d.y*134.));
   float snow=smoothstep(.175,.193,d.y+.176*(ledge-.56)+.15*(cuts-.54));
   float depth=1.-smoothstep(ridge-.002,ridge+.002,d.y);
   vec3 face=mix(vec3(.204,.29,.362),vec3(.926,.979,1.),snow);
   face*=.25+.77*ledge+.32*cuts;
   face=mix(horizon*.74,mix(horizon,face*(.14+.91*day),.84),smoothstep(.0,.186,d.y));
   sky=mix(sky,face,depth*mountains);
 }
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
    aurora: { value: 0 },
    mountains: { value: 0 },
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
    0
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
    const alpine = clamp((-p.x - 778) / 226, 0, 1)
    const tunnel = sheltered(game.road)
    u.mountains.value = alpine
    u.aurora.value = night * alpine * (1 - cloud)
    u.day.value = day
    u.cloud.value = cloud
    u.t.value = clock
    u.sun.value.set(0.04 + alt * 0.54, alt, Math.cos(t) - alt * 0.24).normalize()
    const col = new T.Color()
    u.horizon.value
      .setRGB(0.107, 0.161, 0.232)
      .lerp(col.setRGB(0.817, 0.883, 0.934), day)
      .lerp(col.setRGB(1, 0.724, 0.524), warm * day)
      .lerp(col.setRGB(0.51, 0.57, 0.69).multiplyScalar(0.25 + 0.75 * day), cloud)
    u.topColor.value
      .setRGB(0.014, 0.022, 0.049)
      .lerp(col.setRGB(0.081, 0.297, 0.552), day)
      .lerp(col.setRGB(0.16, 0.32, 0.505), warm)
      .lerp(col.setRGB(0.19, 0.23, 0.32).multiplyScalar(0.22 + day), cloud)
    sky.position.copy(cam.position)
    scene.fog.color.copy(u.horizon.value).convertSRGBToLinear()
    // Clear air above the bay keeps the wheel visible even on the low preset.
    const bay = clamp((p.x - 530) / 200, 0, 1)
    scene.fog.density = [0.0067, 0.00477, 0.00358][s.quality] * (1 - 0.28 * bay) + cloud * 0.0027
    scene.fog.density *= 1 - 0.63 * alpine
    scene.environmentIntensity = (0.274 + 0.481 * day) * (1 - cloud * 0.27)
    key.target.position.set(Math.round(p.x), Math.round(p.h), Math.round(p.z))
    key.position.copy(key.target.position).addScaledVector(u.sun.value, 92)
    key.position.y = p.h + Math.max(26, Math.abs(alt) * 90)
    key.intensity = 0.31 + day * (3.38 - warm * 0.6) * (1 - cloud * 0.84)
    key.color.set(0xc6dcff).lerp(col.set(0xfff8ea), day).lerp(col.set(0xffa666), warm)
    hemi.color.set(0x91b2c8).lerp(col.set(0xe0eeff), day)
    hemi.groundColor.set(0x8f93bd).lerp(col.set(0xc1afa3), day)
    hemi.intensity = 0.584 + day * (0.715 - 0.15 * cloud)
    const a = move(p, 0, 2.41),
      b = move(p, 0, 26)
    beam.position.set(a.x, p.h + 0.87, a.z)
    beam.target.position.set(b.x, p.h - 0.9 + Math.sin(p.tilt) * 26, b.z)
    beam.intensity = p.lights ? 154 + night * 62 : 0
    if (tunnel) {
      key.intensity *= 0.1
      hemi.intensity = 0.97
      scene.environmentIntensity = 0.52
    } else if (alpine > 0.05) hemi.intensity += 0.64 * night * alpine
    const post = tunnel
      ? move(p, 0, (Math.round(game.road.s / 12) * 12 - game.road.s) * Math.cos(game.road.yaw - p.yaw))
      : move(
          game.road,
          (Math.round(game.road.s / 42) % 2 ? -1 : 1) * (game.road.edge.width - 2.6),
          Math.round(game.road.s / 42) * 42 - game.road.s
        )
    point.position.set(post.x, p.h + (tunnel ? 5.75 : 7), post.z)
    point.color.set(tunnel ? 0xe4f5ff : game.zone === 0 ? 0xffc78a : 0x89d0ed)
    point.intensity = tunnel
      ? 118
      : s.quality
        ? (112 + 59 * cloud) * night * (1 - Math.abs(game.road.s / 42 - Math.round(game.road.s / 42)) * 1.9)
        : 0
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
  const updateCabin = cabinHardware(renderer, scene, cam, inside)
  inside.root.traverse((o) => o.layers.set(1))
  const updateReflections = reflections(renderer, scene, cam)
  const finish = lens(renderer)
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
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.46 })
  )
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5
    gate.pipe([0, 2.35, 0], [Math.sin(a) * 0.84, 3.34, Math.cos(a) * 0.84], 0.078, 0.078, 0x78f7ff, neon)
    gate.pipe([0, 4.26, 0], [Math.sin(a) * 0.84, 3.34, Math.cos(a) * 0.84], 0.078, 0.078, 0xffffff, neon)
  }
  const pin = gate.build(scene, false)
  const updateFX = effects(scene, game)
  const rival = vehicle(scene, 3, { color: 3 })
  const onlineModels = new Map()
  let car,
    version = '',
    level = -1,
    ratio = 1,
    sweep = 0,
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
          Math.sqrt([500000, 1080000, 2048000][s.quality] / (w * h))
        )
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
    const outside = s.cam === 0 || s.cam === 3
    const film = s.cam === 3
    const t = game.clock - (game.tour?.entered ?? 0)
    const swing = clamp(-p.slip * 1.23 - p.steer * 0.24, -1.1, 1.1)
    const desired = film
      ? game.look > 0
        ? 0
        : Math.cos(0.37 * t) * (0.64 - 0.33 * clamp(Math.abs(p.v) / 20, 0, 1)) + swing
      : -p.slip * 0.52
    sweep = mix(sweep, desired, dt === 0 ? 1 : 1 - Math.exp(-dt * 4.8))
    const yaw = (outside ? follow : p.yaw) + game.camYaw + (outside ? sweep : 0),
      h = cars[game.carId].height
    let pitch = -p.tilt * Math.cos(game.camYaw) + game.camPitch
    const target = new T.Vector3()
    if (outside) {
      const portrait = cam.aspect < 1
      const compact = s.touch && !portrait && innerHeight <= 720
      const width =
        2.22 * Math.abs(Math.cos(game.camYaw + sweep)) + 4.68 * Math.abs(Math.sin(game.camYaw + sweep))
      const fit = portrait ? width / (cam.aspect * 1.08) + 0.8 : 0
      const length =
        Math.max(fit, game.drift ? 8.3 : film ? 7.07 : game.tour ? 6.41 : compact ? 7.39 : 7.14) +
        Math.abs(p.v) * 0.021
      const r = clamp(
        (film
          ? 0.109 + 0.041 * Math.sin(t * 0.85)
          : game.tour?.id === 1
            ? 0.176
            : game.tour?.id === 0
              ? 0.14
              : 0.171) + pitch,
        0.04 - p.tilt,
        0.94
      )
      cam.position.set(
        p.x - Math.sin(yaw) * Math.cos(r) * length,
        p.h + h * 0.802 + Math.sin(r) * length,
        p.z + Math.cos(yaw) * Math.cos(r) * length
      )
      cam.position.y = Math.max(p.h + 0.8, cam.position.y)
      const focus =
        game.zoom > 1
          ? mix(1.14, h * 0.54, Math.min(1, (game.zoom - 1) * 2))
          : compact || portrait
            ? 0.75 + h * 0.22
            : 1.07 + h * 0.24
      const ahead = move(p, -0.12 * p.lateral, Math.min(2.15, Math.abs(p.v) * 0.039))
      cam.position.y += p.ride + 0.51 * p.lift
      target.set(ahead.x, p.h + focus + 0.12 + p.ride + p.lift * 0.46, ahead.z)
    } else {
      const a = move(p, s.cam === 1 ? 0 : 0.337, s.cam === 1 ? 1.176 : -0.14)
      const seat = move(a, -0.047 * p.lateral, -0.042 * p.longitudinal)
      cam.position.set(seat.x, p.h + (s.cam === 1 ? h * 0.78 + 0.118 : h * 0.89) + p.lift + p.ride, seat.z)
      pitch += s.cam === 1 ? 0.087 : 0.066
      target.set(
        a.x + Math.sin(yaw) * Math.cos(pitch),
        cam.position.y - Math.sin(pitch),
        a.z - Math.cos(yaw) * Math.cos(pitch)
      )
    }
    cam.lookAt(target)
    cam.rotateZ(p.roll * (s.cam === 2 ? 0.59 : 0.149) + Math.sin(53 * game.clock) * 0.011 * p.rattle)
    cam.fov =
      (s.cam === 2 ? 72 : s.cam === 1 ? 66 : 52) +
      (cam.aspect < 1 ? 14 : 0) +
      Math.abs(p.v) * 0.126 +
      (p.boost ? 6 : 0)
    if (!s.cam && game.drift) cam.fov += 10
    if (game.tour?.id === 1 && !s.cam) cam.fov += 8
    if (game.zoom) cam.fov = clamp(cam.fov / game.zoom, 24, 106)
    cam.updateProjectionMatrix()
    inside.root.visible = s.cam === 2
    if (inside.root.visible) inside.update(p, cam.aspect, game.carId)
  }
  function render(dt) {
    if (level !== s.quality) quality()
    const opts = game.current(),
      sig = [game.carId, opts.color, opts.rim, opts.wing].join('-')
    if (version !== sig) {
      if (car) dispose(car.root)
      car = vehicle(scene, game.carId, opts, true)
      version = sig
    }
    car.update(p, dt, game.clock)
    car.damage(opts.damage, opts.impactEnd ?? -1, opts.impactSide ?? 0)
    car.root.visible = s.cam !== 2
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
      poseTraffic(slot.obj, bot, dt, game.clock, p.lights)
      count++
    }
    for (let n = count; n < pool.length; n++) pool[n].obj.visible = false
    const now = performance.now()
    for (const [id, peer] of game.onlinePeers || []) {
      if (now - peer.seen > 12000) continue
      if (dist(peer, p) > 240) {
        const far = onlineModels.get(id)
        if (far) far.car.root.visible = false
        continue
      }
      const sig = peer.style + ':' + peer.color + ':' + peer.wing
      let model = onlineModels.get(id)
      if (!model || model.sig !== sig) {
        if (model) dispose(model.car.root)
        model = { sig, car: vehicle(scene, peer.style, { color: peer.color, wing: peer.wing }) }
        onlineModels.set(id, model)
      }
      model.car.update(peer, dt, game.clock)
      model.car.root.visible = dist(peer, p) > 1.65
    }
    for (const [id, model] of onlineModels) {
      if (!game.onlinePeers?.has(id) || now - game.onlinePeers.get(id).seen > 12000) {
        dispose(model.car.root)
        onlineModels.delete(id)
      }
    }
    rival.root.visible = !!game.race?.rival
    if (rival.root.visible) rival.update(game.race.rival, dt, game.clock)
    checkpoint.visible = !!game.race
    pin.visible = !game.tour && !game.race && !!game.mark
    if (game.mark) {
      const o = game.race ? checkpoint : pin,
        q = game.mark
      o.position.set(q.x, q.h, q.z)
      o.rotation.y = -q.yaw
    }
    const [night, rain] = sky.update(game, cam, dt)
    const damp = Math.max(0, Math.min(1, (-p.x - 750) / 300)) * (game.zone === 2 ? 0.19 : 0)
    const wet = sheltered(game.road) ? 0.045 : Math.max(rain, damp, game.tour?.drift ? 0.28 : 0)
    area(p, s.quality, game.clock, night, wet)
    walk(game)
    updateFX(night, rain)
    updateReflections(game, car, wet, dt, ratio)
    updateCabin(game, dt, ratio)
    renderer.render(scene, cam)
    finish(game, night, rain, ratio)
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
