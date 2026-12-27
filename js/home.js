/* 个人主页。整页背景是星图（sky.js）；一张卡片是一个项目：开场时星图变成项目本身，点开后铺满屏幕再进入 */
(() => {
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], root = document.documentElement, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ramp = (x, a, b) => clamp((x - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t, soft = x => x * x * (3 - 2 * x), back = x => 1 + 2.3 * (x - 1) ** 3 + 1.3 * (x - 1) ** 2, follow = (dt, k) => 1 - Math.exp(-dt * k), rnd = (a, b) => a + Math.random() * (b - a), dprOf = m => Math.min(devicePixelRatio || 1, m);
const sheet = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn?.(c.getContext('2d')); return c; };
const load = async (src, n = 0) => { if (location.protocol === 'file:') { const i = new Image(); i.src = src; await i.decode(); return i; } const r = await fetch(src).catch(() => null); if (r?.ok) return r.blob(); if (n > 1 || r && r.status < 500) throw Error(src); await new Promise(f => setTimeout(f, 500 + n * 900 + Math.random() * 400)); return load(src, n + 1); }, /* 网站偶尔回一个 503，隔一会儿再要一次 */ bitmap = async src => createImageBitmap(await load(src));
const quiet = matchMedia('(prefers-reduced-motion:reduce)').matches; let vw = 1, vh = 1, level = 0, D = null;

/* 手机倾斜、鼠标：−1 到 1；都没有时自己慢慢晃 */
const look = { x: 0, y: 0, to: [0, 0], at: -9e9 }; let level0 = null;
addEventListener('deviceorientation', e => { if (e.gamma === null || e.beta === null) return; const v = innerWidth < innerHeight ? [e.gamma, e.beta] : [e.beta, -e.gamma]; level0 ??= [...v]; level0 = level0.map((b, i) => Math.abs(v[i] - b) > 60 ? v[i] : b + (v[i] - b) * .015); look.to = v.map((n, i) => clamp((n - level0[i]) / 13, -1, 1)); look.at = performance.now(); });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { look.to = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; look.at = performance.now(); } }, { passive: true });

/* ================= 各个项目的画面 =================
   pad 画布比卡片多出的边（上右下左）；wait 开场多久后文字升上来；paint 每帧画卡片；sky 画在星图上、卡片外面的部分；dive 铺满屏幕那一段 */
const WORLDS = {

/* ---- 指尖黑洞：和项目里同一套追光代码 ---- */
hole(C) {
  const DEG = Math.PI / 180, SPIN = .9, ROLL = -.42, FAR = 30, NEAR = 14, RATE = 9, AREA = [.72e6, .45e6, .28e6], view = $('.view', C.el), S = [0, 1, 2, 3].map(() => ({ r: 6, phi: 0, t0: 0, on: 0, age: 9 }));
  let R = null, turn = .6, time = 300, path = [], size = '', next = 0, lum = 1, cx = .5, cy = .385, fx0 = .53, px = 1, lit = 0, rush = 1, hx = 0, hy = 0;
  const spots = () => S.flatMap(s => [s.r, s.phi, s.t0, s.on * Math.exp(-s.age / 2.4) * (s.age < 9 ? 1 : 0)]);
  const lens = (c, fx, a, x, y) => { const fy = fx / a; return Object.assign(c, { half: a < 1 ? fx : fy, ox: (1 - 2 * x) * fx, oy: (2 * y - 1) * fy }); };
  const shot = (c, a, phi, t, more) => Object.assign(Hole.makeView(c, a), { phi, time: t, spots: spots(), temp: 4500, gain: 5.6, shift: 1, seen: 1, stars: .6, grid: 0, bloom: .12, expo: 1, scope: 0, fade: 1, sigma: 1 }, more);
  const idle = () => shot(lens({ a: SPIN, r: FAR, th: 80 * DEG, roll: ROLL }, fx0, C.a, cx, cy), C.a, turn + look.x * .3 + Hole.Kerr.gphi(FAR, SPIN), time + FAR + 2 * Math.log(FAR), { expo: lum });
  const fit = (w, h, area) => { const k = Math.min(dprOf(3), Math.sqrt(area / (w * h))), W = Math.round(w * k), H = Math.round(h * k), s = W + 'x' + H; if (s !== size) { size = s; view.width = W; view.height = H; R.resize(W, H); } };
  const frame = () => { fit(C.w, C.h, AREA[level]); R.frame(idle(), 1e5); };
  /* 正面上一个点，光线最后落在盘上哪里：在那儿点亮一块，随后被盘的转动拉成一道金痕 */
  function ignite(x, y, on) {
    if (!R) return; const { Kerr, Geo, pixelRay } = Hole, v = idle(), rin = Kerr.isco(SPIN), t = Geo.trace(pixelRay(v, x / C.w, 1 - y / C.h), { step: .05, path: true, stop: h => h.r > rin && h.r < 17 }), hit = t.state === 'disk' && t.hits.at(-1); if (!hit) return;
    S[next] = { r: hit.r, phi: hit.phi + v.phi, t0: v.time - hit.t, on, age: 0 }; next = (next + 1) % 4;
  }
  /* 从星图上掉下来的星：绕着洞心转，越近越快，最后并进吸积盘 */
  const COS = Math.cos(24 * DEG), SIN = Math.sin(24 * DEG), reach = () => Math.hypot(vw, vh) / 2 + 60, spawn = (m, q) => Object.assign(m, { r: mix(140, reach(), q), f: Math.random() * TAU, s: .8 + .5 * Math.random(), o: 0, vr: 0, vf: 0 }), many = innerWidth < 760 ? 8 : 13, M = Array.from({ length: many }, (_, i) => spawn({}, (i + .6) / many));
  const spot = (r, f) => {
    const w = 1 - soft(ramp(r, 150, 430)), X = r * Math.cos(f), Y = r * Math.sin(f) * mix(1, .19, w); let k = 1;
    if (Y > 0 && w > 0) { const d = r * Math.sin(f) / px * w, E = 4 * d * FAR / (FAR + d) * px * px, b = Math.hypot(X, Y) || 1; k = (b + Math.sqrt(b * b + 4 * E)) / 2 / b; } // 绕到背后时，光线弯折把它抬到影子上方
    return [hx + (X * COS - Y * SIN) * k, hy - (X * SIN + Y * COS) * k];
  };
  function flow(dt) {
    for (const s of S) s.age += dt; if (!C.done) return;
    for (const m of M) { m.vr = (15 + 26 * Math.sqrt(130 / m.r)) * rush; m.vf = Math.max(RATE * Math.pow(Math.max(m.r, 40) / px, -1.5) * 1.5, .06) * Math.min(rush, 6); m.r -= m.vr * dt; m.f += m.vf * dt; m.o = Math.min(1, m.o + dt * .8); if (m.r < 100) { const [x, y] = spot(m.r, m.f); if (rush < 2) ignite(x - C.x, y - C.y, 7); spawn(m, 1); } }
  }
  function falls(g, al, inside) {
    const l = C.x, t = C.y, ox = inside ? l : 0, oy = inside ? t : 0, out = (x, y) => inside ? x < -20 || x > C.w + 20 || y < -20 || y > C.h + 20 : x > l + 24 && x < l + C.w - 24 && y > t + 24 && y < t + C.h - 24 || x < -20 || x > vw + 20 || y < -20 || y > vh + 20; if (al < .02) return; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const m of M) {
      const hot = ramp(m.r, 240, 108), P = []; for (let j = 0; j < 11; j++) { const u = j * .085 * (1 + .6 * (1 - hot)), [x, y] = spot(m.r + m.vr * u, m.f - m.vf * u); P.push([x - ox, y - oy]); } if (P.every(p => out(...p))) continue;
      const [x, y] = P[0], hide = !inside ? 0 : C.wide ? ramp(x, C.w * .62, C.w * .5) * ramp(y, C.h * .4, C.h * .52) : ramp(y, C.h * .58, C.h * .66), a = al * m.o * (1 - ramp(m.r, 112, 100)) * (1 - hide); if (a < .02) continue; // 飘到文字后面的先隐去
      const c = hot > .5 ? '255,240,200' : '255,220,146', L = g.createLinearGradient(x, y, ...P[10]); for (const [p, v] of [[0, .9], [.25, .42], [.6, .12], [1, 0]]) L.addColorStop(p, `rgba(${c},${v})`); g.strokeStyle = L; g.beginPath(); for (const p of P) g.lineTo(...p); g.lineWidth = m.s * 4; g.globalAlpha = a * .22; g.stroke(); g.lineWidth = m.s * 1.7; g.globalAlpha = a; g.stroke();
      const r = m.s * (5.5 + 2 * hot), f = m.s * (11 + 7 * hot); g.drawImage(Sky.DOT[hot > .4 ? 2 : 0], x - r, y - r, 2 * r, 2 * r); g.drawImage(Sky.FLARE, x - f, y - f, 2 * f, 2 * f);
    }
    g.restore();
  }
  const fallAt = r => { let a = 0, b = path.length - 1; while (b - a > 1) { const m = a + b >> 1; path[m].r > r ? a = m : b = m; } const p = path[a], q = path[b], t = ramp(r, p.r, q.r), o = {}; for (const k in p) o[k] = mix(p[k], q[k], p.r === q.r ? 0 : t); return o; };
  return {
    pad: () => [0, 0, 0, 0], wait: .85, time: 1.2, shade: '190,84,22', rim: ['#ffffff38', '#ffb65c00', '#fff', '#ffe9c9', '#ffa446', '#ff7a1a00'], turn: 4.47,
    size() { [cx, cy, fx0] = C.wide ? [.64, .47, .43 * C.a] : [.5, .385, .53]; px = C.w / 2 / fx0 / FAR; size = ''; for (const e of C.txt.children) e.style.setProperty('--o', `${cx * C.w - e.offsetLeft}px ${cy * C.h - e.offsetTop}px`); },
    async boot() {
      if (!window.Hole) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = $('link[data-hole]').href; s.onload = ok; s.onerror = no; document.head.append(s); });
      const gl = view.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) throw Error('没有 WebGL 2');
      view.addEventListener('webglcontextlost', e => { e.preventDefault(); R = null; C.ready = false; C.el.classList.remove('live'); }); const { Fall, Renderer } = Hole, r = await new Renderer(gl).ready();
      for (let s = Fall.start(SPIN, NEAR, 80 * DEG); ; Fall.step(s, .02 * s.r)) { path.push({ ...s }); if (s.r < 1.5) break; } R = r; frame();
    },
    paint(g, dt) {
      const f = C.fall; hx = C.x + C.w * cx; hy = C.y + C.h * cy; if (!C.done) lum = mix(.13, 1, soft(ramp(f, .3, 1.35))) + .45 * Math.sin(Math.PI * ramp(f, .55, 1.9)); if (R) { time += RATE * dt; turn += .05 * dt; frame(); } flow(dt); // 引擎没好之前停在封面那一刻，换上去看不出接缝
      g.save(); g.clip(C.plate); if (!C.done) { chart(C, g, cx, cy, { fall: f, turn: C.W.turn + C.t * .16 + Math.max(0, f) ** 2 * .5 }); if (f > .45 + lit * .24 && lit < 4) { const d = [7.5, -7, 8.6, -8.2][lit++] * px; ignite(cx * C.w + d * COS, cy * C.h - d * SIN, 6); if (lit === 1) sky.pulse(hx, hy); } if (f > 1.95) { C.done = true; lum = 1; } }
      falls(g, C.going ? 0 : 1, true); g.restore(); rim(C, g);
    },
    sky(g, a) { hx = C.x + C.w * cx; hy = C.y + C.h * cy; if (C.t > 0) falls(g, a, false); }, still() { if (R) frame(); },
    get heart() { return [hx, hy]; }, leaving() { rush = 9; },
    /* 镜头冲进黑洞，铺满屏幕；画布一直留在卡片里，全屏层只接一份画面 */
    dive(g, dt, D) {
      if (D.gone) { const w = deep.width, h = deep.height; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#050302'; g.fillRect(0, 0, w, h); if (D.wait > .45) { const r = (26 + 9 * Math.sin(D.wait * 5)) * w / vw; g.globalAlpha = ramp(D.wait, .45, .9); g.drawImage(Sky.FLARE, w / 2 - r, h / 2 - r, r * 2, r * 2); g.globalAlpha = 1; } return; } // 网慢时，黑暗里留一颗一明一暗的星
      const A = vw / vh, wide = A > 1, t = D.t, k = soft(ramp(t, 0, .5)), q = Math.pow(ramp(t, .46, 1), 1.15), c = { a: SPIN, th: 80 * DEG, roll: ROLL }, b = D.b; let phi = turn + look.x * .3 * (1 - k), at = time; time += RATE * dt;
      if (q <= 0) { c.r = FAR * (NEAR / FAR) ** k; phi += Hole.Kerr.gphi(c.r, SPIN); at += c.r + 2 * Math.log(c.r); } else { const p = fallAt(NEAR * (1.5 / NEAR) ** q); c.r = p.r; c.th = p.th; c.k = Hole.Fall.frame(p)[1]; phi += Hole.Kerr.gphi(NEAR, SPIN) + p.phi; at += NEAR + 2 * Math.log(NEAR) + p.T; }
      const fx = mix(mix(fx0 * vw / C.w, wide ? .62 * A : .62, k), wide ? 1.05 * A : 1.05, soft(q)); lens(c, fx, A, mix((b.left + b.width * cx) / vw, .5, k), mix((b.top + b.height * cy) / vh, .48, k));
      fit(vw, vh, [.62e6, .4e6, .26e6][level]); R.frame(shot(c, A, phi, at, { expo: 1 - .45 * Math.sin(Math.PI * ramp(t, .36, 1)), fade: 1 - ramp(t, .93, 1), spots: spots().map((v, i) => i % 4 === 3 ? v * (1 - ramp(t, .1, .42)) : v) }), 7e4); if (deep.width !== view.width || deep.height !== view.height) { deep.width = view.width; deep.height = view.height; } g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(view, 0, 0);
      const e = soft(ramp(t, 0, .4)); dive.style.clipPath = `inset(${b.top * (1 - e)}px ${(vw - b.right) * (1 - e)}px ${(vh - b.bottom) * (1 - e)}px ${b.left * (1 - e)}px round ${30 * (1 - e)}px)`;
    },
    back(D) { D.t = Math.min(D.t, .5); }, land() { frame(); dive.style.clipPath = ''; rush = 1; },
  };
},

