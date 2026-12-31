import * as T from './three.js'
import { clamp } from './network.js'
import { sheltered } from './trips.js'

// Work on the resolved back buffer. UI and instrument overlays stay sharp.
const vertexShader = `varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const fragmentShader = `
varying vec2 v;
uniform sampler2D frame;
uniform float t, speed, wet, night, cabin, aspect, sweep, focus;
uniform vec2 pixel;
vec3 fetchColor(vec2 q){return texture2D(frame,clamp(q,pixel,1.-pixel)).rgb;}
vec3 hot(vec3 c){
  return c*smoothstep(.57,.99,max(c.r,max(c.g,c.b)));
}
float rand(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
// Each cell gets its own age and radius. The normal offsets the sampled scene.
vec4 bead(vec2 uv,float n,float tt){
  vec2 xy=uv*n;
  vec2 cell=floor(xy);
  float a=rand(cell),b=rand(cell+21.8);
  float age=fract(tt*(.2+.32*b)+a);
  vec2 q=fract(xy)-.5-vec2(b-.5,rand(cell+2.)-.5)*.56;
  q.y+=age*age*.19;
  q.x+=sin(43.*q.y)*age*.004;
  q.y*=.91-age*.14;
  float r=(.065+.14*rand(cell+7.2))*smoothstep(0.,.19,age);
  float m=1.-smoothstep(r*.68,r+.0001,length(q));
  float edge=smoothstep(.58,.97,age);
  vec2 normal=q/max(r,.01);
  float spec=pow(max(0.,1.-length(normal-vec2(-.29,-.394))),4.);
  return vec4(normal, spec*1.2-.15*normal.y,m*(1.-edge)*step(.17,b));
}
vec2 blade(vec2 pos,float cycle){
  float a=atan(pos.y,pos.x);
  float w=clamp((a-.12)/1.85,0.,1.);
  float angle=.12+1.85*(.5-.5*cos(cycle*6.283185));
  float d=length(pos);
  float rad=smoothstep(.04,.12,d)*(1.-smoothstep(.59,.61,d));
  float depth=abs(a-angle)*d;
  float rubber=(1.-smoothstep(.59,.61,d))*(1.-smoothstep(.0018,.005,depth));
  float f=acos(1.-2.*w)*.159155;
  float age=min(fract(cycle-f),fract(cycle+f));
  float clear=rad*step(.12,a)*step(a,1.97)*(1.-smoothstep(.03,.55,age));
  return vec2(clear,rubber);
}
void main(){
  vec2 p=v-.5;
  vec2 uv=v;
  float screen=smoothstep(.344,.393,v.y)*(1.-smoothstep(.5,.93,abs(p.x)*aspect));
  vec2 q=p*vec2(aspect,1.);
  float lens=wet*mix(.25,screen,cabin);
  vec2 wipe=vec2(0.);
  float glint=0.,shade=0.;
  if(lens>.01){
    if(cabin>.5){
      float cycle=fract(t*.766+.058);
      wipe=max(blade(q-vec2(-.43,-.18),cycle),blade(q-vec2(.16,-.18),cycle));
      wipe*=screen*sweep;
    }
    vec4 drop=bead(q,31.,t),small=bead(q+vec2(.37,.22),71.,t*1.23);
    float a=lens*(1.-wipe.x);
    vec2 normal=(drop.xy*drop.a+.52*small.xy*small.a)*a;
    uv-=normal*vec2(.034/aspect,.034);
    glint=(drop.z*drop.a+.73*small.z*small.a)*a;
    shade=a*(drop.a+.7*small.a)*.21;
  }
  vec3 c=fetchColor(uv);
  float outside=mix(smoothstep(.08,.34,length(q*vec2(.67,1.))),screen,cabin);
  float blur=speed*outside*smoothstep(.09,.48,length(p));
  if(blur>.013){
     vec2 d=(uv-vec2(.5,.55))*(.007*blur);
     c=(c+fetchColor(uv+d)+fetchColor(uv-d)+fetchColor(uv+2.*d)+fetchColor(uv-2.*d))*.2;
  }
  if(night>.01){
    vec2 off=vec2(.006/aspect,.006);
    vec3 field=hot(fetchColor(uv+off))+hot(fetchColor(uv-off))+hot(fetchColor(uv+vec2(off.x,-off.y)))+hot(fetchColor(uv+vec2(-off.x,off.y)));
    field+=hot(fetchColor(uv+vec2(.018/aspect,0.)))+hot(fetchColor(uv-vec2(.018/aspect,0.)));
    c+=field*(.032+.039*wet)*night;
  }
  c=c*(1.-shade)+glint*vec3(.77,.89,1.);
  c=mix(c,vec3(.019,.023,.029),wipe.y);
  c=mix(c,(c-.32)*1.053+.32,focus);
  c*=1.-.25*dot(p,p);
  gl_FragColor=vec4(c,1.);
}`
export function lens(renderer) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const copy = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const u = { frame: { value: copy.texture }, pixel: { value: new T.Vector2() } }
  for (const k of ['t', 'speed', 'wet', 'night', 'cabin', 'aspect', 'sweep', 'focus']) u[k] = { value: 0 }
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader,
      fragmentShader,
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
    }),
  )
  quad.frustumCulled = false
  scene.add(quad)
  return function finish(g, night, wet, ratio) {
    const inBore = sheltered(g.road)
    const cabin = g.s.cam === 2
    const speed = clamp((Math.abs(g.p.v) - 14) / 53 + (g.p.boost ? 0.25 : 0), 0, 1)
    const rain = inBore ? 0 : wet
    if (!g.s.quality && !(cabin && rain > 0.1)) return
    if (!g.tour && speed < 0.01 && night < 0.05 && rain < 0.01 && !inBore) return
    const { width: w, height: h } = renderer.domElement
    if (!w || !h) return
    if (copy.width !== w || copy.height !== h) {
      copy.setSize(w, h)
      renderer.initRenderTarget(copy)
    }
    renderer.copyFramebufferToTexture(copy.texture)
    u.t.value = g.clock
    u.speed.value = speed
    u.cabin.value = +cabin
    u.wet.value = rain
    u.night.value = ratio < 0.76 ? 0 : Math.max(night, inBore ? 0.72 : 0)
    u.aspect.value = w / h
    u.sweep.value = +(g.weather === 3 && !inBore)
    u.pixel.value.set(1 / w, 1 / h)
    u.focus.value = g.tour ? 1 : 0.36
    renderer.render(scene, camera)
  }
}
