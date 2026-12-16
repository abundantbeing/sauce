import { loop, reduced } from './sauce-motion.js';

export const START = 0.62;

export function developed(lum, t) {
  const r = Math.min(1, Math.max(0, (t - lum * START) / (1 - START)));
  return r * r * (3 - 2 * r);
}

export function tone(lum, t) {
  return 1 - (1 - lum) * developed(lum, t);
}

const VERT = `attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;uv.y=1.-uv.y;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision mediump float;varying vec2 uv;uniform sampler2D img;uniform float t,time,agitate,safe,start;uniform vec2 hand,cover;uniform vec3 paper;
float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 d=uv-hand;float k=length(d*vec2(cover.x/cover.y,1.));
  vec2 w=uv+normalize(d+1e-5)*sin(k*90.-time*7.)*.0022*agitate*exp(-k*5.);
  vec2 c=(w-.5)/cover+.5;
  vec3 col=texture2D(img,c).rgb;float l=dot(col,vec3(.299,.587,.114));
  float r=clamp((t-l*start)/(1.-start),0.,1.);r=r*r*(3.-2.*r);
  float g=(h(gl_FragCoord.xy+time)-.5)*.05*(1.-r)*step(.001,t);
  vec3 out1=mix(paper,col*paper,r)+g;
  vec3 lamp=mix(vec3(1.),vec3(1.,.42,.36),safe);
  gl_FragColor=vec4(out1*lamp,1.);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

function rgb(color) {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = color;
  const hex = c.fillStyle.replace('#', '');
  return hex.length === 6 ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) : [1, 1, 1];
}

export function develop(box, o = {}) {
  const img = o.image || box.querySelector('img');
  const duration = o.duration ?? 5200;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, preserveDrawingBuffer: true });
  const state = { t: reduced() ? 1 : o.from ?? 0, time: 0, agitate: 0, safe: o.safelight ?? 0.85, hand: [0.5, 0.5], playing: false, done: false };
  if (!gl || !img) return { play() {}, set() {}, agitate() {}, lights() {}, destroy() {}, state };
  const vs = compile(gl, gl.VERTEX_SHADER, VERT), fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return { play() {}, set() {}, agitate() {}, lights() {}, destroy() {}, state };
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['img', 't', 'time', 'agitate', 'safe', 'start', 'hand', 'cover', 'paper'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.uniform1f(u.start, START);
  gl.uniform3fv(u.paper, rgb(o.paper || getComputedStyle(box).getPropertyValue('--paper').trim() || '#f4f1ea'));
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  let ready = false;

  function size() {
    const r = box.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const s = Math.max(r.width / iw, r.height / ih);
    gl.uniform2f(u.cover, (iw * s) / r.width, (ih * s) / r.height);
    draw();
  }

  function draw() {
    if (!ready) return;
    gl.uniform1f(u.t, state.t);
    gl.uniform1f(u.time, state.time);
    gl.uniform1f(u.agitate, state.agitate);
    gl.uniform1f(u.safe, state.safe * (1 - Math.max(0, state.t - 0.92) / 0.08 * (o.lightsOn ? 1 : 0)));
    gl.uniform2f(u.hand, state.hand[0], state.hand[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  const run = loop((dt) => {
    state.time += dt;
    if (state.playing) state.t = Math.min(1, state.t + (dt * 1000) / duration);
    state.agitate *= Math.pow(0.08, dt);
    draw();
    if (state.playing && state.t >= 1 && !state.done) { state.done = true; state.playing = false; o.onDone && o.onDone(); }
    return state.playing || state.agitate > 0.01;
  }, { el: box });

  function load() {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    ready = true;
    if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
    box.appendChild(canvas);
    img.style.visibility = 'hidden';
    size();
    if (o.autoplay !== false) api.play();
  }

  function onDown(e) {
    const r = box.getBoundingClientRect();
    api.agitate((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }

  const ro = new ResizeObserver(size);
  ro.observe(box);
  box.addEventListener('pointerdown', onDown);

  const api = {
    state,
    play() { if (reduced()) { state.t = 1; draw(); return; } state.done = false; state.playing = true; run.wake(); },
    set(t) { state.t = Math.min(1, Math.max(0, t)); state.playing = false; draw(); },
    agitate(x = 0.5, y = 0.5, amount = 1) { if (reduced()) return; state.hand = [x, y]; state.agitate = Math.min(1.5, state.agitate + amount); run.wake(); },
    lights(on) { state.safe = on ? 0 : o.safelight ?? 0.85; draw(); },
    destroy() { run.stop(); ro.disconnect(); box.removeEventListener('pointerdown', onDown); canvas.remove(); img.style.visibility = ''; },
  };
  if (img.complete && img.naturalWidth) load(); else img.addEventListener('load', load, { once: true });
  return api;
}
