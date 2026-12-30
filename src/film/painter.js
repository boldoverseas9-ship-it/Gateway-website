/**
 * Paints a place between two film pictures. Fading would show everything twice, so each part of the picture
 * is slid along the path it really takes (measured beforehand, scripts/film-flow.py). Needs WebGL 2; otherwise the nearest picture is shown.
 */
const VERT = `#version 300 es
in vec2 p; out vec2 uv; uniform vec4 crop; void main() { uv = crop.xy + (p * .5 + .5) * crop.zw; uv.y = 1. - uv.y; gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D a, b; uniform highp sampler2D flow; uniform float t, scale;
// A shifted picture goes slightly soft with plain sampling; this keeps its fine detail (Catmull-Rom, five reads).
vec3 fine(sampler2D s, vec2 u) {
  vec2 n = vec2(textureSize(s, 0)), p = u * n, c = floor(p - .5) + .5, f = p - c, a = f * (-.5 + f * (1. - .5 * f)), d = 1. + f * f * (-2.5 + 1.5 * f), e = f * (.5 + f * (2. - 1.5 * f)), g = f * f * (-.5 + .5 * f), m = d + e;
  vec2 q0 = (c - 1.) / n, q1 = (c + e / m) / n, q2 = (c + 2.) / n; float w0 = m.x * a.y, w1 = a.x * m.y, w2 = m.x * m.y, w3 = g.x * m.y, w4 = m.x * g.y;
  return clamp((texture(s, vec2(q1.x, q0.y)).rgb * w0 + texture(s, vec2(q0.x, q1.y)).rgb * w1 + texture(s, q1).rgb * w2 + texture(s, vec2(q2.x, q1.y)).rgb * w3 + texture(s, vec2(q1.x, q2.y)).rgb * w4) / (w0 + w1 + w2 + w3 + w4), 0., 1.);
}
void main() {
  vec2 f = texture(flow, uv).rg * scale; f = texture(flow, uv - f * (t - .5) * .5).rg * scale;
  vec3 x = READ(a, uv - f * t), y = READ(b, uv + f * (1. - t));
  float odd = smoothstep(ODD, distance(x, y)); // where the two disagree, lean on the nearer one instead of showing both
  o = vec4(mix(x, y, mix(t, smoothstep(TURN, t), odd)), 1.);
}`;

export function createPainter(canvas, flow) {
  // crisp: switch from one picture to the next almost at once, because mixing two looks blurred. Water needs the softer turn.
  const frag = FRAG.replace('ODD', flow.crisp ? '.03, .14' : '.08, .3').replace('TURN', flow.crisp ? '.44, .56' : '.25, .75').replace(/READ\((\w), (.*?)\)(?=[,;])/g, flow.crisp ? 'fine($1, $2)' : 'texture($1, $2).rgb');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) {
    const c = canvas.getContext('2d', { alpha: false }); let last = -1;
    return { kind: '2d', paint(get, i, t, crop, force) { const k = t > 0.5 && get(i + 1) ? i + 1 : i, b = get(k); if (!b || (k === last && !force)) return; last = k; c.drawImage(b, crop[0] * b.width, (1 - crop[1] - crop[3]) * b.height, crop[2] * b.width, crop[3] * b.height, 0, 0, canvas.width, canvas.height); }, warm() {}, destroy() {} };
  }
  let u, pics, paths, clock = 0, lost = false, motion = null;
  function setup() {
    const prog = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(prog, x); }
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'shader'); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    u = Object.fromEntries(['a', 'b', 'flow', 't', 'scale', 'crop'].map((n) => [n, gl.getUniformLocation(prog, n)])); gl.uniform1i(u.a, 0); gl.uniform1i(u.b, 1); gl.uniform1i(u.flow, 2);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    pics = Array.from({ length: 6 }, () => ({ i: -1, used: 0, tex: null })); paths = Array.from({ length: 4 }, () => ({ i: -1, used: 0, tex: null }));
  }
  const texture = (fmt, w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  // a few textures are reused, the least recently shown first
  const slot = (list, i) => { let s = list.find((x) => x.i === i); const had = !!s; s ??= list.reduce((m, x) => (x.used < m.used ? x : m)); s.used = ++clock; s.i = i; return [s, had]; };
  function pic(i, b, unit) {
    gl.activeTexture(gl.TEXTURE0 + unit); const [s, had] = slot(pics, i); if (!s.tex) s.tex = texture(gl.RGBA8, b.width, b.height); else gl.bindTexture(gl.TEXTURE_2D, s.tex);
    if (!had) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, b);
  }
  function path(i) {
    gl.activeTexture(gl.TEXTURE2); const [s, had] = slot(paths, i); if (!s.tex) s.tex = texture(gl.RG8_SNORM, flow.w, flow.h); else gl.bindTexture(gl.TEXTURE_2D, s.tex);
    if (had) return; const n = flow.w * flow.h, o = i * n * 2, out = new Int8Array(n * 2);
    for (let c = 0; c < 2; c++) for (let y = 0, k = 0; y < flow.h; y++) for (let x = 0, v = 0; x < flow.w; x++, k++) { v = ((v + motion[o + c * n + k]) << 24) >> 24; out[k * 2 + c] = v; }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, flow.w, flow.h, gl.RG, gl.BYTE, out);
  }
  setup(); const gone = (e) => { e.preventDefault(); lost = true; }, back = () => { setup(); lost = false; }; canvas.addEventListener('webglcontextlost', gone); canvas.addEventListener('webglcontextrestored', back);
  return {
    kind: 'motion', set motion(m) { motion = m; },
    paint(get, i, t, crop) {
      if (lost) return; const a = get(i), b = t > 0.004 && get(i + 1); if (!a) return;
      if (b && !motion) { t = t > 0.5 ? 1 : 0; } // the paths are still loading: whole pictures only
      pic(i, a, 0); if (b) pic(i + 1, b, 1); else { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pics.find((x) => x.i === i).tex); }
      if (b && motion) path(i); else { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); }
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(u.t, b ? t : 0); gl.uniform1f(u.scale, b && motion ? flow.scale[i] : 0); gl.uniform4fv(u.crop, crop); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    // send the next picture to the graphics chip before it is needed
    warm(i, b) { if (!lost && b && !pics.some((x) => x.i === i)) pic(i, b, 1); },
    destroy() { canvas.removeEventListener('webglcontextlost', gone); canvas.removeEventListener('webglcontextrestored', back); [...pics, ...paths].forEach((s) => s.tex && gl.deleteTexture(s.tex)); },
  };
}