/* ---- 立木：73 张透明底的分帧图。星星连成塔的线稿，零件从页面四周飞来，塔越搭越高，长出卡片 ---- */
tower(C) {
  const N = 73, WEAVE = 1.65, BUILD = 6.8, KEEP = 6, DROP = 1.4, blobs = [], bits = new Map(), busy = new Set(), mixer = sheet(432, 540), mg = mixer.getContext('2d'), S = {}, fly = []; let parts, done, F = { x: 0, y: 0, w: 1, h: 1 }, pts = [], ties = [], T = 0, p = 0, gap = 0, fin = 0;
  const want = i => { if (!blobs[i] || bits.has(i) || busy.has(i)) return; busy.add(i); createImageBitmap(blobs[i]).then(b => bits.set(i, b), () => {}).finally(() => busy.delete(i)); };
  const front = () => F.y + F.h * (.92 - .9 * p); // 眼下搭到多高
  function mixFrame() { // 相邻两帧按比例相加，透明底也不会重影
    const f = p * (N - 1), a = Math.min(f | 0, N - 2), q = f - a; for (let d = -2; d < 8; d++) want(clamp(a + d * (C.fallback ? -1 : 1), 0, N - 1)); for (const [i, b] of bits) if (i % 12 && Math.abs(i - a) > 11) { b.close(); bits.delete(i); }
    let A = a; for (let d = 0; d < N && !bits.has(A); d++) A = bits.has(a - d) ? a - d : bits.has(a + d) ? a + d : A; if (!bits.has(A)) return; const two = A === a && q > .02 && bits.has(a + 1); mg.clearRect(0, 0, 432, 540); mg.globalAlpha = two ? 1 - q : 1; mg.drawImage(bits.get(A), 0, 0, 432, 540); if (two) { mg.globalCompositeOperation = 'lighter'; mg.globalAlpha = q; mg.drawImage(bits.get(a + 1), 0, 0, 432, 540); mg.globalCompositeOperation = 'source-over'; }
  }
  const tower = (g, x, y, w, h) => { if (fin < 1) g.drawImage(mixer, x, y, w, h); if (fin > 0) { g.globalAlpha *= fin; g.drawImage(done, x, y, w, h); } };
  function lines(g, color, al) { // 还没搭到的部分，留着线稿
    const top = front() - 6; g.strokeStyle = color; g.lineWidth = 1.1; for (let n = 1; n < 4; n++) { let any = false; g.beginPath(); for (const [a, b] of ties) { const l = Math.ceil(ramp(top - (pts[a][1] + pts[b][1]) / 2, 0, 46) * 3); if (l !== n) continue; any = true; g.moveTo(...pts[a]); g.lineTo(...pts[b]); } if (any) { g.globalAlpha = al * n / 3; g.stroke(); } } g.globalAlpha = 1;
  }
  function step(dt) {
    const f = Math.min(N - 1, Math.ceil(p * (N - 1)) + 1); if (blobs[f] || T > BUILD) T += dt; if (T > BUILD + KEEP + DROP) T -= BUILD + KEEP + DROP; const t = T, x = ramp(t, .15, BUILD); p = t < BUILD ? soft(x) * .45 + x * .55 : t < BUILD + KEEP ? 1 : 1 - soft(ramp(t, BUILD + KEEP, BUILD + KEEP + DROP)); fin = clamp(fin + (p >= 1 ? dt * 3 : -9)); C.fallback = t > BUILD + KEEP; mixFrame();
    gap -= dt; if (t < BUILD - 1.9 && p > .02 && gap < 0 && fly.length < 11) { // 一件件真零件，从卡片外面飞过来
      gap = rnd(.16, .34); const a = Math.random() * TAU, x0 = C.w / 2 + Math.cos(a) * (Math.min(vw, C.w * 1.7) / 2 + 80), y0 = C.h * .3 + Math.sin(a) * (C.h * .5 + 190), x1 = F.x + F.w / 2 + rnd(-.15, .15) * F.w, y1 = front() - F.h * .07 + rnd(-8, 12), b = rnd(-.4, .4);
      fly.push({ k: Math.random() * 12 | 0, x0, y0, x1, y1, x2: (x0 + x1) / 2 - (y1 - y0) * b, y2: (y0 + y1) / 2 + (x1 - x0) * b - 50, s: rnd(62, 96), r: rnd(-2.8, 2.8), d: rnd(1.15, 1.7), t: 0 });
    }
    for (const o of fly) o.t += dt; while (fly.length && fly[0].t > fly[0].d + .35) fly.shift(); if (fly.length > 1) fly.sort((a, b) => (b.t - b.d) - (a.t - a.d));
  }
  function flyers(g, al) {
    for (const o of fly) {
      const u = o.t / o.d, e = soft(clamp(u)), q = 1 - e, x = q * q * o.x0 + 2 * q * e * o.x2 + e * e * o.x1, y = q * q * o.y0 + 2 * q * e * o.y2 + e * e * o.y1; if (u > 1) { const v = 1 - (o.t - o.d) / .35, r = 8 + 14 * v; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = al * clamp(v); g.drawImage(Sky.FLARE, x - r, y - r, 2 * r, 2 * r); g.restore(); continue; }
      const s = o.s * mix(1, .2, e ** 1.7); g.save(); g.globalAlpha = al * ramp(u, 0, .14); g.translate(x, y); g.rotate(o.r * q * q); g.drawImage(parts, o.k % 6 * 168, (o.k / 6 | 0) * 168, 168, 168, -s / 2, -s / 2, s, s); g.restore();
    }
  }
  return {
    pad: () => [170, 0, 0, 0], wait: 2.1, time: 1, shade: '150,58,30', rim: ['#ffffff66', '#d9573a00', '#fff3dd', '#ffcf8a', '#d9573a', '#d9573a00'], turn: 1.3,
    size() { const { w, h } = C; if (w > 480) { F.h = h * 1.2; F.w = F.h * .8; F.x = w * .665 - F.w / 2; F.y = h - F.h * .985; } else { F.w = w * .985; F.h = F.w * 1.25; F.x = (w - F.w) / 2; F.y = h * .652 - F.h * .91; } pts = []; for (let i = 0; i < PAGODA.p.length; i += 2) pts.push([F.x + PAGODA.p[i] / 1000 * F.w, F.y + PAGODA.p[i + 1] / 1000 * F.h]); ties = []; for (let i = 0; i < PAGODA.e.length; i += 2) ties.push([PAGODA.e[i], PAGODA.e[i + 1]]); S.who = null; },
    async boot() {
      const name = i => `img/tower/${String(i).padStart(3, '0')}.avif`; [parts, done] = await Promise.all([bitmap('img/parts.avif'), bitmap('img/tower/done.avif')]);
      const list = []; for (const g of [24, 12, 6, 3, 1]) for (let i = 0; i < N; i += g) if (!list.includes(i)) list.push(i); let k = 0; const lane = async () => { while (k < list.length) { const i = list[k++]; try { blobs[i] = await load(name(i)); if (i % 12 === 0) want(i); } catch { /* 少一帧，用旁边的顶上 */ } } }; for (let i = 0; i < 5; i++) lane(); while (!bits.has(0)) await new Promise(f => setTimeout(f, 50));
    },
    paint(g, dt) {
      const { w, h, fall } = C, day = C.done ? 1 : soft(ramp(fall, WEAVE, WEAVE + .8)), cx = F.x + F.w / 2, cy = F.y + F.h * .9, far = Math.hypot(Math.max(cx, w - cx), cy) + 10; if (day >= 1) C.done = true; if (day > .3) step(dt); else if (day) { p = 0; mixFrame(); }
      const inner = () => { lines(g, '#a4762c', .75); tower(g, F.x, F.y, F.w, F.h); g.globalAlpha = 1; }; const part = look.x * 3; g.save(); g.translate(part, 0);
      if (day < 1) { g.save(); g.translate(-part, 0); g.clip(C.plate); night(C, g); chart(C, g, .5, .4, { dim: 1 - ramp(fall, 0, .55) }); g.restore(); if (fall >= 0) Sky.weave(g, S, { ...sight(C, .5, .4), t: fall, pts, ties, w, h, al: mix(1, .5, day) }); if (day) { g.save(); g.clip(C.plate); g.beginPath(); g.arc(cx, cy, day * far, 0, TAU); g.clip(); g.clearRect(0, 0, w, h); inner(); g.restore(); g.save(); g.clip(C.plate); halo(g, cx, cy, day * far, 1 - day); g.restore(); } }
      else { g.save(); g.translate(-part, 0); g.clip(C.plate); g.translate(part, 0); inner(); g.restore(); }
      if (day) { g.save(); g.beginPath(); g.rect(-20, -170, w + 40, 170); g.clip(); if (day >= 1) lines(g, '#ecd392', .5); tower(g, F.x, F.y, F.w, F.h); g.restore(); }
      g.restore(); rim(C, g); if (day) { g.save(); g.beginPath(); g.rect(0, -2, w, 16); g.clip(); g.translate(part, 0); tower(g, F.x, F.y, F.w, F.h); g.restore(); } // 塔身压在框边前面
      if (fly.length) { g.save(); g.clip(C.plate); flyers(g, 1); g.restore(); }
    },
    sky(g, a) { if (!fly.length) return; g.save(); g.globalCompositeOperation = 'source-over'; g.translate(C.x, C.y); flyers(g, a); g.restore(); }, busy: () => fly.length > 0,
    still(g) { fin = 1; g.save(); g.clip(C.plate); tower(g, F.x, F.y, F.w, F.h); g.restore(); g.save(); g.beginPath(); g.rect(0, -170, w0(C), 184); g.clip(); tower(g, F.x, F.y, F.w, F.h); g.restore(); rim(C, g); },
    /* 米色铺满屏幕，塔走到项目页里的位置 */
    dive(g, dt, D) {
      if (p < 1 && D.v > 0) { p = Math.max(p, Math.min(1, p + dt * 1.6)); T = BUILD * p; fin = p >= 1 ? 1 : 0; mixFrame(); } const e = soft(ramp(D.t, 0, .92)), wide = vw > vh, W2 = wide ? Math.min(vw * .56, .8 * (vh - 40)) : Math.min(vw * 1.3, .8 * (vh - 336)), H2 = W2 * 1.25, X2 = wide ? vw - vw * .05 - W2 : (vw - W2) / 2, Y2 = vh - H2, k = D.b.width / C.w;
      sheetOf(g, D, e, '#eee5d2'); g.save(); if (e < 1) { const [l, t, r, b, q] = D.box; g.beginPath(); g.rect(l, -400, r - l, t + 400 + q); g.roundRect(l, t, r - l, b - t, q); g.clip(); } tower(g, mix(D.b.left + F.x * k, X2, e), mix(D.b.top + F.y * k, Y2, e), mix(F.w * k, W2, e), mix(F.h * k, H2, e)); if (e < 1) { const y = mix(D.b.top + F.y * k, Y2, e), h = mix(F.h * k, H2, e), a = g.createLinearGradient(0, y + h * .84, 0, y + h); a.addColorStop(0, '#eee5d200'); a.addColorStop(1, '#eee5d2'); g.globalAlpha = 1 - ramp(e, .86, 1); g.fillStyle = a; g.fillRect(0, y + h * .84, vw, h); } const x = mix(D.b.left + F.x * k, X2, e), w = mix(F.w * k, W2, e), f = g.createLinearGradient(x, 0, x + w, 0); for (const [q, c] of [[0, 'ff'], [wide ? .09 : .07, '00'], [wide ? .88 : .86, '00'], [1, 'ff']]) f.addColorStop(q, '#eee5d2' + c); g.globalAlpha = e; g.fillStyle = f; g.fillRect(x - 1, mix(D.b.top + F.y * k, Y2, e), w + 2, vh); g.restore(); // 地上的影子到边就淡掉，和项目页一样
    }, land() { fly.length = 0; T = BUILD; },
  };
},

