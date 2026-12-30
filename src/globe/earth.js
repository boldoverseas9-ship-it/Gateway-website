/** Paints the Earth: one sphere, lit by a sun, with air around it. Plain WebGL2, no library. */
const VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
const FRAG = `#version 300 es
precision highp float;
uniform vec2 mid;uniform float rad,far,time,cloud;uniform mat3 turn;uniform vec3 sun;uniform vec2 clear;
uniform sampler2D land,sea,coast,clouds;out vec4 o;
const float PI=3.14159265;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=(gl_FragCoord.xy-mid)/rad;float r=length(p),px=1./rad;
  float focal=sqrt(far*far-1.);vec3 dir=normalize(vec3(p,-focal)),eye=vec3(0,0,far);
  float b=dot(eye,dir),q=b*b-far*far+1.;
  vec3 n=normalize(eye+dir*(-b-sqrt(max(q,0.))));
  vec3 w=turn*n;
  vec2 uv=vec2(atan(w.x,w.z)/(2.*PI)+.5,acos(clamp(w.y,-1.,1.))/PI),dx=dFdx(uv),dy=dFdy(uv);
  dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  float day=dot(n,sun),lit=smoothstep(-.16,.5,day),view=max(dot(n,-dir),0.);
  float tex=max(length(dx)*4096.,length(dy)*2048.),shore=(textureGrad(coast,uv,dx,dy).r*255.-128.)/16.;
  float L=smoothstep(-.6,.6,shore/clamp(tex,.3,2.));
  vec3 g=textureGrad(land,uv,dx,dy).rgb;g*=g;g*=1.9;
  vec3 s=textureGrad(sea,uv,dx*12.,dy*12.).rgb;s*=s;s*=vec3(1.05,1.25,1.6);
  s+=vec3(.012,.07,.085)*smoothstep(-5.,0.,shore);
  vec2 wv=uv*vec2(2400.,1200.);float near=smoothstep(1.4,.35,tex);
  float rip=(n2(wv+time*.35)+n2(wv*2.1-time*.28)-1.);
  vec3 nn=normalize(n+vec3(rip,rip*.6,0.)*.045*near);
  s*=1.+rip*.13*near;
  vec3 hv=normalize(sun-dir);float glint=pow(max(dot(nn,hv),0.),220.)*.1+pow(max(dot(nn,hv),0.),40.)*.016;
  vec3 c=mix(s,g,L)*(lit*1.18+.035)+(1.-L)*glint*lit*vec3(.72,.9,1.);
  vec2 cu=uv+vec2(time*.00022,0.);
  float cut=1.-smoothstep(.2,.95,length((p-clear)*vec2(1.,1.15)));
  float cd=max(textureGrad(clouds,cu,dx,dy).r*cloud-cut,0.),cs=max(textureGrad(clouds,cu+vec2(.0016,-.0022),dx,dy).r*cloud-cut,0.);
  cd=smoothstep(.04,.8,cd);
  c*=1.-cs*.42*lit;c=mix(c,vec3(.93,.95,.98)*(lit*1.02+.03),cd*.85);
  c*=mix(vec3(1.13,.94,.78),vec3(1.),smoothstep(0.,.42,day));
  float rim=1.-view;vec3 air=vec3(.23,.48,.92);
  c=mix(c,air*(lit*1.05+.02),pow(rim,2.6)*.74);c+=air*lit*.012;
  c=c*(1.+c*.22)/(1.+c*.62);c=pow(c,vec3(1./2.12));
  float on=1.-smoothstep(1.-px*1.2,1.+px*.4,r);
  float side=smoothstep(-.55,.75,dot(normalize(vec3(p,.25)),sun)),e=max(r-1.,0.);
  float halo=(exp(-e*26.)*.62+exp(-e*7.)*.2)*side*(1.-smoothstep(.2,.42,e));
  vec3 hc=mix(vec3(.36,.62,.98),vec3(.62,.82,1.),exp(-e*40.));
  float a=mix(halo,1.,on);
  o=vec4(mix(hc*halo,c,on)+(h(gl_FragCoord.xy)-.5)*.008*a,a);
}`;

export async function createEarth(canvas, base, small) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('shader');
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = (name) => gl.getUniformLocation(prog, name), at = Object.fromEntries(['mid', 'rad', 'far', 'time', 'cloud', 'turn', 'sun', 'clear'].map((k) => [k, u(k)]));
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  const files = [['land', small ? 'land-s' : 'land'], ['sea', 'sea'], ['coast', 'coast'], ['clouds', 'clouds']];
  const maps = await Promise.all(files.map(async ([, f]) => { const r = await fetch(`${base}/${f}.webp`); if (!r.ok) throw new Error(f); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }));
  for (let i = 0; i < files.length; i++) {
    await new Promise((r) => setTimeout(r)); // one picture at a time, so the page never stalls
    const one = i > 1;
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, one ? gl.R8 : gl.RGBA8, one ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, maps[i]); maps[i].close();
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.uniform1i(u(files[i][0]), i);
  }
  return (v) => {
    const k = v.scale;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at.mid, v.cx * k, canvas.height - v.cy * k); gl.uniform1f(at.rad, v.R * k); gl.uniform1f(at.far, v.far);
    gl.uniform1f(at.time, v.time); gl.uniform1f(at.cloud, v.cloud); gl.uniformMatrix3fv(at.turn, false, v.turn); gl.uniform3fv(at.sun, v.sun);
    gl.uniform2f(at.clear, (v.fx - v.cx) / v.R, (v.cy - v.fy) / v.R);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
