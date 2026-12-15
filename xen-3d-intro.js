(() => {
  const root=document.getElementById("xen3dIntro"),canvas=document.getElementById("xen3dCanvas"),skip=document.getElementById("xen3dSkip");
  if(!root||!canvas)return;
  let gl,raf=0,dead=false,started=performance.now(),last=0;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const close=()=>{if(dead)return;dead=true;root.classList.add("is-leaving");cancelAnimationFrame(raf);setTimeout(()=>root.remove(),900)};
  skip?.addEventListener("click",close);
  const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  const mul=(a,b)=>{let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
  const T=(x,y,z)=>{let m=I();m[12]=x;m[13]=y;m[14]=z;return m};
  const S=(x,y,z)=>{let m=I();m[0]=x;m[5]=y;m[10]=z;return m};
  const RX=a=>new Float32Array([1,0,0,0,0,Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1]);
  const RY=a=>new Float32Array([Math.cos(a),0,-Math.sin(a),0,0,1,0,0,Math.sin(a),0,Math.cos(a),0,0,0,0,1]);
  const RZ=a=>new Float32Array([Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1,0,0,0,0,1]);
  const P=(f,a,n,z)=>{let q=1/Math.tan(f/2),d=1/(n-z);return new Float32Array([q/a,0,0,0,0,q,0,0,0,0,(z+n)*d,-1,0,0,2*z*n*d,0])};
  function mesh(pos,norm,idx){return{p:new Float32Array(pos),n:new Float32Array(norm),i:new Uint16Array(idx)}}
  function cube(){let p=[],n=[],ix=[];const faces=[[[0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[0,0,-1],[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[1,0,0],[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,0,0],[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],[[0,1,0],[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[0,-1,0],[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]];faces.forEach(f=>{let b=p.length/3;for(let k=1;k<5;k++){p.push(...f[k]);n.push(...f[0])}ix.push(b,b+1,b+2,b,b+2,b+3)});return mesh(p,n,ix)}
  function torus(R,r){let p=[],n=[],ix=[],uN=36,vN=10;for(let y=0;y<=vN;y++)for(let x=0;x<=uN;x++){let a=x/uN*Math.PI*2,b=y/vN*Math.PI*2,c=Math.cos(b),s=Math.sin(b);p.push((R+r*c)*Math.cos(a),r*s,(R+r*c)*Math.sin(a));n.push(c*Math.cos(a),s,c*Math.sin(a))}for(let y=0;y<vN;y++)for(let x=0;x<uN;x++){let a=y*(uN+1)+x,b=a+uN+1;ix.push(a,b,a+1,b,b+1,a+1)}return mesh(p,n,ix)}
  function star(){let p=[],n=[],ix=[],N=10;for(let i=0;i<N;i++){let a=i*Math.PI*2/N,r=i%2?.34:.88;p.push(Math.cos(a)*r,Math.sin(a)*r,0);n.push(0,0,1)}p.push(0,0,.24);n.push(0,0,1);for(let i=0;i<N;i++)ix.push(N,i,(i+1)%N);return mesh(p,n,ix)}
  const vs='attribute vec3 position;attribute vec3 normal;uniform mat4 model;uniform mat4 mvp;varying vec3 N;varying vec3 W;varying vec3 V;void main(){vec4 w=model*vec4(position,1.);W=w.xyz;N=normalize(mat3(model)*normal);V=normalize(-w.xyz);gl_Position=mvp*vec4(position,1.);}';
  const fs='precision highp float;uniform vec3 tint;uniform float time;uniform float metal;varying vec3 N;varying vec3 W;varying vec3 V;void main(){vec3 n=normalize(N),v=normalize(V);vec3 l1=normalize(vec3(-.7,1.,2.)),l2=normalize(vec3(1.,-.35,-1.));float d1=max(dot(n,l1),0.),d2=max(dot(n,l2),0.);vec3 h=normalize(l1+v);float spec=pow(max(dot(n,h),0.),92.);float rim=pow(1.-max(dot(n,v),0.),3.);float stripe=pow(max(0.,sin(W.y*3.4+time*.65)),18.);vec3 chrome=mix(vec3(.025,.035,.05),vec3(.88,.93,1.),.18+.62*d1+.18*d2);chrome+=vec3(1.)*spec*1.7+vec3(.35,.62,.9)*stripe*.5;vec3 base=mix(tint,chrome,metal);vec3 col=base*(.18+d1*.82+d2*.22)+vec3(.9,.025,.065)*rim*.75+vec3(.08,.5,.9)*rim*.35;gl_FragColor=vec4(col,1.);}';
  function compile(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
  function makeProgram(){let p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,vs));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
  try{
    gl=canvas.getContext("webgl",{alpha:false,antialias:true,powerPreference:"high-performance"});if(!gl)throw Error("WebGL unavailable");
    const prog=makeProgram(),loc={p:gl.getAttribLocation(prog,"position"),n:gl.getAttribLocation(prog,"normal"),model:gl.getUniformLocation(prog,"model"),mvp:gl.getUniformLocation(prog,"mvp"),tint:gl.getUniformLocation(prog,"tint"),time:gl.getUniformLocation(prog,"time"),metal:gl.getUniformLocation(prog,"metal")};
    function upload(m){let p=gl.createBuffer(),n=gl.createBuffer(),i=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,p);gl.bufferData(gl.ARRAY_BUFFER,m.p,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,n);gl.bufferData(gl.ARRAY_BUFFER,m.n,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.i,gl.STATIC_DRAW);return{p,n,i,count:m.i.length}}
    const C=upload(cube()),ring=upload(torus(1,.035)),link=upload(torus(.23,.055)),st=upload(star());
    function bind(m){gl.bindBuffer(gl.ARRAY_BUFFER,m.p);gl.enableVertexAttribArray(loc.p);gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,m.n);gl.enableVertexAttribArray(loc.n);gl.vertexAttribPointer(loc.n,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.i)}
    function draw(m,model,vp,tint,metal){gl.uniformMatrix4fv(loc.model,false,model);gl.uniformMatrix4fv(loc.mvp,false,mul(vp,model));gl.uniform3f(loc.tint,tint[0],tint[1],tint[2]);gl.uniform1f(loc.metal,metal);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0)}
    function resize(){let d=Math.min(devicePixelRatio||1,1.65);canvas.width=Math.max(1,Math.floor(innerWidth*d));canvas.height=Math.max(1,Math.floor(innerHeight*d));gl.viewport(0,0,canvas.width,canvas.height)}
    addEventListener("resize",resize,{passive:true});resize();
    const tiles=[];for(let lat=-2;lat<=2;lat++)for(let lon=0;lon<10;lon++){let a=lon*Math.PI*2/10+(lat%2)*.16,b=lat*.48,x=1.12*Math.cos(b)*Math.cos(a),y=1.12*Math.sin(b),z=1.12*Math.cos(b)*Math.sin(a);tiles.push({x,y,z,a,b,k:(lon+lat+20)%4})}
    const stars=[];for(let i=0;i<150;i++){let a=Math.random()*6.28,z=Math.random()*2-1,r=3.6+Math.random()*5,q=Math.sqrt(1-z*z);stars.push([Math.cos(a)*q*r,z*r,Math.sin(a)*q*r])}
    function frame(now){if(dead)return;if(now-last>24||reduced){last=now;let t=(now-started)/1000,w=canvas.width,h=canvas.height,aspect=w/h;gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.clearColor(.006,.008,.014,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const vp=mul(P(Math.PI/4.2,aspect,.1,40),T(0,0,-5.15));gl.useProgram(prog);gl.uniform1f(loc.time,t);
      // distant chrome orbit and the main rotating mechanical core
      bind(ring);draw(ring,mul(RY(t*.19),mul(RX(.92),S(1.78,1.78,1.78))),vp,[.78,.82,.9],.96);draw(ring,mul(RY(-t*.24),mul(RZ(.65),S(1.98,1.98,1.98))),vp,[.92,.035,.09],.82);
      bind(C);let core=mul(RY(t*.28),RX(Math.sin(t*.35)*.12));tiles.forEach((q,i)=>{let face=mul(T(q.x,q.y,q.z),mul(RY(-q.a),mul(RX(q.b),S(.235,.235,.105))));let model=mul(core,face);draw(C,model,vp,q.k===0?[.7,.025,.06]:q.k===1?[.08,.1,.14]:[.68,.73,.8],q.k===1?.96:.78)});
      bind(link);for(let i=0;i<15;i++){let a=i*Math.PI*2/15-t*.42,rad=2.0+Math.sin(t*.8+i)*.1;let m=mul(T(Math.cos(a)*rad,Math.sin(a)*rad,Math.sin(a*2+t)*.35),mul(RZ(a),mul(RY(t*.5+i),S(1.05,1.05,1.05))));draw(link,m,vp,i%3===0?[.82,.025,.08]:[.7,.76,.83],.98)}
      bind(st);let starM=mul(T(.03,.04,1.65),mul(RY(-t*.65),mul(RX(.4),S(.8,.8,.55))));draw(st,starM,vp,[.92,.96,1],.99);
      // moving red and cold studio lights
      gl.disable(gl.CULL_FACE);
    }raf=requestAnimationFrame(frame)}
    if(reduced){frame(started);setTimeout(close,1800)}else raf=requestAnimationFrame(frame);
  }catch(err){console.warn("XEN intro renderer fallback",err);canvas.classList.add("xen3d-fallback")}
  setTimeout(close,reduced?1800:8200);addEventListener("pagehide",()=>cancelAnimationFrame(raf),{once:true});
})();