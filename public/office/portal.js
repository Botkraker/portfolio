/* A black hole that leads from one portfolio to the other. The same file runs on both sides:
   <script src="portal.js" data-to="address" data-label="words" data-side="office|classic" data-wait="words"></script>
   Phones start on the classic side; ?hole tells the office that they chose to come. */
(() => {
  const me = document.currentScript, { to, label, side, wait = '' } = me.dataset, hole = me.src && new URL('hole.webp', me.src).href, root = document.documentElement;
  const PHONE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 500;
  const box = { get: (s, k) => { try { return window[s].getItem(k); } catch { return null; } }, set: (s, k, v) => { try { window[s].setItem(k, v); return true; } catch { return false; } }, cut: (s, k) => { try { window[s].removeItem(k); } catch { /* storage is blocked */ } } };
  // the office's Motion switch counts on both sides
  const calm = () => box.get('localStorage', 'office-motion') === 'off', goal = to + (PHONE && side === 'classic' ? '?hole' : '');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), mix = (a, b, t) => a + (b - a) * t;

  /* ---- the hole itself: light is followed step by step as it bends around the mass ---- */
  const FRAG = `precision highp float;
uniform vec2 size, at; uniform float px, far, time, loop, clear, fade, tilt;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p, float wrap){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float y0 = mod(i.y, wrap), y1 = mod(i.y + 1., wrap);
  return mix(mix(hash(vec2(i.x, y0)), hash(vec2(i.x+1., y0)), f.x), mix(hash(vec2(i.x, y1)), hash(vec2(i.x+1., y1)), f.x), f.y); }
float gas(float r, float a){ a = a / 6.2831853 + .5; return .5 * noise(vec2(r * 5., a * 10.), 10.) + .32 * noise(vec2(r * 11., a * 22.), 22.) + .18 * noise(vec2(r * 24., a * 40.), 40.); }
vec3 stars(vec3 d){ vec3 c = vec3(0.); vec2 g = vec2(atan(d.z, d.x) * 38., asin(clamp(d.y, -1., 1.)) * 42.); vec2 i = floor(g), f = fract(g) - .5; float h = hash(i + 7.);
  if (h > .86) { vec2 o = vec2(hash(i + 1.3), hash(i + 9.1)) * .6 - .3; float s = smoothstep(.13, .0, length(f - o)); c += s * mix(vec3(1., .82, .6), vec3(1.), hash(i + 4.)) * (h - .86) * 7.; } return c; }
void main(){
  vec2 uv = (gl_FragCoord.xy - at) / px; float ct = cos(tilt), st = sin(tilt); uv = mat2(ct, -st, st, ct) * uv;
  float el = .19; vec3 cam = vec3(0., sin(el), -cos(el)) * far, fw = -normalize(cam), rt = normalize(cross(vec3(0.,1.,0.), fw)), up = cross(fw, rt);
  vec3 v = normalize(uv.x * rt + uv.y * up + fw), p = cam; vec3 L = cross(p, v); float h2 = dot(L, L), lit = 1., caught = 0.; vec3 col = vec3(0.);
  // empty space on the way in is skipped
  float skip = max(0., -dot(p, v) - 11.); p += v * skip;
  for (int i = 0; i < 100; i++) {
    float r = length(p); if (r < 1.02) { caught = 1.; break; } if (r > 12. && dot(p, v) > 0.) break;
    float dt = clamp(r * .11, .03, 1.1); vec3 q = p; v += -1.5 * h2 * p / pow(r, 5.) * dt; p += v * dt;
    if (q.y * p.y < 0.) { vec3 c = mix(q, p, q.y / (q.y - p.y)); float R = length(c.xz);
      if (R > 2.5 && R < 8.) { float a = atan(c.z, c.x), w = 2.6 * pow(R, -1.5) * 3., f1 = fract(time / loop), f2 = fract(f1 + .5), b = abs(2. * f1 - 1.);
        float g = mix(gas(R, mod(a + w * f1 * loop + 3.14159, 6.2831853) - 3.14159), gas(R + 3., mod(a + w * f2 * loop + 3.14159, 6.2831853) - 3.14159), b);
        float body = smoothstep(2.5, 3., R) * smoothstep(8., 4.2, R), d = clamp(body * (g * 2.3 - .38), 0., 1.);
        vec3 way = normalize(vec3(c.z, 0., -c.x)); float beam = pow(1. / (1. - .52 * pow(2.6 / R, .5) * dot(way, -normalize(v))), 3.), heat = pow(2.7 / R, 1.7);
        vec3 hue = mix(vec3(.75, .16, .03), vec3(1., .52, .14), clamp(heat * 1.7, 0., 1.)); hue = mix(hue, vec3(1., .9, .72), clamp(heat * beam * .75 - .25, 0., 1.));
        col += lit * d * hue * beam * (.35 + 1.5 * heat); lit *= 1. - d * .86; } }
  }
  if (caught < .5) col += lit * stars(normalize(v)) * (1. - clear);
  col = 1. - exp(-col * 1.35); float a = mix(1., clamp(max(caught, max(max(1. - lit, max(col.r, col.g) * 1.2), 1. - smoothstep(3.2, 3.7, sqrt(h2)))), 0., 1.), clear);
  gl_FragColor = vec4(col * fade, a);
}`;
  function engine(canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) return null;
    const make = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, prog = gl.createProgram();
    gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }')); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); let U = null;
    return { draw(o) {
      if (!U) { if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false; gl.useProgram(prog); const l = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); U = {}; for (const k of ['size', 'at', 'px', 'far', 'time', 'loop', 'clear', 'fade', 'tilt']) U[k] = gl.getUniformLocation(prog, k); }
      const w = canvas.width, h = canvas.height; gl.viewport(0, 0, w, h); gl.uniform2f(U.size, w, h); gl.uniform2f(U.at, o.x, h - o.y); for (const [k, d] of [['px', 100], ['far', 20], ['time', 0], ['loop', 3], ['clear', 0], ['fade', 1], ['tilt', .3]]) gl.uniform1f(U[k], o[k] ?? d); gl.drawArrays(gl.TRIANGLES, 0, 3); return true; } };
  }
  window.blackHole = { engine }; // also used by the script that saves the small picture for the button
  if (!to || location.protocol === 'file:' || /portfolio=no3d/.test(location.search)) return box.cut('sessionStorage', 'portal');

  const el = (t, c) => { const e = document.createElement(t); e.className = c; return e; };
  const css = document.createElement('style'); css.textContent = `
@property --hole { syntax: '<length>'; inherits: true; initial-value: 0px; }
.portal { position: fixed; z-index: 30; right: 18px; top: 58px; width: 116px; text-align: center; text-decoration: none; -webkit-tap-highlight-color: transparent; }
.portal i { display: block; width: 116px; height: 104px; background: url("${hole}") 0 0 / 2400% 100% no-repeat; animation: portal-turn 3s steps(24) infinite; transition: transform .5s cubic-bezier(.2,.8,.2,1); }
.portal:hover i, .portal:focus-visible i { transform: scale(1.16); }
.portal b { display: inline-block; transition: opacity .3s; }
.portal-classic { transform-origin: 100% 0; transition: transform .45s cubic-bezier(.2,.8,.2,1); } .portal-small { transform: translate(12px, 8px) scale(.55); } .portal-small b { opacity: 0; }
.portal-office { transform-origin: 100% 0; transition: transform .45s cubic-bezier(.2,.8,.2,1); } body:not([data-mode=desk]) .portal-office:not(:hover, :focus-visible) { transform: translate(8px, -8px) scale(.6); } body:not([data-mode=desk]) .portal-office:not(:hover, :focus-visible) b { opacity: 0; }
@keyframes portal-turn { to { background-position-x: ${(100 * 24 / 23).toFixed(4)}%; } }
.portal-calm .portal, .portal-calm .portal i, [data-motion=off] .portal i { animation: none; transition: none; }
.portal-classic b { font: 400 11px/1.3 "JetBrains Mono", ui-monospace, monospace; letter-spacing: .04em; color: #f5f1e8; }
.portal-classic:hover b { text-decoration: underline; text-underline-offset: 4px; }
.portal-office b { font: 700 14px/1.15 "Courier Prime", "Courier New", monospace; color: #221A15; background: #F3EAD6; padding: 6px 9px 4px; box-shadow: 0 3px 5px rgba(20,8,0,.45); }
.portal-office:hover b { background: #FBF9F3; text-decoration: underline; text-underline-offset: 3px; }
[data-mode=load] .portal { visibility: hidden; }
@media (max-width: 820px) { .portal { right: 8px; } .portal-office { top: 92px; } .portal-classic.portal-small { opacity: 0; visibility: hidden; } }
.portal-space { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 2147483000; background: #000; }
.portal-out { position: fixed; inset: 0; z-index: 2147483001; }
.portal-out canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.portal-out s { position: absolute; left: 50%; top: 50%; width: 56px; height: 56px; margin: -28px; border-radius: 50%; background: conic-gradient(#fff1d6, #ff9d35 22%, #6b1f05 48%, transparent 60%, #6b1f05 74%, #ff9d35 90%, #fff1d6); -webkit-mask: radial-gradient(circle, transparent 23px, #000 24.5px, #000 26.5px, transparent 28px); mask: radial-gradient(circle, transparent 23px, #000 24.5px, #000 26.5px, transparent 28px); animation: portal-spin 1.1s linear infinite; }
.portal-out p { position: absolute; left: 0; right: 0; top: calc(50% + 52px); margin: 0; text-align: center; color: #e9dcc3; font: 400 15px/1.4 "Courier Prime", ui-monospace, monospace; opacity: 0; animation: portal-late .5s 1.2s forwards; }
@keyframes portal-spin { to { transform: rotate(-1turn); } } @keyframes portal-late { to { opacity: 1; } }
.portal-falling::view-transition { background: transparent; }
.portal-falling::view-transition-image-pair(root) { isolation: auto; }
.portal-falling::view-transition-group(root) { animation-duration: 1.3s; }
.portal-falling::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
.portal-falling::view-transition-old(root) { z-index: 1; mix-blend-mode: normal; transform-origin: var(--px) var(--py); -webkit-mask: radial-gradient(circle at var(--px) var(--py), transparent var(--hole), #000 calc(var(--hole) * 1.3 + 8px)); mask: radial-gradient(circle at var(--px) var(--py), transparent var(--hole), #000 calc(var(--hole) * 1.3 + 8px)); animation: portal-fall 1.3s linear forwards; }
@keyframes portal-fall {
  0% { --hole: 20px; transform: none; filter: none; }
  25% { --hole: 58px; transform: rotate(-3deg) scale(.95, .93); }
  50% { --hole: 105px; transform: rotate(-19deg) scale(.74, .62); }
  72% { --hole: 210px; transform: rotate(-66deg) scale(.42, .25); filter: brightness(.8) sepia(.3); }
  90% { --hole: 520px; transform: rotate(-150deg) scale(.14, .05); filter: brightness(.5) sepia(.7); }
  100% { --hole: 1600px; transform: rotate(-215deg) scale(.03, .008); filter: brightness(.2) sepia(1); } }`;
  (document.head || root).append(css); if (calm()) root.classList.add('portal-calm');

  /* ---- coming out on this side ---- */
  const came = box.get('sessionStorage', 'portal'); box.cut('sessionStorage', 'portal');
  if (came && Date.now() - came < 20000) {
    const out = el('div', 'portal-out'), c = document.createElement('canvas'), g = c.getContext('2d'), still = calm(); out.setAttribute('aria-hidden', 'true'); out.style.background = '#000'; out.append(c);
    if (!still) out.append(document.createElement('s')); if (wait) { const p = document.createElement('p'); p.textContent = wait; out.append(p); } root.append(out);
    const open = () => {
      if (still) return out.animate([{ opacity: 1 }, { opacity: 0 }], 260).finished.then(() => out.remove());
      const dpr = Math.min(devicePixelRatio || 1, 1.5), w = c.width = innerWidth * dpr, h = c.height = innerHeight * dpr, x = w / 2, y = h / 2, end = Math.hypot(x, y) * 1.12, MS = 1150; let t0 = 0;
      const rays = Array.from({ length: 90 }, () => [Math.random() * 6.283, Math.random(), .3 + Math.random() * .7]);
      const ring = (r, wide, a, spin) => { const k = g.createConicGradient(spin, x, y); k.addColorStop(0, `rgba(255,241,214,${a})`); k.addColorStop(.25, `rgba(255,157,53,${a * .9})`); k.addColorStop(.5, `rgba(107,31,5,${a * .55})`); k.addColorStop(.75, `rgba(255,157,53,${a * .9})`); k.addColorStop(1, `rgba(255,241,214,${a})`); g.strokeStyle = k; g.lineWidth = wide; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 6.2832); g.stroke(); };
      const frame = t => { t0 ||= t; const k = clamp((t - t0) / MS), r = mix(25 * dpr, end, k * k * (1.6 - .6 * k)); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
        for (const [a, d, s] of rays) { const f = (d + k * 1.3) % 1, r1 = r * 1.05 + f * f * end, len = (20 + 220 * k) * f * s * dpr; g.strokeStyle = `rgba(255,214,160,${.7 * f * s})`; g.lineWidth = 1.4 * dpr; g.beginPath(); g.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.lineTo(x + Math.cos(a) * (r1 + len), y + Math.sin(a) * (r1 + len)); g.stroke(); }
        ring(r * 1.3, (2 + r * .012), .35, 2 - k * 5); ring(r * 1.13, (2 + r * .02), .6, 1 - k * 6); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); g.globalCompositeOperation = 'source-over'; ring(r, 2.5 * dpr + r * .035, 1, -k * 7);
        if (k < 1) requestAnimationFrame(frame); else out.remove(); };
      frame(performance.now()); out.style.background = 'none'; out.querySelector('s')?.remove(); out.querySelector('p')?.remove();
    };
    const ready = () => side === 'office' ? document.body && document.body.dataset.mode && document.body.dataset.mode !== 'load' : document.readyState === 'complete' && document.getElementById('root')?.childElementCount;
    const since = Date.now(), look = setInterval(() => { if (ready() || Date.now() - since > 25000) { clearInterval(look); requestAnimationFrame(() => requestAnimationFrame(open)); } }, 50);
  }

  /* ---- going in ---- */
  let space = null, eng = null, going = false;
  const warm = () => { if (space || calm()) return; space = el('canvas', 'portal-space'); space.setAttribute('aria-hidden', 'true'); eng = engine(space); };
  const leave = () => { box.set('sessionStorage', 'portal', Date.now()); location.href = goal; };
  function fall(a) {
    if (going) return; going = true;
    if (calm()) { const v = el('div', 'portal-out'); v.style.background = '#000'; root.append(v); v.animate([{ opacity: 0 }, { opacity: 1 }], 260).finished.then(leave); return; }
    warm(); if (!eng) return leave();
    const b = a.querySelector('i').getBoundingClientRect(), x0 = b.left + b.width / 2, y0 = b.top + b.height / 2, W = innerWidth, H = innerHeight, k = Math.min(1, Math.sqrt((PHONE ? 180000 : 430000) / (W * H)));
    space.width = Math.round(W * k); space.height = Math.round(H * k); root.style.setProperty('--px', x0 + 'px'); root.style.setProperty('--py', y0 + 'px');
    const MS = 2500; let t0 = 0, last = false;
    const paint = t => { // the hole grows while the page falls, then comes to the middle, then the camera goes in
      const move = smooth((t - .34) / .36), dive = clamp((t - .46) / .54), d = dive * dive * (3 - 2 * dive); eng.draw({ x: mix(x0, W / 2, move) * k, y: mix(y0, H / 2, move) * k, px: mix(140 * b.width / 116, Math.max(W, H) * .62, smooth(t / .72)) * k, far: mix(20, 1.25, 1 - Math.pow(1 - d, 1.7)), time: t * 4.5, loop: 6, tilt: mix(.3, -.5, smooth(t)), fade: 1 - smooth((t - .9) / .09) }); };
    paint(0); const run = now => { t0 ||= now; const t = clamp((now - t0) / MS); paint(t); if (t < 1) requestAnimationFrame(run); else if (!last) { last = true; leave(); } };
    const show = () => { root.append(space); };
    if (document.startViewTransition) { root.classList.add('portal-falling'); const vt = document.startViewTransition(show); vt.ready.then(() => requestAnimationFrame(run), () => requestAnimationFrame(run)); vt.finished.finally(() => root.classList.remove('portal-falling')); }
    else { show(); space.animate([{ clipPath: `circle(50px at ${x0}px ${y0}px)` }, { clipPath: `circle(${Math.hypot(W, H)}px at ${x0}px ${y0}px)` }], { duration: 1000, easing: 'cubic-bezier(.6,0,.9,.4)' }); requestAnimationFrame(run); }
  }
  // the Back button can bring this page back as it was left
  addEventListener('pageshow', e => { if (e.persisted) { space?.remove(); document.querySelectorAll('.portal-out').forEach(x => x.remove()); space = eng = null; going = false; } });
  const put = () => { const a = el('a', 'portal portal-' + side), i = document.createElement('i'), b = document.createElement('b'); a.href = goal; b.textContent = label; a.append(i, b); a.addEventListener('pointerenter', warm); a.addEventListener('focus', warm);
    a.addEventListener('click', e => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); fall(a); }); document.body.append(a);
    // while someone reads the classic page, the hole waits in the margin
    if (side === 'classic') { const fit = () => a.classList.toggle('portal-small', scrollY > innerHeight * .35); addEventListener('scroll', fit, { passive: true }); fit(); } };
  if (document.body) put(); else addEventListener('DOMContentLoaded', put);
})();
