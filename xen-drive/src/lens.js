import * as T from './three.js'
import { clamp } from './network.js'
import { sheltered } from './trips.js'

// Work on the resolved back buffer. UI and instrument overlays stay sharp.
const vertexShader = `varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const fragmentShader = `
varying vec2 v;
uniform sampler2D frame,glare;
uniform float t, speed, wet, night, cabin, aspect, sweep, focus;
uniform vec2 pixel;
vec3 fetchColor(vec2 q){return texture2D(frame,clamp(q,pixel,1.-pixel)).rgb;}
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
  float screen=smoothstep(.372,.416,v.y)*(1.-smoothstep(.515,.74,abs(p.x)*aspect));
  float panel=1.-smoothstep(.815,.84,v.y);
  screen*=max(panel,smoothstep(.371,.436,abs(p.x)*aspect));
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
  float luminance=dot(c,vec3(.2126,.7152,.0722));
  float world=mix(1.,screen,cabin);
  vec3 graded=mix(vec3(luminance),c,.922);
  graded*=vec3(1.025,1.006,.973);
  graded+=vec3(.004,.014,.022)*pow(1.-luminance,3.);
  c=mix(c,graded,world);
  if(night>.01){
    vec2 h=vec2(.005/aspect,.005);
    vec3 glow=texture2D(glare,uv).rgb*.26;
    glow+=.155*(texture2D(glare,uv+h).rgb+texture2D(glare,uv-h).rgb);
    h.x=-h.x;
    glow+=.155*(texture2D(glare,uv+h).rgb+texture2D(glare,uv-h).rgb);
    glow+=.06*(texture2D(glare,uv+vec2(.027/aspect,0.)).rgb+texture2D(glare,uv-vec2(.027/aspect,0.)).rgb);
    c+=glow*(.56+.41*wet)*night*world*(1.-.51*luminance);
  }
  c=c*(1.-shade)+glint*vec3(.77,.89,1.);
  c=mix(c,vec3(.019,.023,.029),wipe.y);
  c=mix(c,(c-.32)*1.049+.32,focus*world);
  c+=world*(rand(gl_FragCoord.xy)-.5)*.009;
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
    })
  )
  quad.frustumCulled = false
  scene.add(quad)
  // Threshold the scene at quarter resolution then convolve horizontally.
  // The final composite samples the result vertically and across the lens.
  const bright = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const halo = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  u.glare = { value: halo.texture }
  const filter = (source, code) =>
    new T.ShaderMaterial({
      uniforms: { source: { value: source }, pixel: u.pixel },
      vertexShader,
      fragmentShader: 'varying vec2 v;uniform sampler2D source;uniform vec2 pixel;void main(){' + code + '}',
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })
  const extract = filter(
    copy.texture,
    'vec3 c=vec3(0.);for(int j=0;j<4;j++){vec2 t=vec2(float(j%2),float(j/2))*2.-1.;vec3 a=texture2D(source,v+t*pixel).rgb;c+=a*smoothstep(.58,1.,max(max(a.r,a.b),a.g))*.25;}gl_FragColor=vec4(c,1.);'
  )
  const blurH = filter(
    bright.texture,
    'vec3 c=vec3(0.);for(int j=-4;j<=4;j++){float x=float(j);c+=texture2D(source,v+vec2(x*pixel.x*5.,0.)).rgb*(5.-abs(x))*.04;}gl_FragColor=vec4(c,1.);'
  )
  return function finish(g, night, wet, ratio) {
    const inBore = sheltered(g.road)
    const cabin = g.s.cam === 2
    const speed = clamp((Math.abs(g.p.v) - 14) / 53 + (g.p.boost ? 0.25 : 0), 0, 1)
    const rain = inBore ? 0 : wet
    if (!g.s.quality && !(cabin && rain > 0.1)) return
    if (ratio < 0.76 && speed < 0.01 && rain < 0.01) return
    const { width: w, height: h } = renderer.domElement
    if (!w || !h) return
    if (copy.width !== w || copy.height !== h) {
      copy.setSize(w, h)
      renderer.initRenderTarget(copy)
      bright.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
      halo.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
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
    u.focus.value = g.tour ? 0.88 : 0.59
    if (u.night.value > 0.01) {
      const final = quad.material
      try {
        quad.material = extract
        renderer.setRenderTarget(bright)
        renderer.render(scene, camera)
        quad.material = blurH
        renderer.setRenderTarget(halo)
        renderer.render(scene, camera)
      } finally {
        renderer.setRenderTarget(null)
        quad.material = final
      }
    }
    renderer.render(scene, camera)
  }
}
