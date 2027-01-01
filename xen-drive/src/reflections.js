// Local reflections for the body and a separate, depth-clipped view
// through the local road tangent plane. No screen-space history required.
import * as T from './three.js'
import { texture, std, shadow } from './geo.js'
import { rng, dist, onRoad } from './network.js'

function aggregate() {
  return texture(1024, 1024, (c, w, h) => {
    const rand = rng(831),
      pixels = c.createImageData(w, h),
      data = pixels.data
    // Periodic value noise at multiple scales keeps patch boundaries
    // continuous across adjacent road spline segments.
    const layers = [4, 11, 32, 91, 256].map((n) => {
      const v = Float32Array.from({ length: n * n }, () => rand() - 0.5)
      return (x, y) => {
        const a = (x * n) / w,
          b = (y * n) / h,
          i = Math.floor(a),
          j = Math.floor(b),
          u = a - i,
          t = b - j
        const m = (i + 1) % n,
          p = j * n,
          q = ((j + 1) % n) * n
        return (v[p + i] * (1 - u) + v[p + m] * u) * (1 - t) + (v[q + i] * (1 - u) + v[q + m] * u) * t
      }
    })
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4
        const grade =
          layers[0](x, y) * 16 +
          layers[1](x, y) * 12 +
          layers[2](x, y) * 8 +
          layers[3](x, y) * 10 +
          layers[4](x, y) * 17
        const lum = 76 + grade + (rand() - 0.5) * 58 + (rand() > 0.986 ? 46 : 0)
        data[i] = lum
        data[i + 1] = lum + 2
        data[i + 2] = lum + 3
        data[i + 3] = 255
      }
    c.putImageData(pixels, 0, 0)
    for (let i = 0; i < 31; i++) {
      let x = rand() * w,
        y = rand() * h
      c.strokeStyle = '#10121676'
      c.lineWidth = 0.4 + rand() * 1.75
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 14; j++) c.lineTo((x += rand() * 16 - 9), (y += rand() * 9 - 1))
      c.stroke()
    }
    for (let i = 0; i < 380; i++) {
      c.fillStyle = i % 2 ? '#fff3d40b' : '#07090712'
      c.fillRect(rand() * w, rand() * h, rand() * 6, rand() * 220)
    }
  })
}
const roadUniforms = {
  mirrorView: { value: null },
  mirrorMatrix: { value: new T.Matrix4() },
  rainfall: { value: 0 },
  roadTime: { value: 0 },
  mirrorAmount: { value: 0 },
  waterPlane: { value: new T.Vector4(0, 1, 0, 0) },
}
export const asphalt = std({ map: aggregate(), roughness: 0.65 })
asphalt.map.anisotropy = 8
asphalt.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, roadUniforms)
  shader.vertexShader =
    'varying vec3 roadWorld;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    roadWorld=(modelMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`
    )
  shader.fragmentShader =
    `
   varying vec3 roadWorld;
   uniform sampler2D mirrorView;
   uniform mat4 mirrorMatrix;
   uniform float rainfall,mirrorAmount,roadTime;
   uniform vec4 waterPlane;
   ` +
    shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
    vec2 localUV=roadWorld.xz*.144;
    float grit=texture2D(map,localUV).r;
    float patchTone=texture2D(map,roadWorld.zx*vec2(.041,.047)).r;
    float aggregateTone=texture2D(map,localUV*2.34).r;
    float wheelTracks=abs(abs(fract(vMapUv.x*4.)-.5)-.162);
    float wear=1.-smoothstep(.004,.132,wheelTracks);
    float verge=pow(abs(vMapUv.x-.5)*2.,10.);
    float seams=texture2D(map,roadWorld.xz*vec2(.058,.025)).b;
    float pattern=clamp((seams-.082)*12.+.47,.02,.97);
    float noisePatch=smoothstep(.042,.106,patchTone*.53+grit*.22+seams*.25);
    float damp=smoothstep(.08,.97,noisePatch-.18*wear+.24*verge);
    diffuseColor.rgb*=vec3(1.,.982,.953)*(.001+.41*grit+.29*aggregateTone+.19*patchTone);
    diffuseColor.rgb*=(.81+.28*pattern)*(1.-.223*wear-.37*verge-.21*rainfall);
   `
      )
      .replace(
        '#include <opaque_fragment>',
        `
    if(mirrorAmount>.001){
      vec4 coord=mirrorMatrix*vec4(roadWorld,1.);
      vec2 uv=coord.xy/max(.0001,coord.w)*.5+.5;
      float heightFade=1.-smoothstep(.08,.66,abs(dot(waterPlane,vec4(roadWorld,1.))));
      float fade=heightFade*(1.-smoothstep(50.,104.,length(vViewPosition)));
      float grazing=pow(1.-abs(normalize(roadWorld-cameraPosition).y),3.);
      float water=damp;
      if(rainfall>.42){
        // Ring wave normal at the impact point of a raindrop.
        vec2 st=roadWorld.xz*2.93,uv0=fract(st)-.5;
        float seed=fract(52.982*fract(dot(floor(st),vec2(.06711,.005839))));
        float age=fract(roadTime*2.47+seed),rr=length(uv0);
        float ring=sin((rr-.47*age)*91.)*exp(-42.*abs(rr-.44*age));
        uv+=ring*uv0*(1.-age)*.052*damp*rainfall*(1.-smoothstep(8.,21.,length(vViewPosition)));
      }
      vec2 ripple=vec2(grit-.069,aggregateTone-.067);
      uv+=ripple*vec2(.071,.219)*(1.21-.64*rainfall*water);
      uv.y+=.006*(pattern-.45);
      vec2 blur=vec2(.0012,.003+(.003+.009*(1.-water))*(1.-rainfall*.74));
      vec3 reflection=texture2D(mirrorView,uv).rgb*.4;
      reflection+=texture2D(mirrorView,uv+blur).rgb*.3;
      reflection+=texture2D(mirrorView,uv-blur).rgb*.3;
      float f=mix(.004+.021*water,.077+.528*water,rainfall)+(.034+.264*rainfall)*grazing;
      f*=.82+.18*pattern;
      float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
      outgoingLight=mix(outgoingLight,reflection,mirrorAmount*f*fade*smoothstep(.002,.06,edge));
    }
    #include <opaque_fragment>`
      )
}

