import * as T from './three.js'
import { add } from './geo.js'
import { rng, dist, move, clamp } from './network.js'

// Integrate single scattering along the camera ray inside a bounded
// spotlight volume. The beam widens and attenuates from the light source.
const volumeVertex = `
varying vec3 surface,eye;
void main(){
  surface=position;
  eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const volumeFragment = `
varying vec3 surface,eye;
uniform vec3 tint;
uniform float intensity;
void main(){
  bool insideVolume=all(lessThan(abs(eye),vec3(.5)));
  if(gl_FrontFacing==insideVolume) discard;
  vec3 ray=normalize(surface-eye);
  vec3 t0=(-.5-eye)/ray, t1=(.5-eye)/ray;
  vec3 low=min(t0,t1), high=max(t0,t1);
  float start=max(0.,max(low.x,max(low.y,low.z)));
  float end=min(high.x,min(high.y,high.z));
  if(start>=end) discard;
  float stepSize=(end-start)*.08333333;
  float scattering=0.;
  vec3 p=eye+(start+.5*stepSize)*ray;
  for(int i=0;i<12;i++){
    float d=clamp(.5-p.z,0.,1.);
    float r=length(p.xy)/(.035+.45*d);
    float cone=1.-smoothstep(.26,1.,r);
    scattering+=cone*(1.-smoothstep(.49,1.,d))/(.105+2.1*d*d);
    p+=stepSize*ray;
  }
  float phase=.44+.56*pow(abs(ray.z),3.);
  gl_FragColor=vec4(tint,intensity*phase*scattering*stepSize);
}`
function beamMaterial(tint) {
  const mat = new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(tint) }, intensity: { value: 0 } },
    vertexShader: volumeVertex,
    fragmentShader: volumeFragment,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false,
  })
  mat.forceSinglePass = true
  return mat
}
const gpuVertex = `
uniform vec3 origin;
uniform float t,motion,slip,wet,scale;
varying float alpha;
void main(){
 vec3 seed=position;
 #ifdef RAIN
   float endpoint=mod(float(gl_VertexID),2.);
   vec3 span=vec3(39.,21.,39.);
   vec3 base=vec3(origin.x-19.5,origin.y,origin.z-19.5);
   float fall=16.+seed.x*5.;
   vec3 p=mod(seed*span+vec3(t*2.3,-t*fall,t*.63)-base,span)+base;
   p+=vec3(.044,-.39,.016)*endpoint;
   float range=distance(cameraPosition,p);
   alpha=.31*(1.-smoothstep(12.,24.,range))*(.58+.42*seed.z);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 #else
   float life=fract(seed.x+t*(1.32+seed.z*.82));
   float side=sign(seed.y-.5);
   float spread=life*(.22+seed.z*1.1);
   float plume=(1.-life)*life;
   vec3 p=vec3(side*(.925+spread*.46)+slip*life*1.5,.114+plume*(.52+seed.z*2.85),1.53+life*(.56+motion*3.2));
   vec4 mv=modelViewMatrix*vec4(p,1.);
   alpha=(.76-life*.72)*motion*(wet*.24+abs(slip)*.62);
   gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp(scale*(.034+spread*(.23+abs(slip)*.58))/max(.12,-mv.z),1.,90.);
 #endif
}`
const gpuFragment = `
varying float alpha;
void main(){
 float a=alpha;
 #ifndef RAIN
   vec2 d=gl_PointCoord-.5;
   a*=1.-smoothstep(.0,.25,dot(d,d));
 #endif
 gl_FragColor=vec4(.76,.846,.957,a);
}`
export function weatherFX(scene, posts) {
  const random = rng(678),
    uniforms = {
      origin: { value: new T.Vector3() },
      motion: { value: 0 },
      slip: { value: 0 },
      wet: { value: 0 },
      t: { value: 0 },
      scale: { value: 1 },
    }
  function particles(n, rain) {
    const data = [],
      geom = new T.BufferGeometry()
    for (let j = 0; j < n; j++) {
      const a = random(),
        b = random(),
        c = random()
      data.push(a, b, c)
      if (rain) data.push(a, b, c)
    }
    geom.setAttribute('position', new T.Float32BufferAttribute(data, 3))
    const m = new T.ShaderMaterial({
      defines: rain ? { RAIN: 1 } : {},
      uniforms,
      vertexShader: gpuVertex,
      fragmentShader: gpuFragment,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
    const obj = add(scene, rain ? new T.LineSegments(geom, m) : new T.Points(geom, m))
    obj.frustumCulled = false
    // Keep rain and spray out of probe and mirror passes.
    obj.layers.set(1)
    return obj
  }
  const drops = particles(2120, true),
    spray = particles(245, false)
  const bounds = new T.BoxGeometry(1, 1, 1)
  const headlights = beamMaterial(0xc8e2ff),
    sodium = beamMaterial(0xffd7a0)
  const beams = [-1, 1].map(() => add(scene, new T.Mesh(bounds, headlights)))
  const pools = Array.from({ length: 12 }, () => add(scene, new T.Mesh(bounds, sodium)))
  for (const obj of [...pools, ...beams]) obj.layers.set(1)
  return function update(g, night, wet) {
    const { p, s, clock, weather } = g
    const sheltered = g.road.edge.id === 'KA0' && g.road.s > 155 && g.road.s < 524
    uniforms.t.value = clock
    uniforms.origin.value.set(p.x, p.h, p.z)
    uniforms.wet.value = sheltered ? 0 : wet
    uniforms.motion.value = clamp((Math.abs(p.v) - 2) / 16, 0, 1)
    uniforms.slip.value = p.slip
    uniforms.scale.value = innerHeight * 0.84
    drops.visible = weather === 3 && !sheltered
    drops.geometry.setDrawRange(0, [1140, 2460, 4240][s.quality])
    spray.visible = uniforms.motion.value > 0 && (uniforms.wet.value > 0.1 || Math.abs(p.slip) > 0.105)
    spray.position.set(p.x, p.h, p.z)
    spray.rotation.set(p.tilt, -p.yaw, 0, 'YXZ')
    spray.geometry.setDrawRange(0, [58, 147, 245][s.quality])
    headlights.uniforms.intensity.value = 0.105 + 0.138 * wet + 0.042 * night
    for (let i = 0; i < beams.length; i++) {
      const obj = beams[i]
      obj.visible = p.lights && s.quality > 0
      if (!obj.visible) continue
      const q = move(p, (i * 2 - 1) * 0.82, 10.29)
      obj.position.set(q.x, p.h + 0.58 + p.tilt * 10.29, q.z)
      obj.rotation.set(p.tilt - 0.012, -p.yaw - 0.024 * (i * 2 - 1), 0, 'YXZ')
      obj.scale.set(5.38, 1.86, 16.04)
    }
    sodium.uniforms.intensity.value = night * (0.174 + 0.16 * wet)
    let i = 0
    if (night > 0.02 && s.quality > 0)
      for (const lamp of posts) {
        if (dist(lamp, p) > (s.quality === 2 ? 122 : 75)) continue
        const obj = pools[i++]
        obj.visible = true
        obj.scale.set(7.53, 7.53, 8.95)
        obj.position.set(lamp.x, lamp.h + 4.49, lamp.z)
        obj.rotation.x = -Math.PI / 2
        if (i === pools.length) break
      }
    while (i < pools.length) pools[i++].visible = false
  }
}
