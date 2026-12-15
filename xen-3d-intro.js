(() => {
  const overlay = document.getElementById("xen3dIntro");
  const canvas = document.getElementById("xen3dCanvas");
  const skip = document.getElementById("xen3dSkip");
  if (!overlay || !canvas) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let gl = null, raf = 0, started = performance.now(), lastFrame = 0, closed = false;

  const closeIntro = () => {
    if (closed) return;
    closed = true;
    overlay.classList.add("is-leaving");
    if (raf) cancelAnimationFrame(raf);
    window.setTimeout(() => overlay.remove(), 950);
  };
  skip?.addEventListener("click", closeIntro);

  const vertex = `attribute vec2 position; void main(){ gl_Position=vec4(position,0.0,1.0); }`;
  const fragment = `precision mediump float;
    uniform vec2 resolution; uniform float time;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
    void main(){
      vec2 uv=(gl_FragCoord.xy-.5*resolution)/min(resolution.x,resolution.y);
      vec3 bg=vec3(.006,.018,.04);
      float stars=step(.997,hash(floor(uv*vec2(180.,110.))))*.7;
      vec3 col=bg+stars*vec3(.18,.7,1.);
      float r=length(uv);
      vec2 p=uv-vec2(0.,.015);
      float d=length(p);
      float halo=exp(-abs(d-.47)*18.)*.24+exp(-d*5.)*.09;
      col+=halo*vec3(.0,.45,.9);
      if(d<.405){
        float z=sqrt(max(0.,.405*.405-d*d));
        vec3 n=normalize(vec3(p,z));
        float a=atan(n.y,n.x)+time*.32;
        float lat=asin(clamp(n.z,-1.,1.));
        float grid=max(1.-smoothstep(.008,.025,abs(sin(a*13.))),1.-smoothstep(.008,.025,abs(sin(lat*13.))));
        float bands=.5+.5*sin(a*8.+lat*11.+time*1.7);
        vec3 light=normalize(vec3(-.45,.55,.8));
        float diffuse=max(dot(n,light),0.);
        float fresnel=pow(1.-max(n.z,0.),2.2);
        float cloud=noise(n.xy*12.+time*.08)*.16;
        vec3 sphere=mix(vec3(.005,.07,.17),vec3(.0,.42,.68),diffuse+cloud);
        sphere+=grid*vec3(.0,.38,.55)*(.35+.65*bands);
        sphere+=fresnel*vec3(.0,.55,1.)*.9;
        sphere+=pow(max(dot(reflect(-light,n),vec3(0.,0.,1.)),0.),24.)*vec3(.55,.9,1.);
        col=mix(col,sphere,1.);
      }
      float ring=abs(length(uv*vec2(1.,1.9))-.77);
      col+=exp(-ring*95.)*vec3(.0,.38,.75)*.45;
      float vignette=smoothstep(1.25,.2,r);
      col*=vignette;
      gl_FragColor=vec4(col,1.);
    }`;
  try {
    gl = canvas.getContext("webgl", { alpha:false, antialias:false, powerPreference:"low-power" });
    if (gl) {
      const shader = (type, source) => { const s=gl.createShader(type); gl.shaderSource(s,source); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const program=gl.createProgram();
      gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
      gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error("WebGL link failed");
      gl.useProgram(program);
      const buffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
      const position=gl.getAttribLocation(program,"position"); gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
      const resolution=gl.getUniformLocation(program,"resolution"), time=gl.getUniformLocation(program,"time");
      const resize=()=>{const dpr=Math.min(window.devicePixelRatio||1,1.35);canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(resolution,canvas.width,canvas.height);};
      resize(); window.addEventListener("resize",resize,{passive:true});
      const draw=now=>{if(closed)return;if(now-lastFrame>32){lastFrame=now;gl.uniform1f(time,(now-started)/1000);gl.drawArrays(gl.TRIANGLES,0,6);}raf=requestAnimationFrame(draw);};
      if(!reducedMotion) raf=requestAnimationFrame(draw); else gl.drawArrays(gl.TRIANGLES,0,6);
    }
  } catch (error) { console.warn("XEN 3D intro fallback:",error); gl=null; }

  if (!gl) canvas.classList.add("xen3d-fallback");
  if (reducedMotion) window.setTimeout(closeIntro,1200);
  else window.setTimeout(closeIntro,4300);
  window.addEventListener("pagehide",()=>{if(raf)cancelAnimationFrame(raf);},{once:true});
})();