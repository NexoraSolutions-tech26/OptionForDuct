/* The galvanized duct in the hero: one ray-marched pipe with a mitred elbow, and the air leaving it. */
(() => {
  const hero = document.querySelector('.hero');
  const spot = document.querySelector('.hero-spot');
  const caption = document.querySelector('.engineer-mark');
  const canvas = document.querySelector('.hero-duct');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });

  const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
  const FRAG = `
precision highp float;
uniform vec2 uCenter; uniform float uScale; uniform float uT; uniform vec2 uRot; uniform float uPx;
uniform float uGust; uniform vec2 uVia; uniform vec2 uEnd; uniform float uWide;
const float R = 1.12, r0 = .62, LEN = 1.02, DOWN = 1.32;
const float IN = .565;
const float SEG = 1.5707963 / 5.;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return noise(p)*.55 + noise(p*2.1+7.)*.28 + noise(p*4.3+3.)*.17; }
mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); }
mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1,0,0, 0,c,s, 0,-s,c); }

float ring(float x, float w){ return smoothstep(w, w*.25, abs(x)); }

/* distance to the pipe; g returns (angle around the pipe, position along it) */
float pipe(vec3 p, out vec2 g){
  float d, along, rad = r0; vec2 c;
  if (p.x > R) {
    along = p.x - R; c = vec2(p.y - R, p.z);
    rad += .1*ring(along - LEN + .05, .055) + .03*smoothstep(.055, .02, along);
    g = vec2(atan(c.y, c.x), 3. + along);
    d = max(length(c) - rad, IN - length(c));
    d = min(max(d, along - LEN), along + .12);
  } else if (p.y < 0.) {
    along = -p.y; c = vec2(p.x, p.z);
    rad += .1*ring(along - DOWN + .05, .055) + .03*smoothstep(.055, .02, along);
    g = vec2(atan(c.y, -c.x), -along);
    d = max(length(c) - rad, IN - length(c));
    d = min(max(d, along - DOWN), along + .12);
  } else {
    vec2 q = p.xy - vec2(R, 0.);
    float a = atan(q.y, -q.x), rho = length(q);
    float f = mod(a, SEG) - SEG*.5;
    float joint = rho * sin(SEG*.5 - abs(f));
    rad += .03*smoothstep(.055, .02, joint);
    c = vec2(rho*cos(f) - R*cos(SEG*.5), p.z);
    g = vec2(atan(c.y, c.x), a*R + floor(a/SEG)*7.);
    d = max(length(c) - rad, IN - length(c));
  }
  return d;
}
float map(vec3 p){ vec2 g; return pipe(p, g); }

/* a bright workshop: sky above, two long windows, a dark floor */
vec3 room(vec3 d){
  vec3 c = mix(vec3(.34,.42,.49), vec3(.62,.83,.88), smoothstep(-.6, .7, d.y));
  c += vec3(1.,.99,.96)*.7*smoothstep(.2,.03, abs(d.y - .52 + .12*d.x));
  c += vec3(.72,.86,.95)*.42*smoothstep(.2,.02, abs(d.x + .62));
  c *= mix(1., .62, smoothstep(.1, -.25, d.y)*smoothstep(-.8,-.3,d.y));
  return c;
}

vec4 shade(vec2 uv){
  mat3 M = rotX(uRot.y) * rotY(uRot.x);
  vec3 off = vec3(.86, .16, 0.);
  vec3 ro = vec3(0., 0., 9.) * M + off, rd = normalize(vec3(uv, -9.)) * M;
  float t = 5.5; bool hit = false;
  for (int i = 0; i < 96; i++) {
    float d = map(ro + rd*t);
    if (d < .0016) { hit = true; break; }
    t += d*.8;
    if (t > 13.) break;
  }
  if (!hit) return vec4(0.);
  vec3 p = ro + rd*t; vec2 g; pipe(p, g);
  vec2 e = vec2(.0025, 0.);
  vec3 n = normalize(vec3(map(p+e.xyy)-map(p-e.xyy), map(p+e.yxy)-map(p-e.yxy), map(p+e.yyx)-map(p-e.yyx)));
  float rr;
  if (p.x > R) rr = length(vec2(p.y - R, p.z));
  else if (p.y < 0.) rr = length(p.xz);
  else { vec2 q = p.xy - vec2(R,0.); rr = length(vec2(length(q) - R*.988, p.z)); }
  bool inside = rr < IN + .012;

  /* galvanized steel: fine spangle and a slight brushed waviness */
  float sp = noise(vec2(g.x*7., g.y*9.)), fine = noise(vec2(g.x*22., g.y*24.));
  n = normalize(n + .035*vec3(sp-.5, fine-.5, noise(vec2(g.x*5., g.y*6.+9.))-.5));
  vec3 ref = reflect(rd, n);
  vec3 vN = M * n, vR = M * ref;
  /* zinc scatters light: half mirror, half matte */
  vec3 matte = vec3(.6,.68,.74)*(.62 + .36*vN.y + .28*max(dot(vN, normalize(vec3(-.5,.5,.7))), 0.));
  vec3 col = mix(matte, room(vR), .6) * mix(.86, 1.04, sp*.6 + fine*.4);
  float fr = pow(1. - max(dot(n, -rd), 0.), 4.);
  col = mix(col, vec3(.82,.92,.98), fr*.5);
  col *= .82 + .22*vN.y + .1*vN.z;
  float ao = clamp(map(p + n*.16)/.16, 0., 1.); col *= mix(.5, 1., ao);
  if (inside) {
    float depth = p.x > R ? (R + LEN - p.x) : (p.y < 0. ? p.y + DOWN : 1.6);
    vec3 deep = mix(vec3(.2,.31,.4), vec3(.035,.085,.13), smoothstep(0., 1.1, depth));
    col = deep + room(vR)*.12*exp(-depth*1.6);
  }
  col = pow(clamp(col, 0., 1.), vec3(.94));
  return vec4(col, 1.);
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, gl_FragCoord.y);
  vec2 uv = (px - uCenter)/uScale;
  vec4 c = vec4(0.);
  if (uv.x > -2.1 && uv.x < 2.1 && uv.y > -2.1 && uv.y < 2.) {
    float h = .25*uPx/uScale;
    c = .5*(shade(uv + vec2(h, h*.5)) + shade(uv - vec2(h, h*.5)));
  }
  /* soft shadow under the pipe */
  vec2 s = (uv - vec2(-.62, -1.86))/vec2(1.15, .16);
  float sh = .2*exp(-dot(s, s)*1.6);
  c += vec4(vec3(.05,.15,.23)*sh, sh)*(1. - c.a);

  /* air leaving the mouth, drifting towards the words */
  mat3 M = rotX(uRot.y) * rotY(uRot.x);
  vec3 m = M * (vec3(R + LEN, R, 0.) - vec3(.86,.16,0.)); vec2 a = uv - m.xy;
  float k = max(a.x, 0.);
  float w = .34 + k*.26, y = (a.y - .1*sin(k*1.1 - uT*.5)*k*.5)/w;
  float env = smoothstep(-.1, .35, a.x)*exp(-k*.42)*exp(-y*y*1.7);
  float f = fbm(vec2(k*1.15 - uT*.75, y*2.1 + .3*sin(k - uT*.3)));
  float air = env*smoothstep(.34, .78, f)*.95;
  /* one gust: a cloud running along a curve from the mouth to the title */
  if (uGust > 0.) {
    float sum = 0.;
    for (int i = 0; i < 12; i++) {
      float s = uGust - float(i)*.045;
      if (s < 0.) break;
      float q = min(s, 1.);
      vec2 b = mix(mix(m.xy, uVia, q), mix(uVia, uEnd, q), q) + (s - q)*2.*(uEnd - uVia);
      vec2 d = (uv - b)/mix(.3, uWide, q);
      sum += exp(-dot(d, d)*1.5)*(1. - float(i)/12.)*(1. - smoothstep(.85, 1.35, s));
    }
    float puff = fbm(uv*1.7 - vec2(uT*1.3, uT*.35));
    air = 1. - (1. - air)*(1. - min(sum*.55, 1.)*smoothstep(.12, .62, puff)*.92);
  }
  c = vec4(1.)*air + c*(1. - air);
  gl_FragColor = c;
}`;

  const flat = () => { canvas.remove(); hero.classList.add('flat'); };
  if (!gl) { flat(); return; }
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); flat(); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uCenter', 'uScale', 'uT', 'uRot', 'uPx', 'uGust', 'uVia', 'uEnd', 'uWide'].map((n) => [n, gl.getUniformLocation(prog, n)]));

  let quality = Math.min(devicePixelRatio || 1, 1.6);
  const floor = 0.55;
  const target = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  let raf = 0; let visible = true; let last = 0; let clock = 2; let frozen = still;
  let n = 0; let sum = 0;

  /* the running gust: at = place on the curve (0 mouth, 1 title), meet = where it touches the words */
  let gust = null;
  const MOUTH = [1.04, 0.9];
  const land = () => { const g = gust; if (g && !g.done) { g.done = true; g.arrive(); } };

  const draw = () => {
    const w = hero.clientWidth; const h = hero.clientHeight;
    const cw = Math.round(w * quality); const ch = Math.round(h * quality);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const a = hero.getBoundingClientRect(); const b = spot.getBoundingClientRect();
    const scale = Math.min(b.width / 4.1, b.height / 4.15);
    /* the standing part of the pipe is 0.67 left of the model's centre: keep it over the middle of the caption */
    const m = caption.getBoundingClientRect();
    const x = m.left - a.left + m.width / 2 + scale * 0.67; const y = b.top - a.top + b.height * 0.5;
    gl.viewport(0, 0, cw, ch);
    gl.uniform2f(u.uCenter, x * quality, (h - y) * quality);
    gl.uniform1f(u.uScale, scale * quality);
    gl.uniform1f(u.uPx, 1);
    gl.uniform1f(u.uT, clock);
    gl.uniform2f(u.uRot, -0.62 + eased.x * 0.22 + 0.05 * Math.sin(clock * 0.4), 0.16 + eased.y * 0.12);
    gl.uniform1f(u.uGust, gust ? gust.at : 0);
    if (gust) {
      const t = gust.title.getBoundingClientRect();
      const at = (px, py) => [(px - a.left - x) / scale, (y - (py - a.top)) / scale];
      const under = t.bottom < b.top; /* phone: the words are above the pipe */
      const end = under ? at(t.left + t.width * 0.5, t.top) : at(t.right, t.top + t.height * 0.5);
      const via = under ? at(a.right, t.bottom + (b.top - t.bottom) * 0.7) : at((x + a.left + t.left) / 2 + scale * 0.6, t.top + t.height * 0.4);
      const edge = under ? at(0, t.bottom + 60)[1] : at(t.left, 0)[0];
      const k = under ? 1 : 0;
      gust.meet = 1;
      for (let s = 0; s < 1; s += 0.02) {
        const p = (1 - s) ** 2 * MOUTH[k] + 2 * s * (1 - s) * via[k] + s * s * end[k];
        if (p >= edge) { gust.meet = s; break; }
      }
      gl.uniform2f(u.uVia, via[0], via[1]);
      gl.uniform2f(u.uEnd, end[0], end[1]);
      gl.uniform1f(u.uWide, Math.max(0.6, t.height * 0.75 / scale));
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const frame = (now) => {
    raf = 0;
    const dt = last ? now - last : 16; last = now;
    if (dt < 300) {
      if (gust) {
        gust.at += dt / 2300;
        if (gust.at >= gust.meet) land();
        if (gust.at > 1.9) gust = null;
      }
      clock += dt / 1000; n += 1; sum += dt;
      if (n === 16) {
        const mean = sum / n; n = 0; sum = 0;
        if (mean > 24 && quality > floor) quality = Math.max(floor, quality * (mean > 45 ? 0.65 : 0.82));
        else if (mean > 70) { frozen = true; quality = 1; } /* too heavy here: keep one clean still frame */
      }
    }
    eased.x += (target.x - eased.x) * 0.06; eased.y += (target.y - eased.y) * 0.06;
    draw();
    if (frozen) { land(); gust = null; }
    if (visible && !frozen) raf = requestAnimationFrame(frame);
  };
  addEventListener('pointermove', (e) => {
    target.x = (e.clientX / innerWidth) * 2 - 1; target.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf && !frozen) { last = 0; n = 0; sum = 0; raf = requestAnimationFrame(frame); }
  }).observe(hero);
  new ResizeObserver(draw).observe(hero);
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); frozen = true; land(); gust = null; flat(); });

  /* blow at an element; arrive() runs when the air touches it. false = no moving air here */
  window.ductBlow = (title, arrive) => {
    if (frozen || !visible) return false;
    gust = { at: 0.001, meet: 1, title, arrive, done: false };
    return true;
  };
})();