/* ---- 元素周期表：一面标本墙。星星落到每一格的四角，格子翻成标本；一件接一件从墙上跳出卡片 ---- */
table(C) {
  const STOPS = [16, 6, 10, 35, 53, 83, 80, 79, 29, 26, 74, 41, 22, 55, 88, 92, 47, 14], big = new Map(), S = {}, tiles = CELLS.map(([c, r], i) => ({ i, z: i + 1, c, r: r > 7 ? r + .27 : r, d: 0 })); tiles.push({ i: 118, c: 3, r: 6, pad: '镧系' }, { i: 119, c: 3, r: 7, pad: '锕系' }); tiles.sort((a, b) => a.r - b.r || a.c - b.c);
  let wall, u = 92, U = 150, cam = null, k = 0, t = 0, lifts = [], pts = [], ties = [], T = 0, ax = 0, ay = 0, late = 0; const of = z => tiles.find(q => q.z === z), get = z => { if (!big.has(z)) { big.set(z, null); bitmap(`img/el/${z}.avif`).then(b => big.set(z, b), () => {}); } return big.get(z); };
  const shade = soot('23,24,26'), CW = 198, CH = 303;
  const slot = q => ({ x: ax + (q.c - cam.x) * u, y: ay + (q.r - cam.y) * u }), goal = () => { const q = of(STOPS[k]); return { x: clamp(q.c + (k % 2 ? -.5 : .5), C.w / u / 2 + .4, 18.6 - C.w / u / 2), y: clamp(q.r + .55, 2.5, 8.6) }; };
  function tile(g, q, X, Y, b) { g.drawImage(wall, q.i % 12 * CW, (q.i / 12 | 0) * CH, CW, CH, X - .66 * b, Y - b, 1.32 * b, 2.02 * b); if (q.pad) { g.fillStyle = '#fff'; g.font = `700 ${(.29 * b).toFixed(1)}px system-ui,"Noto Sans SC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.pad, X, Y + .37 * b); } }
  const lifted = q => lifts.find(l => l.q === q), rise = l => l.out < 0 ? clamp(back(clamp(l.t / .85)), 0, 1.2) : soft(1 - clamp((l.t - l.out) / .7));
  function hero(g, l) { // 从格子里跳出来：放大、迎着光、影子落在墙上
    const e = rise(l), s = slot(l.q), n = l.side, X = mix(s.x, C.wide || C.w > 480 ? C.w * (.66 + .05 * n) : C.w * (.5 + .13 * n), e), Y = mix(s.y, C.w > 480 ? C.h * .3 : C.h * .09, e) + Math.sin(T * 1.7 + l.q.z) * 4 * e + look.y * 7 * e, x = X + look.x * 12 * e, b = mix(u, U, e), pic = get(l.q.z) || null;
    if (e > .02) { g.globalAlpha = .55 * Math.min(1, e); g.save(); g.clip(C.plate); g.drawImage(shade, x - b * .78 + 18 * e, Y - b * .3 + 40 * e, b * 1.56, b * 1.7); g.restore(); g.globalAlpha = 1; } g.save(); g.translate(x, Y); g.rotate((Math.sin(T * 1.1 + l.q.z) * .025 + .05 * n) * e); pic ? g.drawImage(pic, -.66 * b, -b, 1.32 * b, 2.02 * b) : tile(g, l.q, 0, 0, b); g.restore();
  }
  function step(dt) {
    T += dt; t += dt; if (C.done && t > 3.1) { const next = (k + 1) % STOPS.length; if (get(STOPS[next]) || t > 6) { k = next; t = 0; for (const l of lifts) if (l.out < 0) l.out = l.t; get(STOPS[(k + 1) % STOPS.length]); } }
    if (C.done && t > .45 && !lifts.some(l => l.out < 0)) lifts.push({ q: of(STOPS[k]), t: 0, out: -1, side: k % 2 ? -1 : 1 }); for (const l of lifts) l.t += dt; lifts = lifts.filter(l => l.out < 0 || l.t - l.out < .7); const o = goal(); cam.x = mix(cam.x, o.x, follow(dt, 2.6)); cam.y = mix(cam.y, o.y, follow(dt, 2.6));
  }
  return {
    pad: () => [120, 26, 0, 26], wait: 1.7, time: 1.05, shade: '40,120,130', rim: ['#ffffff99', '#2f7b8200', '#ffffff', '#bff3f2', '#2f9aa2', '#2f7b8200'], turn: 2.7,
    size() { const { w, h } = C; u = w > 480 ? Math.max(96, w / 5) : w / 4.05; U = w > 480 ? h * .4 : w * .41; ax = w / 2 + (w > 480 ? w * .08 : 0); ay = h * (w > 480 ? .44 : .34); cam ??= goal(); pts = []; ties = []; for (const q of tiles) { const { x, y } = slot(q); if (x < -u * .3 || x > w + u * .3 || y < -u * .2 || y > h * 1.02) continue; const n = pts.length, X = x + .47 * u, x0 = x - .47 * u; pts.push([x0, y - .47 * u], [X, y - .47 * u], [X, y + .55 * u], [x0, y + .55 * u], [x0, y + .8 * u], [X, y + .8 * u]); ties.push([n, n + 1], [n + 1, n + 2], [n + 2, n + 3], [n + 3, n], [n + 3, n + 4], [n + 4, n + 5], [n + 5, n + 2]); } S.who = null; for (const q of tiles) { const { x, y } = slot(q); q.d = Math.hypot(x - w / 2, y - h * .3) / u * .11; } late = 1.45 + Math.max(...tiles.filter(q => { const s = slot(q); return s.x > -u && s.x < w + u && s.y > -u && s.y < h + u; }).map(q => q.d)) + .6; },
    async boot() { wall = await bitmap('img/wall.avif'); await Promise.all([STOPS[0], STOPS[1]].map(z => bitmap(`img/el/${z}.avif`).then(b => big.set(z, b)))); },
    paint(g, dt) {
      const { w, h, fall } = C, wake = fall - 1.45; if (!C.done && fall > late) { C.done = true; t = 0; } step(dt); g.save(); g.clip(C.plate); if (!C.done) { night(C, g); chart(C, g, .5, .4, { dim: 1 - ramp(fall, 0, .55) }); } g.imageSmoothingQuality = 'high'; const show = [];
      for (const q of tiles) { const { x, y } = slot(q); if (x < -u || x > w + u || y < -u * 1.1 || y > h + u * 1.1) continue; const e = C.done ? 1 : ramp(wake - q.d, 0, .5); if (e > 0) show.push([q, x, y, e]); if (!C.done && e > 0) { const s = soft(clamp(e * 1.6)) * u * .505; g.fillStyle = '#e6e7e4'; g.fillRect(x - s, y - s, 2 * s, 2 * s); } }
      const l0 = lifts.at(-1), le = l0 ? rise(l0) : 0; for (const [q, x, y, e] of show) { if (lifted(q)) continue; const near = l0 ? Math.exp(-((q.c - l0.q.c) ** 2 + (q.r - l0.q.r) ** 2) / 2.2) * le * .2 : 0, b = e < 1 ? u * Math.max(0, back(e)) : u; tile(g, q, x, y - (.035 + .035 * Math.sin(q.c * .9 + q.r * .8 - T * 2.2) + near) * u, b); }
      g.restore(); if (!C.done && fall >= 0) { g.save(); g.clip(C.plate); Sky.weave(g, S, { ...sight(C, .5, .4), t: fall, pts, ties, w, h, al: 1 - ramp(wake, .1, .8) }); g.restore(); } rim(C, g); for (const l of lifts) hero(g, l);
    },
    still(g) { C.done = true; lifts = [{ q: of(STOPS[0]), t: 9, out: -1, side: 1 }]; C.W.paint(g, 0); }, busy: () => false,
    /* 墙铺满屏幕，镜头退开，118 件全亮出来 */
    dive(g, dt, D) {
      T += dt; const e = soft(ramp(D.t, 0, .94)), wide = vw > vh, u2 = wide ? Math.min(vw * .92 / 18.6, (vh - 96) / 10.2) : vw / 8.4, kk = D.b.width / C.w, uu = u * kk * (u2 / (u * kk)) ** e, X0 = mix(D.b.left + ax * kk, vw / 2, e), Y0 = mix(D.b.top + ay * kk, wide ? 76 + u2 * 4.95 + (vh - 76 - u2 * 10.2) / 2 : vh * .62, e), cx = mix(cam.x, wide ? 9.5 : 4.75, e), cy = mix(cam.y, 5, e); sheetOf(g, D, e, '#e6e7e4'); g.imageSmoothingQuality = 'high'; g.save(); if (e < 1) { const [l, t, r, b, q] = D.box; g.beginPath(); g.roundRect(l, t, r - l, b - t, q); g.clip(); }
      for (const q of tiles) { const X = X0 + (q.c - cx) * uu, Y = Y0 + (q.r - cy) * uu; if (X < -uu || X > vw + uu || Y < -uu * 1.2 || Y > vh + uu * 1.2 || lifts[0]?.q === q && e < .99) continue; tile(g, q, X, Y - (.04 + .04 * Math.sin(q.c * .7 + q.r * .7 - T * 2)) * uu, uu); } g.restore();
      const l = lifts[0]; if (l && e < .99) { const pic = big.get(l.q.z), f = soft(clamp(e * 1.15)), n = l.side, X = mix(D.b.left + C.w * kk * (C.w > 480 ? .66 + .05 * n : .5 + .13 * n), X0 + (l.q.c - cx) * uu, f), Y = mix(D.b.top + C.h * kk * (C.w > 480 ? .3 : .09), Y0 + (l.q.r - cy) * uu, f), b = mix(U * kk, uu, f); pic ? g.drawImage(pic, X - .66 * b, Y - b, 1.32 * b, 2.02 * b) : tile(g, l.q, X, Y, b); }
    },
  };
},

/* ---- 湖边山谷：十二处地方轮着放。底片都是作品自己的引擎拍的，按远近立起来，镜头能往前走（walk.js，和项目里同一套）；树冠、屋顶伸出卡片，花瓣和雪落进星空 ---- */
valley(C) {
  const WEAVE = 1.5, SHOW = 1.7, STAY = 2.7, SWAP = 1.3, ALL = STAY + SWAP * 2, SIDE = 26, TOP = 120, DEG = Math.PI / 180, view = $('.view', C.el), spot = $('.spot', C.el), dots = $$('.spot i', C.el), S = {}, out = [], raw = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
  const LEAF = { kind: 0, size: .07, sway: .35, box: [9, 6, 9], v: [.55, -.55, .28] }, SNOW = { kind: 1, size: .055, sway: .4, box: [10, 7, 10], v: [.3, -.9, .2], c0: [.95, .97, 1], a: .95 };
  /* id，名字，会动的 [水 风 雾 特别]，画面里飘的，飘出卡片的：颜色和 1 叶片 2 雪点 3 火星 */
  const PLACES = [
    ['cherry', '樱花湖岸', [1, 1, 0, 0], [{ ...LEAF, n: 260, c0: [1, .80, .86], c1: [.98, .62, .73] }], ['#ffc4d6', '#f59bb8', 1]], ['dock', '码头', [.8, .5, .6, 0], [], null], ['willow', '湖西柳岸', [.9, 1.3, 0, 0], [{ ...LEAF, n: 50, size: .05, c0: [.66, .78, .30], c1: [.80, .84, .42] }], ['#b9cf5e', '#dbe28c', 1]],
    ['meadow', '花田', [0, 1.4, 0, 0], [{ ...SNOW, n: 260, size: .035, v: [.35, .03, .2], c0: [1, .98, .86], a: .8 }], ['#fff6d2', '#ffe9ae', 2]], ['oak', '大橡树', [0, 1, 0, 0], [{ ...LEAF, n: 80, c0: [.45, .58, .20], c1: [.62, .66, .26] }], ['#8fae45', '#b9c25a', 1]], ['fall', '瀑布', [1, .7, 0, 1], [{ kind: 1, n: 40, size: 1.5, sway: .7, box: [4.5, 4.2, 3], v: [0, .5, 0], at: [166.6, 16.6, -192], c0: [.86, .92, .94], a: .13 }], ['#d7eef4', '#a9d3e0', 2]],
    ['camp', '篝火营地', [.6, .8, 0, 2], [{ kind: 4, n: 44, size: .055, sway: .5, box: [.5, 3.2, .5], v: [0, 1.1, 0], at: [-30, 1.3, 121], c0: [1, .56, .16], c1: [1, .78, .34] }, { kind: 3, n: 30, size: .13, sway: .9, box: [14, 3, 14], v: [.1, .02, .06], c0: [.78, 1, .36], c1: [1, .94, .42], a: .9 }], ['#ffb14a', '#ffd98a', 3]], ['bridge', '木桥', [1, 1, 0, 0], [{ ...LEAF, n: 200, c0: [.98, .78, .16], c1: [.93, .52, .12] }], ['#f6c233', '#e8882a', 1]], ['birch', '白桦林', [0, 1, 0, 0], [{ ...LEAF, n: 420, c0: [1, .82, .18], c1: [.95, .60, .12] }], ['#ffd23c', '#f0a024', 1]],
    ['gazebo', '凉亭', [0, 1.1, 0, 0], [{ ...SNOW, n: 240, size: .03, v: [.3, .02, .1], c0: [1, .84, .52], a: .75 }], ['#ffd98a', '#e8a64a', 1]], ['pine', '松林小路', [0, .35, 0, 0], [{ ...SNOW, n: 700, size: .045, v: [.2, -.45, .12] }], ['#f4f8ff', '#d9e6f7', 2]], ['cabin', '湖边小屋', [0, .25, 0, 3], [{ ...SNOW, n: 1500 }], ['#eef4ff', '#cfdff5', 2]]], N = PLACES.length, FLAT = ['dock', 'camp']; // 这两处近旁没有高的东西，不伸出卡片
  let K = null, V = null, set = '', grid = null, meta = null, P = [], epoch = 0, i = 0, n = -1, m = 0, u = ALL / 2, un = 0, stay = 0, T = 0, fit = 1, said = 0, gap = 0, pts = [], ties = [], door = null, asked = false;
  const picture = async src => createImageBitmap(await load(src), raw), texture = async (src, one) => { const b = await picture(src), t = K.tex(b, one); b.close(); return t; };
  /* 取第 j 处的底片，用完就放掉，显存里最多留三张 */
  const get = j => P[j] ??= (() => { const e = epoch, [x, y, z, a, b, l, r, t, d] = V.cams[j], o = { m: meta, i: j, s: grid, cam: [x, y, z, a, b], flat: FLAT.includes(PLACES[j][0]), tx: (r - l) / 2, ty: (t - d) / 2, px: (r + l) / 2, py: (t + d) / 2 }; o.go = texture(`img/valley/${set}/${PLACES[j][0]}.avif`).then(c => { if (e === epoch) o.c = c; else K.free(c); }, () => setTimeout(() => { if (e === epoch && P[j] === o) P[j] = undefined; }, 5000)); return o; })(), drop = j => { if (P[j]?.c) { K.free(P[j].c); P[j] = undefined; } };
  async function use(s) { epoch++; P.forEach((_, j) => drop(j)); P = []; const e = epoch; V = VALLEY[s]; set = s; if (grid) { K.g.deleteVertexArray(grid.vao); K.g.deleteBuffer(grid.ib); } grid = K.grid({ W: V.size[0], H: V.size[1], tan: 1 }); door = null; asked = false; if (meta) K.free(meta); meta = null; const t = await texture(`img/valley/${s}/m.avif`, 1); if (e !== epoch) return K.free(t); meta = t; n = -1; m = 0; await get(i).go; if (e === epoch && !P[i]?.c) throw Error('没取到底片'); }
  /* 点开后最后停在项目首屏那一张上，先把它取来，项目页打开时也就在缓存里了 */
  async function knock() { asked = true; const e = epoch, s = set; try { const [c, d] = await Promise.all([texture(`/lake-valley/intro/w/${s}/cherry-0.avif`), texture(`/lake-valley/intro/w/${s}/cherry-m.avif`, 1)]); if (e !== epoch) return; const g = K.grid(s === 'p' ? { W: 704, H: 1344, tan: Math.tan(37 * DEG) } : { W: 1280, H: 720, tan: Math.tan(25 * DEG) }); door = { c, m: d, i: 0, s: g, flat: true, cam: [84.5, 3.85, 37, -56, 3] }; } catch { /* 取不到就停在卡片自己的樱花那张上 */ } }
  const cam = (c, f, k = 1) => { const y = c[3] * DEG, s = (look.x * .09 + Math.sin(T * .43) * .02) * k; return [c[0] + Math.sin(y) * f + Math.cos(y) * s, c[1] + (Math.sin(T * .8) * .008 - look.y * .03) * k, c[2] - Math.cos(y) * f + Math.sin(y) * s, c[3] - s / 9 * 57.3, c[4]]; }, walk = t => (t / ALL - .5) * .46; // 每处往前走半步
  /* 镜头对准第 j 张底片：b 是卡片（或长大中的卡片）多宽多高，top 上面多画的一截，e 从卡片取景变到铺满 */
  function aim(o, w, h, top, e = 0, k = 1, side = 0) {
    const [CW, CH, PAD, M] = V.card, tp = o.tx * 2 / CW / (1 + 2 * M), W = C.w / fit, t0 = tp / fit / k, t1 = Math.min(o.tx * 1.88 / vw, o.ty * 1.88 / vh), t = t0 * (t1 / t0) ** e, x = o.px - o.tx + (M * CW + (CW - W) * .62 + W / 2) * tp, y = o.py + o.ty - (PAD + C.h / fit / 2) * tp; K.lens((w / 2 + side) * t, (h + top) / 2 * t, mix(x, o.px, e), mix(y, o.py, e) + top / 2 * t);
  }
  const aimDoor = (o, w, h, top) => { const a = w / h, { W, H, tx, ty } = o.s, x = a > W / H ? tx * Walk.OVER : ty * Walk.OVER * a, t = 2 * x / w; K.lens(x, (h + top) / 2 * t, 0, top / 2 * t); };
  const shoot = (slot, o, c) => { const a = K.plate(slot, o, c); return { a, b: a, t: 0 }; }, drift = (j, st, c, al) => { for (const b of PLACES[j][3]) K.bits(b, c, st.a.t[1], T, al, 1); };
  function resize() { if (!K) return; const d = dprOf([2, 1.6, 1.2][level]), w = C.w + SIDE * 2, h = C.h + TOP; view.style.cssText = `left:${-SIDE}px;top:${-TOP}px;right:auto;bottom:auto;width:${w}px;height:${h}px`; K.size(Math.round(w * d), Math.round(h * d), Math.min(1, 1.15 * V.size[0] / (V.card[0] * (1 + 2 * V.card[3]) * fit) / d)); }
  function frame(fresh) { // 画卡片这一格
    const a = P[i]; if (!K || !a?.c) return; const w = C.w + SIDE * 2, h = C.h + TOP, card = { box: [SIDE + 2, 2, SIDE + C.w - 2, C.h - 2], r: 28, side: 30, w, h, fresh: fresh < 1 }, ca = cam(a.cam, walk(u)); aim(a, C.w, C.h, TOP, 0, 1, SIDE); const s0 = { ...shoot(0, a, ca), f: PLACES[i][2] };
    if (fresh < 1) { K.show(s0, s0, fresh, T, 0, card); drift(i, s0, ca, ramp(fresh, .6, 1)); return; } const b = m > 0 && P[n]; if (!b?.c) { K.show(s0, null, 0, T, 0, card); drift(i, s0, ca, 1); return; }
    const cb = cam(b.cam, walk(un)); aim(b, C.w, C.h, TOP, 0, 1, SIDE); const s1 = { ...shoot(2, b, cb), f: PLACES[n][2] }; K.show(s0, s1, m, T, 0, card); drift(n, s1, cb, m * m); aim(a, C.w, C.h, TOP, 0, 1, SIDE); drift(i, s0, ca, (1 - m) ** 2);
  }
  const say = j => { if (said === j) return; said = j; dots.forEach((e, k) => e.classList.toggle('on', k === j)); const b = $('b', spot); b.textContent = PLACES[j][1]; b.animate([{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' }); };
  function step(dt) {
    u += dt; if (m > 0) { m += dt / SWAP; un += dt; if (m > .4) say(n); if (m >= 1) { drop(i); i = n; u = un; n = -1; m = 0; stay = 0; get((i + 1) % N); if (!asked) knock(); } } else { stay += dt; const k = (i + 1) % N, o = get(k); if (stay > STAY && o.c) { n = k; m = .001; un = 0; } }
    gap -= dt; const f = PLACES[m > .5 ? n : i][4]; if (f && gap < 0 && out.length < 16) { gap = rnd(.2, .42); const up = f[2] === 3; out.push({ x: rnd(.08, .94) * C.w, y: up ? 14 : C.h - 16, vx: rnd(-7, 20), vy: up ? -rnd(38, 66) : rnd(32, 58), r: f[2] === 1 ? rnd(4.5, 7) : rnd(2.6, 4.4), a: rnd(0, TAU), w: rnd(-2.4, 2.4), p: rnd(0, TAU), t: 0, d: rnd(3, 4.4), f }); } // 落出卡片下沿；火星往上飞
    for (const o of out) o.t += dt; while (out.length && out[0].t > out[0].d) out.shift();
  }
  return {
    pad: () => [TOP, SIDE, 0, SIDE], wait: 2, time: 1.15, shade: '64,120,74', rim: ['#ffffff4d', '#ffe39a00', '#ffffff', '#fff3cf', '#ffd76e', '#ffd76e00'], turn: .5,
    size() {
      const s = C.wide ? 'l' : 'p', v = VALLEY[s], { w, h } = C; fit = Math.max(w / v.card[0], h / v.card[1]); const k = v.card[0] * fit / 1000, dx = (w - v.card[0] * fit) * .62; pts = []; ties = []; for (let a = 0; a < v.p.length; a += 2) pts.push([v.p[a] * k + dx, v.p[a + 1] * k]); for (let a = 0; a < v.e.length; a += 2) ties.push([v.e[a], v.e[a + 1]]); S.who = null;
      if (K && s !== set) use(s).then(() => { if (quiet) C.W.still(C.g); }, () => {}); resize();
    },
    async boot() {
      if (!window.Walk) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = view.dataset.src; s.onload = ok; s.onerror = no; document.head.append(s); });
      const v = VALLEY[C.wide ? 'l' : 'p'], k = new Walk(view, { W: v.size[0], H: v.size[1], tan: 1, alpha: true }); await k.ready; K = k; view.addEventListener('webglcontextlost', e => { e.preventDefault(); K = null; C.ready = false; C.el.classList.remove('live'); }); await use(C.wide ? 'l' : 'p'); resize(); if (!quiet) { get(1); knock(); }
    },
    paint(g, dt) {
      const { w, h, fall } = C, x = C.done ? 1 : ramp(fall, WEAVE, WEAVE + SHOW); T += dt; if (x >= 1) C.done = true; if (C.done) step(dt); else if (x > 0) u += dt * .5;
      if (x < 1) { g.save(); g.clip(C.plate); night(C, g); chart(C, g, .5, .4, { dim: 1 - ramp(fall, 0, .55) }); g.restore(); if (fall >= 0) Sky.weave(g, S, { ...sight(C, .5, .4), t: fall, pts, ties, w, h, al: 1 - ramp(x, .45, 1) }); } rim(C, g); if (x > 0) frame(x);
    },
    sky(g, a) { for (const o of out) { const f = o.f, q = a * ramp(o.t, 0, .25) * ramp(o.d - o.t, 0, 1.1), x = C.x + o.x + o.vx * o.t + Math.sin(o.t * 1.5 + o.p) * 13, y = C.y + o.y + o.vy * o.t; if (q < .02 || y < -20 || y > vh + 20) continue; g.save(); g.translate(x, y); g.globalAlpha = q; if (f[2] === 1) { g.rotate(o.a + o.w * o.t); g.fillStyle = o.p > 3 ? f[0] : f[1]; g.beginPath(); g.ellipse(0, 0, o.r, o.r * .62 * Math.max(.2, Math.abs(Math.cos(o.t * 2.1 + o.p))), 0, 0, TAU); g.fill(); } else { const r = o.r * (f[2] === 3 ? 3.4 : 2.2); g.drawImage(Sky.DOT[f[2] === 3 ? 0 : 2], -r, -r, r * 2, r * 2); } g.restore(); } }, busy: () => out.length > 0,
    still(g) { T = 0; frame(1); rim(C, g); },
    /* 山谷从卡片里铺开，边铺边走回湖岸的樱花树下，停在项目首屏那一格 */
    dive(g, dt, D) {
      T += dt; const e = soft(ramp(D.t, 0, .94)), k = D.b.width / C.w; sheetOf(g, D, e, '#0f1c17'); const [l, t, r, b, q] = D.box, top = TOP * k * (1 - e), w = r - l, h = b - t, d = Math.min(dprOf([2, 1.6, 1.2][level]), Math.sqrt(1.7e6 / (vw * vh))); if (!K) return; K.size(Math.round(vw * d), Math.round(vh * d), [.8, .7, .6][level]);
      if (!D.door || D.t < .1) D.door = door || P[0]; /* 半路上取到的不换，免得跳一下 */ const a = P[i], o = D.door, x = ramp(D.t, .05, .74), card = { box: [0, 0, w, h], r: q, side: 1 + 28 * (1 - e), w, h: h + top }; if (!a?.c) return; if (D.t > .6) say(0); const ca = cam(a.cam, walk(u) + e * .5); aim(a, w, h, top, e, k); const s0 = { ...shoot(0, a, ca), f: PLACES[i][2] };
      if (!o?.c || o === a) { K.show(s0, null, 0, T, 0, card); drift(i, s0, ca, 1); } else { const cb = cam(o.cam, (e - 1) * .9, 1 - e); o === door ? aimDoor(o, w, h, top) : aim(o, w, h, top, e, k); const s1 = { ...shoot(2, o, cb), f: PLACES[0][2] }; K.show(s0, x > 0 ? s1 : null, x, T, 0, card); drift(0, s1, cb, x * x); aim(a, w, h, top, e, k); drift(i, s0, ca, (1 - x) ** 2); }
      g.drawImage(view, l, t - top, w, h + top);
    }, dive0() { if (!asked) knock(); }, land() { resize(); if (said !== i) say(i); frame(1); },
  };
},

/* ---- 声澜：星点沿五道斜线收束，玻璃球浮出上沿，丝带在下方交织 ---- */
timbre(C) {
  let t=0, pos, paint, pts, ties, weave;
  return {
    pad:()=>[118,12,0,12], wait:1.48, time:.94, turn:1.76, shade:'34,151,154',
    rim:['#ffffff33','#42dfdb00','#fff','#c6fff9','#62f4d0','#42dfdb00'],
    size() {
      if (!window.Timbre) return;
      pos=Timbre.layout(C.w,C.h,true);
      const [x,y,r]=pos;pts=[];ties=[];weave={};
      for(let i=-2;i<=2;i++){
        const h=r*(.85-Math.abs(i)*.32), u=x+i*r*.38, v=y+r*.29;
        ties.push([pts.length,pts.length+1]);pts.push([u-.25*h,v+h],[u+.25*h,v-h]);
      }
    },
    async boot(){paint=Timbre.make()},
    paint(g,dt){
      t+=dt;
      const fade=soft(ramp(C.fall,1.05,1.93)), [x,y,r]=pos;
      if(fade<1){
        g.save();g.clip(C.plate);night(C,g);chart(C,g,x/C.w,y/C.h,{dim:1-ramp(C.fall,.06,.94)});g.restore();
        if(C.fall>=0)Sky.weave(g,weave,{...sight(C,x/C.w,y/C.h),t:C.fall,pts,ties,w:C.w,h:C.h,al:1-fade});
      }
      if(fade>0){
        g.save();g.globalAlpha=fade;
        if(fade<1){g.beginPath();g.arc(x,y+r*.29,Math.hypot(C.w,C.h)*fade,0,TAU);g.clip()}
        paint(g,C.w,C.h,t,0,[x+look.x*4,y+look.y*4,r],C.plate);g.restore();
      }
      C.done=fade===1;
      g.save();
      if(fade>.5){const edge=new Path2D();edge.rect(-4,-4,C.w+8,C.h+8);edge.arc(x+look.x*4,y+look.y*4,r*1.02,0,TAU);g.clip(edge,'evenodd')}
      rim(C,g);g.restore();
    },
    still(g){
      const layout=C.w<200?[C.w*.5,C.h*.41,C.w*.39]:pos;
      paint(g,C.w,C.h,1.4,0,layout,C.plate);rim(C,g);
    },
    dive(g,dt,D){
      const e=soft(ramp(D.t,0,.98));sheetOf(g,D,e,Timbre.paper);
      const [l,u,right,bottom,round]=D.box,w=right-l,h=bottom-u;
      const mask=new Path2D();mask.roundRect(0,0,w,h,round);
      const target=Timbre.layout(vw,vh), start=pos.map((v,i)=>v*(i===1?D.b.height/C.h:D.b.width/C.w));
      if(!D.gone)t+=dt;
      g.save();g.translate(l,u);paint(g,w,h,t,0,target.map((v,i)=>mix(start[i],v,e)),mask);g.restore();
    },
    pass(){try{sessionStorage.setItem('timbre-phase',String(t))}catch{}}
  };
},

/* ---- 敲背解题：手机伸出卡片，按两下侧键，答案浮在题目上 ---- */
phone(C) {
  const WEAVE = 1.5, box = $('.phone', C.el), home = $('.out', C.el), text = $('.ans p', box), S = {}, rings = []; let pts = [], ties = [], t = 0, s = -1, n = 0, tap = false, rise = 60, riseV = 0, key = [0, 0], P = [0, 0, 1, 1]; if (!quiet) text.innerHTML = [...text.textContent].map(c => `<i>${c}</i>`).join(''); const ch = [...text.children];
  const scene = i => { if (i === s) return; s = i; box.classList.remove('s0', 's1', 's2', 's3'); box.classList.add('s' + i); if (!i) { n = 0; for (const c of ch) c.classList.remove('on'); } };
  function play(dt) { // 1 秒后按第一下，再按第二下：闪一下、正在解题、出答案
    t += dt; const on = (t > 1 && t < 1.13) || (t > 1.3 && t < 1.43); if (on !== tap) { tap = on; box.classList.toggle('press', on); if (on) rings.push({ t: 0 }); } scene(t < 1.6 ? 0 : t < 2.05 ? 1 : t < 3.5 ? 2 : 3); const m = clamp(Math.floor((t - 3.9) / .05), 0, ch.length); while (n < m) ch[n++].classList.add('on'); if (t > 3.9 + ch.length * .05 + 4.2) t = 0;
  }
  return {
    pad: () => [104, 26, 0, 26], wait: 1.75, time: .95, shade: '226,86,26', rim: ['#ffffff4d', '#ffd9c200', '#fff', '#ffe9dc', '#ffb489', '#ffb48900'], turn: 5.7,
    size() {
      const x = box.offsetLeft, y = box.offsetTop, w = box.offsetWidth, h = Math.min(box.offsetHeight, C.h - y - 6), r = w * .165; P = [x, y, w, h]; key = [x + w + 3, y + (C.wide ? 190 : 158)]; pts = []; ties = []; const arc = (cx, cy, a) => { for (let i = 0; i < 4; i++) { const f = a + i / 3 * Math.PI / 2; pts.push([cx + Math.cos(f) * r, cy + Math.sin(f) * r]); } }, run = l => { for (let i = 1; i < l.length; i++) ties.push([l[i - 1], l[i]]); };
      pts.push([x, y + h], [x, y + h * .66], [x, y + h * .33]); arc(x + r, y + r, Math.PI); pts.push([x + w * .5, y]); arc(x + w - r, y + r, -Math.PI / 2); pts.push([x + w, y + h * .33], [x + w, y + h * .66], [x + w, y + h]); run(pts.map((_, i) => i)); const row = (a, b, v) => { const i = pts.length; pts.push([x + w * a, y + v], [x + w * b, y + v]); ties.push([i, i + 1]); return i; }, q = C.wide ? 1.26 : 1; row(.12, .46, 56 * q); row(.12, .88, 84 * q); row(.12, .5, 104 * q); for (let i = 0; i < 4; i++) { const a = row(.1, .9, (128 + 47 * i) * q), b = row(.1, .9, (166 + 47 * i) * q); ties.push([a, b], [a + 1, b + 1]); } pts.push([key[0] + 3, key[1] - 26], [key[0] + 3, key[1] + 26]); ties.push([pts.length - 2, pts.length - 1]); S.who = null;
    },
    async boot() { /* 手机是网页元素，不用等 */ },
    paint(g, dt) {
      const { w, h, fall } = C, day = C.done ? 1 : soft(ramp(fall, WEAVE, WEAVE + .7)), far = Math.hypot(w, h) + 20; if (day >= 1) C.done = true; if (day > 0 && !box.classList.contains('up')) { box.classList.add('up'); scene(0); rings.push({ t: 0 }); } for (const r of rings) r.t += dt; while (rings.length && rings[0].t > 1.2) rings.shift(); if (day > .5) play(dt); riseV += ((day > 0 ? 0 : 60) - rise) * 120 * dt - riseV * Math.min(1, 11 * dt); rise += riseV * dt;
      if (box.parentNode === home) box.style.transform = `translate(${(C.spring.ry * .55).toFixed(2)}px,${(rise - C.spring.rx * .5 + (tap ? 1.5 : 0)).toFixed(2)}px) rotate(${(tap ? -.5 : C.spring.ry * .06).toFixed(2)}deg)`; if (day < 1) { g.save(); g.clip(C.plate); night(C, g); chart(C, g, .5, .4, { dim: 1 - ramp(fall, 0, .55) }); g.restore(); if (fall >= 0) Sky.weave(g, S, { ...sight(C, .5, .4), t: fall, pts, ties, w, h, al: 1 - ramp(day, .1, .7) }); }
      g.save(); g.clip(C.plate); if (day > 0 && day < 1) { g.beginPath(); g.arc(...key, day * far, 0, TAU); g.save(); g.clip(); g.clearRect(0, 0, w, h); g.restore(); halo(g, ...key, day * far, 1 - day); } g.strokeStyle = '#fff'; for (const r of rings) { const q = r.t / 1.2; g.beginPath(); g.arc(...key, 14 + 300 * (1 - (1 - q) ** 3), 0, TAU); g.lineWidth = 3 * (1 - q) + .5; g.globalAlpha = .7 * (1 - q) ** 1.6; g.stroke(); } g.globalAlpha = 1; g.restore(); rim(C, g);
    },
    sky(g, a) { for (const r of rings) { const q = r.t / 1.2; g.strokeStyle = '#ffd2b8'; g.beginPath(); g.arc(C.x + key[0], C.y + key[1], 14 + 300 * (1 - (1 - q) ** 3), 0, TAU); g.lineWidth = 2; g.globalAlpha = a * .5 * (1 - q) ** 1.6; g.stroke(); } }, still(g) { box.classList.add('up'); scene(3); rim(C, g); }, pass() { try { sessionStorage.setItem('phone', t.toFixed(2)); } catch { /* 那边从头播 */ } }, // 项目页接着播
    /* 橙色铺满屏幕，手机走到项目页里的位置 */
    dive0(D) { const r = box.getBoundingClientRect(); D.from = [r.left, r.top, r.width / box.offsetWidth]; dive.append(box); },
    dive(g, dt, D) { const e = soft(ramp(D.t, 0, .94)), wide = vw > vh, W2 = wide ? 350 : Math.min(296, vw * .76), H2 = wide ? Math.min(720, vh * .86) : clamp(vh - 350, 420, 640), k = W2 / box.offsetWidth, X2 = wide ? vw * .5 + Math.max(20, vw * .045) + 60 : (vw - W2) / 2, Y2 = vh - H2 + (wide ? 70 : 64); y = mix(D.from[1], Y2, e), s = mix(D.from[2], k, e); sheetOf(g, D, e, '#cc3d0a'); box.style.transform = `translate(${mix(D.from[0], X2, e).toFixed(2)}px,${y.toFixed(2)}px) scale(${s.toFixed(4)})`; box.style.clipPath = e < 1 ? `inset(-40px -40px ${Math.max(0, box.offsetHeight - (D.box[3] - y) / s).toFixed(1)}px -40px)` : ''; play(dt); },
    land() { box.style.clipPath = ''; home.append(box); },
  };
},
};

/* ================= 卡片：一块有厚度的板 ================= */
const w0 = C => C.w;
/* 正面那张小星图的参数：以 (x,y) 为北极 */
const sight = (C, x, y) => ({ cx: x * C.w, cy: y * C.h, far: Math.hypot(Math.max(x, 1 - x) * C.w, Math.max(y, 1 - y) * C.h), turn: C.W.turn + C.t * .16 });
const halo = (g, x, y, r, a) => { g.save(); g.globalCompositeOperation = 'lighter'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.strokeStyle = '#ffd98a'; for (const [w, k] of [[26, .1], [14, .16], [6, .3], [2, .9]]) { g.lineWidth = w; g.globalAlpha = k * a; g.stroke(); } g.restore(); };
const chart = (C, g, x, y, more) => Sky.swallow(g, { ...sight(C, x, y), born: soft(clamp(C.t / .75)), fall: -1, ...more }), night = (C, g) => { g.fillStyle = '#0b1526'; g.fillRect(0, 0, C.w, C.h); };
/* 沿着边逆时针跑的光 */
function rim(C, g) { const [line, ...c] = C.W.rim; g.lineWidth = 1.5; g.strokeStyle = line; g.stroke(C.track); g.lineWidth = 5; const a = g.createConicGradient(-(C.t + 1) * 1.43 % TAU, C.w / 2, C.h / 2); [0, .035, .07, .16, .42].forEach((p, i) => a.addColorStop(p, c[i])); a.addColorStop(1, c[0]); g.strokeStyle = a; g.stroke(C.track); }
/* 投影：画在星图上，不用浏览器的阴影 */
const soot = rgb => sheet(64, 64, g => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const q = Math.max(0, 1 - ramp(Math.hypot(Math.max(Math.abs(x - 31.5) - 17, 0), Math.max(Math.abs(y - 31.5) - 19, 0)), 0, 13)); g.fillStyle = `rgba(${rgb},${(q * q * (3 - 2 * q)).toFixed(3)})`; g.fillRect(x, y, 1, 1); } });
function shade(C, g) { const { ry, z, up } = C.spring, w = C.w * 1.3, h = C.h * 1.22, a = g.globalAlpha; g.globalAlpha = a * (.5 - z * .16) * (1 - clamp(up / 80)); g.drawImage(C.soot, C.x - (w - C.w) / 2 - ry, C.y - (h - C.h) / 2 + 40 - z * 5, w, h); g.globalAlpha = a; }

const cards = $$('.card').map(el => {
  const C = { el, k: el.dataset.k, face: $('.face', el), slab: $('.slab', el), edge: $('.edge', el), stage: $('.stage', el), txt: $('.txt', el), link: $('.to', el), cap: $('.key b', el), say: $('.txt p', el), spring: { rx: 34, ry: -10, z: 0, up: 90 }, vel: { rx: 0, ry: 0, z: 0, up: 0 }, press: null, over: null, net: null, downAt: 0, t: 0, fall: -1, done: false, ready: false, x: 0, y: 0, w: 1, h: 1 };
  C.words = C.say.innerHTML; C.g = C.stage.getContext('2d'); C.W = WORLDS[C.k](C); C.soot = soot(C.W.shade); const at = e => { const b = el.getBoundingClientRect(); return { x: clamp((e.clientX - b.left) / b.width * 2 - 1, -1, 1), y: clamp((e.clientY - b.top) / b.height * 2 - 1, -1, 1) }; };
  el.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.src,.get')) return; C.press = at(e); C.downAt = performance.now(); C.net = probe(C); }); el.addEventListener('pointermove', e => { if (C.press) C.press = at(e); else if (e.pointerType === 'mouse') C.over = at(e); }); el.addEventListener('pointerleave', () => { C.over = C.press = null; });
  el.addEventListener('contextmenu', e => { if (e.pointerType !== 'mouse') e.preventDefault(); }); // 手机上按住卡片是要看它倾斜，别弹出链接菜单
  C.link.addEventListener('click', e => { const held = C.downAt && performance.now() - C.downAt > 550; C.downAt = 0; if (held) { e.preventDefault(); return; } /* 按住松手弹回，轻点才进 */ if (e.ctrlKey || e.metaKey || e.shiftKey || quiet || !C.ready) return; e.preventDefault(); enter(C); });
  el.addEventListener('click', e => { if (!e.target.closest('a')) C.link.click(); }); return C;
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { for (const C of cards) C.press = null; }, { passive: true });
/* 按下就先取项目页，连同它开头要用的图、样式和脚本：取到了，进去时已在缓存里；取不到，就不把人带去错误页 */
const probe = C => fetch(C.link.href).then(async r => {
  if (!r.ok) return false; if (!C.ahead) { C.ahead = true; for (const e of new DOMParser().parseFromString(await r.text(), 'text/html').querySelectorAll('link[rel=stylesheet],link[rel=preload],script[src]')) { if (e.media && !matchMedia(e.media).matches) continue; const l = document.createElement('link'); l.rel = 'prefetch'; l.href = new URL(e.getAttribute('href') || e.getAttribute('src'), C.link.href).href; document.head.append(l); } } return true;
}, () => false);

function measure() {
  vw = innerWidth; vh = innerHeight; const d = dprOf([2.5, 2, 1.5][level]);
  for (const C of cards) {
    const b = C.el.getBoundingClientRect(), [t, r, m, l] = C.W.pad(); C.left = b.left + scrollX; C.top = b.top + scrollY; C.w = C.el.clientWidth; C.h = C.el.clientHeight; C.a = C.w / C.h; C.wide = C.a > 1.35 || C.k === 'hole' && C.a > 1; C.x = C.left - scrollX; C.y = C.top - scrollY; C.over0 = t;
    C.stage.style.cssText = `left:${-l}px;top:${-t}px;width:${C.w + l + r}px;height:${C.h + t + m}px`; C.stage.width = Math.round((C.w + l + r) * d); C.stage.height = Math.round((C.h + t + m) * d); C.g.setTransform(d, 0, 0, d, l * d, t * d); C.clear = [-l, -t, C.w + l + r, C.h + t + m]; C.plate = new Path2D(); C.plate.roundRect(0, 0, C.w, C.h, 30); C.track = new Path2D(); C.track.roundRect(1, 1, C.w - 2, C.h - 2, 29); C.W.size();
  }
  sign.size(); tabs.place();
}

/* 弹簧：按哪个角哪个角沉下去；滑动页面时跟着前后倾 */
let lean = 0, leanV = 0;
function drawSlab(C, dt) {
  const { spring, vel, press, over } = C, to = press ? { rx: -press.y * 9, ry: press.x * 11, z: 1, up: 0 } : over ? { rx: -over.y * 6, ry: over.x * 8, z: 0, up: 0 } : { rx: -look.y * 5.5, ry: look.x * 8, z: 0, up: 0 }; if (C.going) Object.assign(to, { rx: 0, ry: 0, z: 1, up: 0 }); if (!C.t) Object.assign(to, { rx: 34, ry: -10, up: 90 });
  for (const k in spring) { const K = k === 'z' ? 420 : 150, F = k === 'z' ? 26 : 13; for (let i = 0; i < 2; i++) { vel[k] += (to[k] - spring[k]) * K * dt / 2 - vel[k] * F * dt / 2; spring[k] += vel[k] * dt / 2; } }
  const { ry, z, up } = spring, rx = spring.rx + (C.going ? 0 : lean), now = [rx, ry, z * 9, up].map(v => v.toFixed(2)).join(); if (now === C.was) return; C.was = now; C.slab.style.transform = `perspective(1000px) translateY(${(z * 7 + up).toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`; C.edge.style.transform = `translate(${(ry * -.42).toFixed(2)}px,${(11.5 - z * 7.5 + rx * .42).toFixed(2)}px)`; C.cap.style.transform = `translateY(${(z * 4).toFixed(2)}px)`;
}
const wake = C => { C.boot ??= C.W.boot().then(() => { C.ready = true; C.el.classList.add('live'); }, e => { console.warn(C.k + ' 用静态图：', e); C.fail = true; }); };
function drawCard(C, dt) {
  const seen = (Math.min(vh, C.y + C.h) - Math.max(0, C.y)) / Math.min(C.h, vh); if (!C.t && seen < .12) { if (C.k !== 'phone' || !C.g.blank) { C.g.clearRect(...C.clear); C.g.save(); C.g.clip(C.plate); night(C, C.g); C.g.restore(); rim(C, C.g); } return; }
  C.t += dt; if (C.fall >= 0) C.fall += dt; else if (C.t > .95 && seen > .42 && (C.ready || C.fail || C.t > 5)) { C.fall = 0; C.plain = !C.ready && C.k !== 'hole'; C.el.classList.add('open'); }
  if (!C.told && C.fall > C.W.wait) { C.told = true; C.el.classList.add('told'); setTimeout(() => C.el.classList.add('in'), 1300); }
  const g = C.g; g.clearRect(...C.clear); if (!C.plain && (C.ready || C.k === 'hole')) return C.W.paint(g, dt);
  g.save(); g.clip(C.plate); g.globalAlpha = 1 - ramp(C.fall, .5, 1.3); night(C, g); g.globalAlpha = 1; chart(C, g, .5, .4, { dim: 1 - ramp(C.fall, 0, 1) }); g.restore(); rim(C, g); if (C.ready && C.fall > 1.3) { C.plain = false; C.fall = 9; } // 图没取到就露出静态封面；晚到了再换成活的
}

/* ================= 点开：铺满屏幕，再进项目 ================= */
const dive = $('.dive'), deep = $('canvas', dive), dg = deep.getContext('2d');
/* 从卡片大小长到整屏的底板 */
function sheetOf(g, D, e, color) { const b = D.b, d = dprOf(level ? 1.5 : 2), W = Math.round(vw * d), H = Math.round(vh * d); if (deep.width !== W || deep.height !== H) { deep.width = W; deep.height = H; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, vw, vh); D.box = [b.left * (1 - e), b.top * (1 - e), mix(b.right, vw, e), mix(b.bottom, vh, e), 30 * (1 - e)]; const [l, t, r, m, q] = D.box; g.fillStyle = color; g.beginPath(); g.roundRect(l, t, r - l, m - t, q); g.fill(); }
function drawDive(dt) { D.t = clamp(D.t + dt * D.v); if (D.gone) D.wait += dt; D.C.W.dive(dg, dt, D); if (D.gone) return; if (D.t >= 1 && D.v > 0) go(); else if (D.t <= 0 && D.v < 0) land(); }
function enter(C) {
  if (D || C.going) return; C.going = true; C.net ??= probe(C); navigator.vibrate?.(12); C.told = true; C.el.classList.add('open', 'told', 'in', 'gone'); C.W.leaving?.();
  setTimeout(() => { D = { C, t: 0, v: 1 / C.W.time, b: C.face.getBoundingClientRect() }; C.W.dive0?.(D); drawDive(0); dive.className = 'dive on k-' + C.k; C.el.style.visibility = 'hidden'; }, C.k === 'hole' ? 200 : 130);
}
function go() {
  const d = D, C = d.C; d.gone = true; d.wait = 0; Promise.race([C.net ??= probe(C), new Promise(f => setTimeout(f, 6000, true))]).then(ok => {
    if (D !== d || !d.gone) return; if (ok) { C.W.pass?.(); location.href = C.link.href; d.back = setTimeout(leave, 8000); return; } leave(); C.say.textContent = '项目页没连上，联网后再点一次。'; setTimeout(() => { C.say.innerHTML = C.words; }, 6000);
  });
}
function leave() { if (!D) return; clearTimeout(D.back); D.C.W.back?.(D); D.v = -1 / D.C.W.time; D.gone = false; } // 从项目返回：倒着缩回卡片
function land() { const C = D.C; C.fall = Math.max(C.fall, 9); C.W.land?.(); D = null; /* 开场没放完就点进去的，回来直接是放完的样子 */ dive.className = 'dive'; C.el.style.visibility = ''; C.going = false; C.net = null; C.el.classList.remove('gone'); }
addEventListener('pageshow', e => { if (e.persisted) leave(); });
for (const t of ['pageswap', 'pagereveal']) addEventListener(t, e => { for (const k of ['ready', 'finished', 'updateCallbackDone']) e.viewTransition?.[k].catch(() => {}); }); // 另一头不支持过渡时，安静地直接换页

/* ================= 页头：名字和头像都是星座 ================= */
const sign = (() => {
  const cv = $('.sign'), g = cv.getContext('2d'), top = $('.top'), h1 = $('h1', top), me = $('.me'), PAD = 26, WORD = 'kslkey18-alt', FACE = ['11011', '10101', '11011', '11111', '10101']; let w = 1, h = 1, t = quiet ? 99 : 0, stars = [], ties = [], ring = null, span = 1, odd = 0;
  /* 每个字母：占多宽、星星在哪里、怎么连。纵向 0 是高个字母的顶，1.6 是底线 */
  const GLYPH = { k: [1.12, [[0, 0], [0, 1.12], [0, 1.6], [.76, .62], [.3, .95], [.82, 1.6]], [[0, 1], [1, 2], [3, 4], [4, 1], [4, 5]]], s: [1.06, [[.74, .72], [.4, .6], [.06, .84], [.7, 1.3], [.36, 1.6], [0, 1.44]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]], l: [.4, [[0, 0], [0, 1.6]], [[0, 1]]], e: [1.1, [[.05, 1.08], [.8, 1.08], [.66, .72], [.38, .6], [.1, .78], [.08, 1.4], [.4, 1.6], [.76, 1.44]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 5], [5, 6], [6, 7]]], y: [1.08, [[0, .62], [.4, 1.52], [.8, .62], [.14, 2.06]], [[0, 1], [2, 1], [1, 3]]], 1: [.74, [[0, .36], [.36, 0], [.36, 1.6]], [[0, 1], [1, 2]]], 8: [1.14, [[.42, 0], [.78, .36], [.42, .72], [.06, .36], [.84, 1.16], [.42, 1.6], [0, 1.16]], [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 6], [6, 2]]], '-': [.84, [[0, 1.08], [.52, 1.08]], [[0, 1]]], a: [1.12, [[.78, .62], [.78, .92], [.78, 1.36], [.78, 1.6], [.4, .6], [.02, 1.12], [.38, 1.6]], [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [5, 6], [6, 2]]], t: [.7, [[.26, .16], [.26, .62], [.26, 1.42], [.62, 1.6], [0, .62], [.6, .62]], [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]]] };
  const star = (x, y, r, d) => stars.push({ x, y, r, d, fx: rnd(-90, 90), fy: rnd(-70, 70), p: rnd(0, TAU) }) - 1;
  function size() {
    w = top.clientWidth + PAD * 2; h = top.clientHeight + 10; cv.style.cssText = `left:${-PAD}px;top:0;width:${w}px;height:${h}px`; const d = dprOf(3); cv.width = Math.round(w * d); cv.height = Math.round(h * d); g.setTransform(d, 0, 0, d, PAD * d, 0); stars = []; ties = [];
    const all = [...WORD].reduce((v, c) => v + GLYPH[c][0], 0) - .36, u = Math.min((h1.clientWidth - 8) / all, (h1.clientHeight - 8) / 2.06), y0 = h1.offsetTop + (h1.clientHeight - 2.06 * u) / 2; let x = h1.offsetLeft + 3; span = h1.offsetLeft + all * u; for (const c of WORD) { const [a, P, E] = GLYPH[c], n = stars.length; for (const [i, j] of P) star(x + i * u, y0 + j * u, u * .125, .25 + x / span * .75 + rnd(0, .2)); for (const [i, j] of E) ties.push([n + i, n + j]); x += a * u; }
    const m = me.clientWidth, cx = me.offsetLeft + m / 2, cy = me.offsetTop + m / 2, q = m * .124, id = {}; ring = { x: cx, y: cy, r: m * .47 }; FACE.forEach((l, j) => [...l].forEach((v, i) => { if (+v) id[i + ',' + j] = star(cx + (i - 2) * q, cy + (j - 2) * q, m * .058, rnd(0, .5)); })); for (const k in id) { const [i, j] = k.split(',').map(Number); for (const o of [`${i + 1},${j}`, `${i},${j + 1}`]) if (id[o] !== undefined) ties.push([id[k], id[o]]); }
    if (quiet) draw(0);
  }
  function draw(dt) {
    t += dt; const ox = quiet ? 0 : look.x * 3, oy = quiet ? 0 : look.y * 2, beat = t < 3 ? -1 : (t - 3) % 6.5, wx = -60 + beat * 420, X = top.getBoundingClientRect(), glow = (x, y) => { let v = beat < 0 ? 0 : Math.exp(-(((x - wx) / 46) ** 2)); for (const p of sky?.waves || []) { const d = Math.hypot(x + X.left - p.x, y + X.top - p.y), z = (d - p.t * 540) / 60; v += Math.exp(-z * z - p.t); } return Math.min(1, v); };
    g.clearRect(-PAD, 0, w, h); g.save(); g.translate(ox, oy); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; const P = stars.map(s => { const u = clamp((t - s.d) / .8), e = 1 - (1 - u) ** 3; return [s.x + s.fx * (1 - e), s.y + s.fy * (1 - e), u, glow(s.x, s.y)]; });
    for (let n = 1; n < 6; n++) { let any = false; g.beginPath(); for (const [a, b] of ties) { const u = clamp((t - Math.max(stars[a].d, stars[b].d) - .7) / .35); if (!u) continue; const l = 1 + Math.round((P[a][3] + P[b][3]) * 2); if (l !== n) continue; any = true; g.moveTo(P[a][0], P[a][1]); g.lineTo(mix(P[a][0], P[b][0], u), mix(P[a][1], P[b][1], u)); } if (!any) continue; for (const [lw, a, c] of [[7, .07 + .05 * n, '#eebf66'], [3.6, .14 + .05 * n, '#eebf66'], [1.9, .86 + .03 * n, n > 2 ? '#fff6dc' : '#f3dca0']]) { g.strokeStyle = c; g.lineWidth = lw; g.globalAlpha = Math.min(1, a); g.stroke(); } }
    P.forEach(([x, y, u, v], i) => { const s = stars[i], r = s.r * (1.5 + .9 * v), f = s.r * (1.9 + 2.6 * v) * (1 + .22 * Math.sin(t * 1.9 + s.p)); g.globalAlpha = u; g.drawImage(Sky.DOT[2], x - r, y - r, 2 * r, 2 * r); g.globalAlpha = u * (.5 + .5 * v); g.drawImage(Sky.FLARE, x - f, y - f, 2 * f, 2 * f); });
    const q = soft(ramp(t, .2, 1.3)), { x, y, r } = ring, a0 = t * .06 + look.x * .4; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * q); g.strokeStyle = '#e6cb8c'; g.lineWidth = 1.2; g.globalAlpha = .75; g.stroke(); g.beginPath(); for (let n = 0; n < 24 * q; n++) { const f = a0 + n / 24 * TAU, l = n % 6 ? 3 : 6.5; g.moveTo(x + Math.cos(f) * (r - 1), y + Math.sin(f) * (r - 1)); g.lineTo(x + Math.cos(f) * (r - 1 - l), y + Math.sin(f) * (r - 1 - l)); } g.globalAlpha = .6; g.stroke(); const f = -t * .42 - 1; g.globalAlpha = q; g.drawImage(Sky.FLARE, x + Math.cos(f) * r - 9, y + Math.sin(f) * r - 9, 18, 18); g.restore();
  }
  return { size, frame(dt) { if (scrollY < h + 20 && ((odd ^= 1) || t < 3)) draw(t < 3 ? dt : dt * 2); }, get box() { const b = h1.getBoundingClientRect(); return { left: b.left, top: b.top - 80, right: b.right, bottom: b.bottom + 34, soft: true }; } };
})();

/* ================= 分区栏、分享 ================= */
const tabs = (() => {
  const links = $$('.tabs a'), puck = $('.puck'), parts = links.map(a => $(a.hash)); let cur = -1; const place = () => { const a = links[Math.max(cur, 0)]; puck.style.setProperty('--x', a.offsetLeft + 'px'); puck.style.setProperty('--w', a.offsetWidth + 'px'); };
  return { place, frame() { let k = 0; parts.forEach((p, i) => { if (p.offsetTop - scrollY < vh * .5) k = i; }); if (k === cur) return; cur = k; links.forEach((a, i) => { a.classList.toggle('cur', i === k); i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); place(); } };
})();
const toast = $('.toast'); let tt = 0; const tell = s => { toast.textContent = s; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2200); };
$('.share').addEventListener('click', async () => { const url = location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); tell('链接复制好了，去粘贴吧'); } } catch (e) { if (e.name !== 'AbortError') tell('没能分享，长按地址栏复制链接'); } });

/* ================= 星图和主循环 ================= */
const near = C => C.y - C.over0 < vh + 40 && C.y + C.h > -60, box = C => ({ left: C.x, top: C.y, right: C.x + C.w, bottom: C.y + C.h });
const sky = Sky.make($('.field'), {
  under: g => { for (const C of cards) if (near(C) && C.t) shade(C, g); }, over: (g, a) => { for (const C of cards) if (near(C) && C.t && a > .01) C.W.sky?.(g, a); },
  hide: () => sky.deep > .01 ? [] : [...cards.filter(near).flatMap(C => [box(C), ...(C.k === 'tower' || C.k === 'valley' ? [{ left: C.x + C.w * (C.k === 'tower' ? .16 : 0), right: C.x + C.w * (C.k === 'tower' ? .84 : 1), top: C.y - (C.k === 'tower' ? 140 : 90), bottom: C.y, soft: true }] : [])]), sign.box],
  busy() {}, name: $('.name'), run: $('.run'), still: quiet, deep(on) { $('main').style.transformOrigin = `50% ${scrollY + vh / 2}px`; root.classList.toggle('deep', on); },
});
let last = performance.now(), avg = 16, calm = 0, beat = 0, y0 = scrollY;
function tick(ms) {
  requestAnimationFrame(tick); const raw = ms - last, dt = clamp(raw / 1000, 0, .05); last = ms; if (dt <= 0) return;
  if (raw < 250) { avg += (raw - avg) * .04; if (++calm > 90 && avg > 25 && level < 2) { level++; calm = 0; avg = 16; sky.coarse(); measure(); } } if (ms - look.at > 2600) look.to = [.7 * Math.sin(ms / 1700), .55 * Math.sin(ms / 2300 + 1)];
  const k = follow(dt, 6), y = scrollY; look.x = mix(look.x, look.to[0], k); look.y = mix(look.y, look.to[1], k); leanV += (clamp((y - y0) / dt * .004, -9, 9) - lean) * 130 * dt - leanV * Math.min(1, 13 * dt); lean += leanV * dt; y0 = y;
  for (const C of cards) { C.x = C.left - scrollX; C.y = C.top - y; if (near(C)) drawSlab(C, dt); }
  beat += dt; if (beat < .01) return; const step = beat; beat = 0; const free = !sky.alone, hole = cards[0], going = hole.going; // 星图铺满时卡片藏着，都歇着，松手从原处接着动
  if (free && !(D && D.t > .5)) { for (const C of cards) { if (C.y < vh * 1.9 && (C.k === 'hole' || hole.ready || hole.fail || ms > 4000)) wake(C); if (near(C) && D?.C !== C) drawCard(C, step); } sign.frame(step); }
  if (D) drawDive(step); if (!D || D.t < .5) sky.frame(step, look, ...(hole.W.heart), going, y, cards.some(C => near(C) && C.W.busy?.())); tabs.frame();
}
/* 不要动效时每样只画一张；量完尺寸画布会清空，得跟着重画 */
function paint() { sky.still(); tabs.frame(); for (const C of cards) { C.x = C.left - scrollX; C.y = C.top - scrollY; if (C.y < vh * 2) wake(C); if (C.ready && !C.shown) { C.shown = true; C.g.clearRect(...C.clear); C.W.still(C.g); } else if (!C.ready) rim(C, C.g); } }
const fresh = () => { measure(); sky.size(); if (quiet) { for (const C of cards) C.shown = false; paint(); } };
new ResizeObserver(fresh).observe($('main')); addEventListener('resize', fresh); measure(); sky.size(); root.classList.add('ok');
if (quiet) { for (const C of cards) { Object.assign(C.spring, { rx: 0, ry: 0, up: 0 }); C.t = 1; C.told = true; C.el.classList.add('open', 'told', 'in'); drawSlab(C, 0); C.slab.style.transform = 'none'; } paint(); addEventListener('scroll', paint, { passive: true }); for (const C of cards) { const w = C.W.boot; C.W.boot = () => w().then(() => setTimeout(paint, 0)); } paint(); return; }
sky.frame(.001, look, 0, 0, false, scrollY); requestAnimationFrame(tick);
})();
