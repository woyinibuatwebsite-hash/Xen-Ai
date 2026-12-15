(() => {
  const overlay=document.getElementById("xen3dIntro"), canvas=document.getElementById("xen3dCanvas"), skip=document.getElementById("xen3dSkip");
  if(!overlay||!canvas)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let gl,raf=0,closed=false,last=0,start=performance.now();
  const close=()=>{if(closed)return;closed=true;overlay.classList.add("is-leaving");if(raf)cancelAnimationFrame(raf);setTimeout(()=>overlay.remove(),950);};
  skip?.addEventListener("click",close);
  const mat=(a)=>new Float32Array(a);
  const identity=()=>mat([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  const multiply=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;};
  const translate=(x,y,z)=>{const m=identity();m[12]=x;m[13]=y;m[14]=z;return m;};
  const scale=(x,y,z)=>{const m=identity();m[0]=x;m[5]=y;m[10]=z;return m;};
  const rx=a=>mat([1,0,0,0,0,Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1]);
  const ry=a=>mat([Math.cos(a),0,-Math.sin(a),0,0,1,0,0,Math.sin(a),0,Math.cos(a),0,0,0,0,1]);
  const rz=a=>mat([Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1,0,0,0,0,1]);
  const perspective=(fov,aspect,near,far)=>{const f=1/Math.tan(fov/2),nf=1/(near-far);return mat([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);};
  function mesh(rows,cols,point){const p=[],n=[],idx=[];for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){const v=point(x/cols,y/rows);p.push(...v.p);n.push(...v.n);}for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const a=y*(cols+1)+x,b=a+cols+1;idx.push(a,b,a+1,b,b+1,a+1);}return{p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(idx)};}
  const sphere=mesh(36,56,(u,v)=>{const th=v*Math.PI,ph=u*Math.PI*2,x=Math.sin(th)*Math.cos(ph),y=Math.cos(th),z=Math.sin(th)*Math.sin(ph);return{p:[x,y,z],n:[x,y,z]};});
  const torus=mesh(12,100,(u,v)=>{const a=u*Math.PI*2,b=v*Math.PI*2,R=1.48,r=.018+0.012*Math.sin(a*4);const x=(R+r*Math.cos(b))*Math.cos(a),y=r*Math.sin(b),z=(R+r*Math.cos(b))*Math.sin(a);return{p:[x,y,z],n:[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)]};});
  const vs=`attribute vec3 position;attribute vec3 normal;uniform mat4 mvp;uniform mat4 model;varying vec3 vN;varying vec3 vP;void main(){vec4 w=model*vec4(position,1.);vP=w.xyz;vN=mat3(model)*normal;gl_Position=mvp*vec4(position,1.);}`;
  const fs=`precision mediump float;uniform vec3 tint;uniform float glow;varying vec3 vN;varying vec3 vP;void main(){vec3 n=normalize(vN);vec3 l=normalize(vec3(-.55,.8,1.));float diff=max(dot(n,l),0.);float rim=pow(1.-abs(dot(n,normalize(vec3(0.,0.,4.)-vP))),2.4);float bands=0.5+0.5*sin((vP.x+vP.y*0.7)*24.0);vec3 metal=mix(vec3(.035,.055,.085),vec3(.34,.42,.52),bands*.28);vec3 c=metal*(.28+.85*diff)+tint*rim*glow*1.7;gl_FragColor=vec4(c,1.);}`;
  const starVs=`attribute vec3 position;uniform mat4 vp;uniform float pulse;void main(){gl_Position=vp*vec4(position,1.);gl_PointSize=1.2+2.0*fract(position.x*91.7)*pulse;}`;
  const starFs=`precision mediump float;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float a=1.-smoothstep(.12,.5,d);gl_FragColor=vec4(.25,.78,1.,a);}`;
  function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  function program(v,f){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}
  function upload(m){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,m.p,gl.STATIC_DRAW);const nb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,m.n,gl.STATIC_DRAW);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.i,gl.STATIC_DRAW);return{b,nb,ib,count:m.i.length};}
  try{
    gl=canvas.getContext("webgl",{alpha:false,antialias:true,powerPreference:"low-power"});
    if(!gl)throw Error("WebGL unavailable");
    const solid=program(vs,fs),starsProgram=program(starVs,starFs),sp=upload(sphere),tp=upload(torus);
    const loc={pos:gl.getAttribLocation(solid,"position"),normal:gl.getAttribLocation(solid,"normal"),mvp:gl.getUniformLocation(solid,"mvp"),model:gl.getUniformLocation(solid,"model"),tint:gl.getUniformLocation(solid,"tint"),glow:gl.getUniformLocation(solid,"glow")};
    const starLoc={pos:gl.getAttribLocation(starsProgram,"position"),vp:gl.getUniformLocation(starsProgram,"vp"),pulse:gl.getUniformLocation(starsProgram,"pulse")};
    const starData=[];for(let i=0;i<420;i++){const a=Math.random()*Math.PI*2,z=Math.random()*2-1,r=4+Math.random()*9,q=Math.sqrt(1-z*z);starData.push(Math.cos(a)*q*r, z*r, Math.sin(a)*q*r);}
    const sb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(starData),gl.STATIC_DRAW);
    function resize(){const d=Math.min(devicePixelRatio||1,1.25);canvas.width=Math.max(1,Math.floor(innerWidth*d));canvas.height=Math.max(1,Math.floor(innerHeight*d));gl.viewport(0,0,canvas.width,canvas.height);}
    window.addEventListener("resize",resize,{passive:true});resize();
    function bind(part){gl.bindBuffer(gl.ARRAY_BUFFER,part.b);gl.enableVertexAttribArray(loc.pos);gl.vertexAttribPointer(loc.pos,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,part.nb);gl.enableVertexAttribArray(loc.normal);gl.vertexAttribPointer(loc.normal,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,part.ib);}
    function draw(now){if(closed)return;if(now-last>30||reduced){last=now;const t=(now-start)/1000,aspect=canvas.width/canvas.height;gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(.004,.012,.028,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const view=translate(0,0,-5.25),proj=perspective(Math.PI/3,aspect,.1,40),vp=multiply(proj,view);
      gl.useProgram(starsProgram);gl.uniformMatrix4fv(starLoc.vp,false,vp);gl.uniform1f(starLoc.pulse,.65+.35*Math.sin(t*2));gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.enableVertexAttribArray(starLoc.pos);gl.vertexAttribPointer(starLoc.pos,3,gl.FLOAT,false,0,0);gl.drawArrays(gl.POINTS,0,starData.length/3);
      gl.useProgram(solid);
      const core=multiply(translate(0,0,0),multiply(ry(t*.34),multiply(rx(Math.sin(t*.4)*.12),scale(1.02,1.02,1.02))));
      bind(sp);gl.uniformMatrix4fv(loc.model,false,core);gl.uniformMatrix4fv(loc.mvp,false,multiply(vp,core));gl.uniform3f(loc.tint,.95,.055,.22);gl.uniform1f(loc.glow,1.55);gl.drawElements(gl.TRIANGLES,sp.count,gl.UNSIGNED_SHORT,0);
      bind(tp);const rings=[multiply(ry(t*.52),multiply(rz(.72),rx(.22))),multiply(ry(-t*.38),multiply(rx(1.12),rz(-.45)))];
      rings.forEach((model,i)=>{gl.uniformMatrix4fv(loc.model,false,model);gl.uniformMatrix4fv(loc.mvp,false,multiply(vp,model));gl.uniform3f(loc.tint,i===0?.95:.42,i===0?.035:.62,i===0?.16:.82);gl.uniform1f(loc.glow,1.75);gl.drawElements(gl.TRIANGLES,tp.count,gl.UNSIGNED_SHORT,0);});
    }if(!reduced)raf=requestAnimationFrame(draw);}
    if(reduced)draw(start);else raf=requestAnimationFrame(draw);
  }catch(e){console.warn("XEN 3D scene fallback:",e);canvas.classList.add("xen3d-fallback");}
  setTimeout(close,reduced?1200:5200);
  window.addEventListener("pagehide",()=>{if(raf)cancelAnimationFrame(raf);},{once:true});
})();