const localMap = { value: null },
  strength = { value: 0 }
export function lacquer(material, glass = false) {
  material.customProgramCacheKey = () => (glass ? 'window-reflection' : 'body-reflection')
  material.onBeforeCompile = (shader) => {
    shader.uniforms.city = localMap
    shader.uniforms.cityWeight = strength
    shader.uniforms.wetBody = roadUniforms.rainfall
    shader.vertexShader =
      'varying vec3 sheet;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsheet=position;')

    shader.fragmentShader =
      'varying vec3 sheet;uniform samplerCube city; uniform float cityWeight,wetBody;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 incident=normalize(vViewPosition);
      vec3 refl=inverseTransformDirection(reflect(-incident,normal),viewMatrix);
      float rim=pow(1.-max(0.,dot(normal,incident)),3.);
      vec3 reflected=textureCube(city,refl).rgb;
      vec3 response=${glass ? 'vec3(.19,.235,.27)+rim*.45' : 'vec3(.063)+diffuseColor.rgb*.21+rim*.34'};
      // Dielectric clear layer, bright flakes in direct light, dark sill return.
      vec3 wp=inverseTransformDirection(normal,viewMatrix);
      vec2 metalUV=sheet.xz+sheet.y*vec2(.511,.838);
      vec3 seed=fract(floor(sheet*605.)*.1031);
      seed+=dot(seed,seed.yzx+33.33);
      float flake=fract((seed.x+seed.y)*seed.z);
      float micro=1.-smoothstep(.002,.015,length(fwidth(sheet)));
      float high=pow(max(0.,refl.y),4.);
      float visibility=.43+.57*smoothstep(.085,.8,sheet.y);
      vec3 sheen=reflected*response*(.70+.36*high);
      outgoingLight=outgoingLight*visibility+cityWeight*sheen;
      outgoingLight+=micro*max(0.,flake-.79)*(.036+high*.18)*smoothstep(vec3(.01),vec3(.51),outgoingLight);
      if(wetBody>.15) {
        vec2 cell=metalUV*vec2(63.,77.);
        float radius=fract(sin(dot(floor(cell),vec2(6.893,5.217)))*101.92);
        vec2 drop=fract(cell)-.5+.44*vec2(radius-.5,fract(radius*21.3)-.5);
        float edge=length(drop);
        float bead=(1.-smoothstep(.03,.19,edge))*step(.63,radius)*micro;
        outgoingLight+=bead*(.019-.54*drop.y)*wetBody;
      }
      outgoingLight+=vec3(.026,.039,.061)*rim*visibility*max(0.,wp.y);
      #include <opaque_fragment>`
      )
  }
  return material
}
export function reflections(renderer, scene, cam) {
  const target = new T.WebGLRenderTarget(1, 1)
  const mirror = new T.PerspectiveCamera(),
    normal = new T.Vector3(0, 1, 0),
    forward = new T.Vector3()
  const clip = new T.Plane(),
    v = new T.Vector4(),
    q = new T.Vector4()
  const cube = new T.WebGLCubeRenderTarget(192, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  })
  const probe = new T.CubeCamera(0.32, 265, cube)
  const anchor = { x: Infinity, z: Infinity }
  localMap.value = cube.texture
  let oldAspect = 0,
    level = -1,
    tick = 0,
    lastHour = -100,
    face = 6,
    lastWeather = 0,
    lastMirror = -1
  const tangent = new T.Vector3()
  function project(p, road) {
    const point = onRoad(road.edge, road.s + 3)
    const prev = onRoad(road.edge, road.s - 3)
    const elevation = (point.h - prev.h) / Math.max(0.01, dist(point, prev))
    normal.set(-Math.sin(road.yaw) * elevation, 1, Math.cos(road.yaw) * elevation).normalize()
    tangent.set(p.x, p.h + 0.055, p.z)
    const constant = -normal.dot(tangent)
    roadUniforms.waterPlane.value.set(normal.x, normal.y, normal.z, constant)
    cam.updateMatrixWorld()
    mirror.position.copy(cam.position)
    mirror.position.addScaledVector(normal, -2 * (cam.position.dot(normal) + constant))
    mirror.up.set(0, 1, 0).applyQuaternion(cam.quaternion).reflect(normal)
    cam.getWorldDirection(forward).reflect(normal)
    mirror.lookAt(forward.add(mirror.position))
    mirror.updateMatrixWorld()
    mirror.projectionMatrix.copy(cam.projectionMatrix)
    const e = mirror.projectionMatrix.elements
    roadUniforms.mirrorMatrix.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    // Oblique near plane rejects terrain beneath the road.
    clip.set(normal, constant).applyMatrix4(mirror.matrixWorldInverse)
    v.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant)
    q.set((Math.sign(v.x) + e[8]) / e[0], (Math.sign(v.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14])
    v.multiplyScalar(2 / v.dot(q))
    e[2] = v.x
    e[6] = v.y
    e[10] = v.z + 1
    e[14] = v.w
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    renderer.setRenderTarget(target)
    renderer.render(scene, mirror)
    roadUniforms.mirrorView.value = target.texture
  }
  return (game, car, wet, dt, ratio) => {
    const { s, p } = game
    const changed = level !== s.quality || Math.abs(cam.aspect - oldAspect) > 0.001
    if (changed) {
      level = s.quality
      oldAspect = cam.aspect
      const height = [1, 208, 352][level]
      target.setSize(Math.round(height * Math.min(2.25, cam.aspect)) || 1, height)
      lastMirror = -1
    }
    tick++
    roadUniforms.rainfall.value = wet
    roadUniforms.roadTime.value = game.clock
    const reflectable =
      (p.h < 0.24 || wet > 0.16 || (game.zone === 1 && level === 2)) && Math.abs(game.road.h - p.h) < 0.15
    roadUniforms.mirrorAmount.value = level && reflectable ? 1 : 0
    if (!reflectable) lastMirror = -1
    strength.value = level ? 1.04 : 0
    if (!level) return
    const prev = renderer.getRenderTarget(),
      auto = renderer.shadowMap.autoUpdate
    const driver = car.root.visible
    const invalid =
      changed || dist(p, anchor) > 52 || Math.abs(lastHour - s.hour) > 1.3 || lastWeather !== game.weather
    const cadence = (level === 2 ? 2 : 3) + (ratio < 0.8 ? 2 : 0) + (!wet && Math.abs(p.v) < 0.1 ? 2 : 0)
    const reflect =
      reflectable && ((driver && invalid) || !dt || lastMirror < 0 || tick - lastMirror >= cadence)
    const moving = dist(p, anchor) > (level === 2 ? 7.4 : 14) || Math.abs(lastHour - s.hour) > 0.23
    if (!reflect && (!driver || (!invalid && !moving && face === 6))) return
    try {
      renderer.shadowMap.autoUpdate = false
      asphalt.visible = false
      shadow.visible = false
      if (driver && (invalid || moving || face < 6)) {
        car.root.visible = false
        if (invalid || face === 6) {
          probe.position.set(p.x, p.h + 1.09, p.z)
          anchor.x = p.x
          anchor.z = p.z
          lastHour = s.hour
          lastWeather = game.weather
          face = 0
        }
        // Prime all sides once. Refresh one side per available frame in motion.
        if (invalid) {
          probe.update(renderer, scene)
          face = 6
        } else if (!reflect && face < 6) {
          probe.updateMatrixWorld()
          renderer.setRenderTarget(cube, face)
          renderer.render(scene, probe.children[face++])
        }
        car.root.visible = driver
      }
      if (reflect) {
        project(p, game.road)
        lastMirror = tick
      }
    } finally {
      car.root.visible = driver
      asphalt.visible = shadow.visible = true
      renderer.setRenderTarget(prev)
      renderer.shadowMap.autoUpdate = auto
    }
  }
}
