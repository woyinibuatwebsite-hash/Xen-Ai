import * as T from './three.js'
import { move, edges, dist, zones } from './network.js'
import { nextTurn } from './map.js'
import { add, texture, Geo, plain, chrome } from './geo.js'

// Right-hand drive. The centre stack and the mirror are on the driver's left.
function navigation(root) {
  const map = texture(512, 252, () => {}),
    c = map.image.getContext('2d')
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const frame = new Geo()
  frame.box(0, -0.015, -0.011, 0.342, 0.209, 0.014, 0x111219)
  frame.box(0, -0.026, -0.064, 0.328, 0.197, 0.089, 0x14161b)
  frame.box(0, -0.103, 0.002, 0.14, 0.004, 0.004, 0x696f75, chrome)
  frame.box(0, 0, -0.017, 0.347, 0.184, 0.012, 0x8f9194, chrome)
  for (let s of [-1, 1]) {
    frame.pipe([0.145 * s, -0.105, -0.014], [0.145 * s, -0.105, 0.009], 0.015, 0.015, 0x34343a, chrome, 14)
    frame.pipe([0.145 * s, -0.105, 0.009], [0.145 * s, -0.105, 0.011], 0.012, 0.012, 0x15151a, plain, 14)
  }
  const display = frame.build(root, false)
  add(
    display,
    new T.Mesh(new T.PlaneGeometry(0.324, 0.16), new T.MeshBasicMaterial({ map, toneMapped: false }))
  )
  display.position.set(-0.439, -0.232, -0.583)
  display.rotation.set(-0.18, 0.203, 0, 'YXZ')
  let last = -1
  return (g, force) => {
    const { p, clock } = g
    if (!force && clock >= last && clock - last < 0.18) return
    last = clock
    c.fillStyle = '#0e1722'
    c.fillRect(0, 0, 512, 252)
    c.save()
    c.translate(166, 145)
    c.rotate(-p.yaw)
    c.translate(-p.x, -p.z)
    c.lineCap = c.lineJoin = 'round'
    function line(road, width, tone) {
      if (!road.length) return
      c.beginPath()
      for (const q of road) c.lineTo(q.x, q.z)
      c.strokeStyle = tone
      c.lineWidth = width
      c.stroke()
    }
    for (const e of edges) {
      if (!e.samples.some((t) => dist(t, p) < 213)) continue
      line(e.samples, 16, '#344356')
      line(e.samples, 1.9, '#658296')
    }
    line(g.gps, 8, '#42eafc')
    for (const peer of g.onlinePeers?.values() || []) {
      c.fillStyle = '#59ffac'
      c.beginPath()
      c.arc(peer.x, peer.z, 5, 0, 6.283)
      c.fill()
    }
    c.restore()
    c.fillStyle = '#efffff'
    c.beginPath()
    for (const [x, y] of [
      [166, 123],
      [182, 155],
      [166, 149],
      [150, 155],
    ])
      c.lineTo(x, y)
    c.fill()
    c.fillStyle = '#010b16'
    c.fillRect(325, 0, 187, 252)
    c.fillStyle = '#9fe2fd'
    c.font = '700 20px sans-serif'
    c.fillText('XEN    /    NAV', 341, 34)
    c.fillStyle = '#fff'
    c.font = 'bold 44px sans-serif'
    const hour = Math.floor(g.s.hour),
      minute = Math.floor(g.s.hour * 60) % 60
    c.fillText([hour, minute].map((x) => String(x).padStart(2, '0')).join(':'), 340, 87)
    c.font = 'bold 20px sans-serif'
    c.fillText(zones[g.zone], 341, 125, 151)
    c.fillStyle = '#1a384c'
    c.fillRect(341, 143, 150, 2)
    c.fillStyle = '#82e6fc'
    c.fillText(g.mark ? nextTurn(g).text : 'Jelajah bebas', 341, 182, 151)
    c.fillStyle = '#b6c6d6'
    c.font = 'bold 17px sans-serif'
    c.fillText(Math.round(Math.abs(p.v) * 3.6) + ' km/j', 341, 218)
    map.needsUpdate = true
  }
}

// A separate camera renders the world behind the car. No cockpit surfaces,
// windshield particles or mirror screens enter its layer.
export function cabinHardware(renderer, scene, cam, inside) {
  const updateMap = navigation(inside.root)
  const back = new T.PerspectiveCamera(22.5, 3.72, 0.28, 405)
  const target = new T.WebGLRenderTarget(384, 104)
  const pane = new T.PlaneGeometry(1, 1)
  const mat = new T.ShaderMaterial({
    uniforms: { rear: { value: target.texture } },
    toneMapped: true,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform sampler2D rear;
    void main(){
      vec2 axis=(v-.5)*vec2(3.72,1.);
      axis.x*=1.+.044*axis.y;
      vec2 q=abs(axis)-vec2(1.677,.335);
      float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.138;
      if(d>.0) discard;
      vec2 uv=(v-.5)*1.04;
      uv.x*=-1.;
      vec3 reflected=texture2D(rear,.5+uv*(.957+.084*dot(uv,uv))).rgb;
      vec3 tint=vec3(.81,.914,.98);
      vec3 bezel=vec3(.017,.019,.026)*(.85+axis.y)+vec3(.08)*(1.-smoothstep(.0,.011,abs(d+.021)));
      vec3 image=reflected*tint+vec3(.019,.027,.034)*(.7+axis.y);
      gl_FragColor=vec4(mix(image,bezel,smoothstep(-.074,-.06,d)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const mirror = add(cam, new T.Mesh(pane, mat))
  mirror.layers.set(1)
  const joint = add(
    cam,
    new T.Mesh(new T.BoxGeometry(0.031, 0.235, 0.022), new T.MeshStandardMaterial({ color: 0x16171b }))
  )
  joint.layers.set(1)
  let frame = 0,
    wasVisible = false
  return (g, dt, ratio) => {
    const { s, p } = g
    const visible = inside.root.visible && !!s.quality
    mirror.visible = joint.visible = visible
    if (inside.root.visible) updateMap(g, !dt || !wasVisible)
    if (!visible) {
      wasVisible = false
      return
    }
    const h = 1.22 * Math.tan((cam.fov * Math.PI) / 360)
    const width = h * Math.min(0.47, cam.aspect * 0.415)
    const y = h * 0.5 - width * 0.147 - 0.025 - (g.mark && !g.tour && cam.aspect < 1 ? 0.096 : 0)
    const offset = cam.aspect > 1.2 && (!g.mark || g.tour) ? -0.211 * h : 0
    mirror.position.set(offset, y, -0.61)
    mirror.scale.set(width, width / 3.72, 1)
    joint.position.set(offset, y + 0.113, -0.629)
    const time = performance.now()
    if (dt && wasVisible && time - frame < (s.quality === 2 && ratio > 0.8 ? 55 : 105)) return
    wasVisible = true
    frame = time
    const origin = move(p, 0, -1.55),
      rear = move(p, 0, -29)
    back.position.set(origin.x, p.h + 1.31 + p.lift, origin.z)
    back.lookAt(rear.x, p.h + 0.13 - (p.grade || 0) * 27.45, rear.z)
    const auto = renderer.shadowMap.autoUpdate,
      prev = renderer.getRenderTarget()
    try {
      renderer.shadowMap.autoUpdate = false
      renderer.setRenderTarget(target)
      renderer.render(scene, back)
    } finally {
      renderer.setRenderTarget(prev)
      renderer.shadowMap.autoUpdate = auto
    }
  }
}
