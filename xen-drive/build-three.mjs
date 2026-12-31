// Keep the web and offline renderers on exactly the same Three.js revision.
import { buildSync } from 'esbuild'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('.', import.meta.url))
const api =
  'ACESFilmicToneMapping AdditiveBlending BackSide BoxGeometry BufferAttribute BufferGeometry CanvasTexture CircleGeometry Color CylinderGeometry DirectionalLight DoubleSide EquirectangularReflectionMapping Euler Float32BufferAttribute FogExp2 FrontSide Group HemisphereLight InstancedMesh LineBasicMaterial LineSegments LinearFilter MathUtils Matrix3 Matrix4 Mesh MeshBasicMaterial MeshStandardMaterial NoToneMapping Object3D PCFSoftShadowMap PerspectiveCamera PlaneGeometry PointLight Points PointsMaterial Quaternion Raycaster RepeatWrapping RingGeometry SRGBColorSpace Scene ShaderMaterial SphereGeometry SpotLight Sprite SpriteMaterial Texture TorusGeometry Vector2 Vector3 WebGLRenderer MeshPhysicalMaterial WebGLRenderTarget Plane Vector4 WebGLCubeRenderTarget CubeCamera HalfFloatType UnsignedByteType'
buildSync({
  absWorkingDir: root,
  stdin: { contents: 'export { ' + api.split(' ').join(',') + ' } from "three"', resolveDir: root },
  bundle: true,
  format: 'esm',
  minify: true,
  outfile: 'src/three.js',
  legalComments: 'inline',
})
