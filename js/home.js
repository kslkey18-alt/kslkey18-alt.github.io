/* 一条滚动轴带动四段，每段只在看得见时才算、才画。
   长度单位是「一屏」（L）；每段里的进度从这一段刚钉住时算起 */
(() => {
const root = document.documentElement; if (!root.classList.contains('js')) return;
const $ = (q, e = document) => e.querySelector(q), D = window.HOME;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ramp = (x, a, b) => clamp((x - a) / (b - a)), soft = x => x * x * (3 - 2 * x), mix = (a, b, t) => a + (b - a) * t, follow = (dt, k) => 1 - Math.exp(-dt * k);
const on = (e, v) => { if (e.classList.contains('on') !== !!v) e.classList.toggle('on'); };
const hole = $('#hole'), tower = $('#tower'), table = $('#table'), app = $('#app'), foot = $('footer');
let L = 1, W = 1, at = {}, y = scrollY, still = 0, last = performance.now();
const local = k => (y - at[k]) / L;

/* ---------- 黑洞：实时追光，滚动先靠近、再自由落体 ---------- */
const hp = $('.pin', hole), hc = $('canvas', hp), ring = $('.ring', hp), say1 = $('.hi', hp), say2 = $('.in', hp), hint = $('.hint', hp);
const LEVELS = [[.22e6, 26e3], [.36e6, 45e3], [.6e6, 80e3], [.95e6, 140e3], [1.5e6, 240e3], [2.4e6, 420e3]];
const Q = { lv: Math.min(innerWidth, innerHeight) < 600 && !(navigator.hardwareConcurrency >= 8 && navigator.deviceMemory >= 8) ? 2 : 3, gaps: [], good: 0 }, SPIN = .9, NEAR = 14, END = 1.5;
let R = null, live = false, booting = false, path = null, clock = 300, turn = .6, spin = 0, hw = 0, hh = 0, odd = false;
async function bootHole() {
  if (booting) return; booting = true;
  try {
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = $('link[data-hole]')?.href || 'js/hole.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    const { Fall, Renderer } = Hole, gl = hc.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) return;
    path = []; for (let s = Fall.start(SPIN, NEAR, 80 * Math.PI / 180); ; Fall.step(s, .02 * s.r)) { path.push({ ...s }); if (s.r < END) break; }
    R = await new Renderer(gl).ready(); live = true;
  } catch (e) { console.warn('黑洞改用静态图：', e); }
}
hc.addEventListener('webglcontextlost', e => { e.preventDefault(); live = false; R = null; hole.classList.remove('live'); });
hc.addEventListener('webglcontextrestored', () => { booting = false; hw = 0; });
function fallAt(r) { let a = 0, b = path.length - 1; while (b - a > 1) { const m = a + b >> 1; path[m].r > r ? a = m : b = m; } const p = path[a], q = path[b], t = ramp(r, p.r, q.r), o = {}; for (const k in p) o[k] = mix(p[k], q[k], p.r === q.r ? 0 : t); return o; }
function holeView(s) {
  const { Kerr, Fall, makeView } = Hole, aspect = hc.clientWidth / hc.clientHeight, wide = aspect > 1, k = soft(ramp(s, 0, .5)), q = ramp(s, .5, 1.34), C = { a: SPIN, th: 80 * Math.PI / 180, roll: -.42 };
  let phi = turn, time = clock;
  if (q <= 0) { C.r = 30 * (NEAR / 30) ** k; C.half = mix(wide ? .52 : .36, .62, k); phi += Kerr.gphi(C.r, SPIN); time += C.r + 2 * Math.log(C.r); }
  else { const p = fallAt(NEAR * (END / NEAR) ** q); C.r = p.r; C.th = p.th; C.k = Fall.frame(p)[1]; C.half = mix(.62, 1.05, soft(q)); phi += Kerr.gphi(NEAR, SPIN) + p.phi; time += NEAR + 2 * Math.log(NEAR) + p.T; }
  const c = 1 - soft(ramp(s, .15, 1)), fx = wide ? C.half * aspect : C.half, fy = wide ? C.half : C.half / aspect; C.ox = (wide ? -.36 * fx * c : 0) + (wide ? .3 : .11) * C.half * (1 - c); C.oy = (wide ? .02 : .13) * fy * c + .035 * fy * (1 - c); // 自旋会把影子拖偏一点，掉到底时挪正
  return Object.assign(makeView(C, aspect), { phi, time, spots: new Array(16).fill(0), temp: 4500, gain: 5.6, shift: 1, seen: 1, stars: .6, grid: 0, bloom: .12, expo: 1 - .42 * Math.sin(Math.PI * ramp(s, .4, 1.36)), scope: 0, fade: 1, sigma: 1 });
}
function holeSize() {
  const w = hc.clientWidth || 1, h = hc.clientHeight || 1, d = Math.min(devicePixelRatio || 1, 2.5), k = Math.min(1, Math.sqrt(LEVELS[Q.lv][0] / (w * h * d * d))), a = Math.max(32, Math.round(w * d * k)), b = Math.max(32, Math.round(h * d * k));
  if (a !== hw || b !== hh) { hw = hc.width = a; hh = hc.height = b; R.resize(a, b); }
}
function quality(gap) { // 看帧间隔升降档，和《指尖黑洞》同一套
  if (gap > 400) { Q.gaps.length = 0; return; } Q.gaps.push(gap); if (Q.gaps.length < 24) return;
  const m = Q.gaps.sort((a, b) => a - b)[12]; Q.gaps.length = 0;
  if (m > 25 && Q.lv > 0) { Q.lv -= m > 50 && Q.lv > 1 ? 2 : 1; Q.top = Q.lv; Q.good = 0; } else if (m < 18.5 && Q.lv < (Q.top ?? 5) && ++Q.good > 1) { Q.good = 0; Q.lv++; }
}
function drawHole(dt, gap) {
  const s = y / L; if (s > at.tower / L + .4) return;
  on(say1, s < .3); on(hint, s < .05); on(say2, s > 1.12 && s < 1.46);
  if (!booting && s < 1.6) bootHole(); if (!live) return;
  if (!drag && Math.abs(spin) > .002) { turn += spin * dt; spin *= Math.exp(-dt * 2.6); }
  clock += 6 * dt; odd = !odd; if (still > 8 && !drag && Math.abs(spin) < .002 && odd) return; // 停着看久了就隔帧画，省电
  if (still < 1 || Q.gaps.length) quality(gap); holeSize(); R.frame(holeView(s), LEVELS[Q.lv][1]);
  if (!hole.classList.contains('live')) hole.classList.add('live');
}
let drag = null; // 横着拖，绕着黑洞转
hp.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a')) return; drag = { x: e.clientX, t: e.timeStamp }; spin = 0; if (e.pointerType === 'mouse') hp.setPointerCapture(e.pointerId); });
hp.addEventListener('pointermove', e => { if (!drag) return; const d = (drag.x - e.clientX) / W * 2.6, t = Math.max(e.timeStamp - drag.t, 1); turn += d; spin = clamp(mix(spin, d / t * 1000, .5), -4, 4); drag = { x: e.clientX, t: e.timeStamp }; still = 0; });
for (const t of ['pointerup', 'pointercancel']) hp.addEventListener(t, () => { drag = null; });

/* ---------- 立木：从黑洞中心打开，滚一点搭一点 ---------- */
const tp = $('.pin', tower), tc = $('canvas', tp), tx = tc.getContext('2d'), done = $('.done', tp), num = $('.count b', tp), step = $('.count span', tp), say3 = $('.say', tp), N = D.count.length;
const blobs = [], maps = new Map(), busy = new Set(); let shown = 0, drawn = '', loading = false;
async function bootTower() {
  if (loading) return; loading = true; done.loading = 'eager'; done.decode().catch(() => {}); const name = (i, x) => `img/t/${String(i).padStart(3, '0')}.${x}`, test = new Image(); test.src = name(0, 'avif');
  const avif = await test.decode().then(() => true, () => false), list = []; for (const g of [24, 12, 6, 3, 1]) for (let i = 0; i < N; i += g) if ((avif || i % 3 === 0) && !list.includes(i)) list.push(i);
  let k = 0; const lane = async () => { while (k < list.length) { const i = list[k++]; try { const r = await fetch(name(i, avif ? 'avif' : 'webp')); if (r.ok) { blobs[i] = await r.blob(); if (i % 12 === 0) want(i); } } catch { /* 少一帧，用旁边的顶上 */ } } }; await Promise.all(Array.from({ length: 6 }, lane));
}
function want(i) { if (!blobs[i] || maps.has(i) || busy.has(i)) return; busy.add(i); createImageBitmap(blobs[i]).then(b => { maps.set(i, b); drawn = ''; }, () => {}).finally(() => busy.delete(i)); }
function near(i) { for (let d = 0; d < N; d++) { if (maps.has(i - d)) return i - d; if (maps.has(i + d)) return i + d; } return -1; }
function drawTower(dt) {
  const s = local('tower'); if (s > -1.6 || y > L * .1 || performance.now() > 6000) bootTower(); on(tower, s > 0); if (s <= 0 || s > 3.8) { ring.style.opacity = 0; if (s <= 0) { tp.style.clipPath = ''; on(say3, false); } return; }
  const k = ramp(s, 0, .27), full = Math.hypot(W, L) / 2, r = full * k ** 1.7; tp.style.clipPath = k < 1 ? `circle(${r.toFixed(1)}px at 50% 50%)` : ''; ring.style.opacity = k < 1 ? 1 : 0; if (k < 1) ring.style.transform = `scale(${(r / 84).toFixed(4)})`;
  let to = ramp(s, .24, 2.22) * (N - 1); if (still > .15) to = Math.round(to); shown = Math.abs(to - shown) < .01 ? to : mix(shown, to, follow(dt, 13));
  const a = Math.min(Math.floor(shown), N - 1), t = shown - a, b = Math.min(a + 1, N - 1), c = Math.round(shown);
  for (let d = 0; d < 6; d++) { want(c + d); want(c - d); } for (const [i, m] of maps) if (i % 12 && Math.abs(i - c) > 8) { m.close(); maps.delete(i); }
  const A = near(a), key = A + '/' + (A === a && maps.has(b) ? t.toFixed(2) : 0);
  if (A >= 0 && key !== drawn) { drawn = key; tx.globalAlpha = 1; tx.drawImage(maps.get(A), 0, 0, 864, 1080); if (A === a && t > .01 && maps.has(b)) { tx.globalAlpha = t; tx.drawImage(maps.get(b), 0, 0, 864, 1080); } }
  const n = Math.round(mix(D.count[a], D.count[b], t)).toLocaleString('en-US'), w = D.stage.findLast(e => e[0] <= c)[1]; if (num.textContent !== n) num.textContent = n; if (step.textContent !== w) step.textContent = w;
  on(done, shown > N - 1.02); on(say3, shown > N - 5);
}

/* ---------- 元素周期表：118 块标本的墙，镜头跟着焦点走 ---------- */
const bp = $('.pin', table), bc = $('canvas', bp), bx = bc.getContext('2d'), say4 = $('.say', bp), card = $('.card', bp);
const SW = 198, SH = 303, UNIT = 150, COLOR = { ak: '#c73a27', ae: '#e8912a', tm: '#0f7480', pt: '#336f94', ml: '#f0bf32', nm: '#2450b4', hl: '#7245ad', ng: '#25272e', la: '#b5405a', ac: '#84304a', uk: '#5f666e' };
const tiles = D.el.map((e, i) => ({ i, c: e[2], r: e[3] + (e[3] > 7 ? .27 : 0) })); tiles.push({ i: 118, c: 3, r: 6, pad: 1 }, { i: 119, c: 3, r: 7, pad: 1 }); tiles.sort((a, b) => a.r - b.r || a.c - b.c);
const STOPS = ['H', 'Ra', 'Ti', 'W', 'Fe', 'Cu', 'Au', 'Hg', 'C', 'Bi', 'S', 'I', 'Ne'].map(s => tiles.find(t => !t.pad && D.el[t.i][0] === s));
const F = { x: STOPS[0].c, y: STOPS[0].r }, cam = { x: 9.5, y: 5, u: 20, ax: 0, ay: 0 }; let mips = null, wall = {}, pick = null, waves = [], shownEl = -1, wallOn = false, shade = null;
async function bootTable() {
  if (wallOn) return; wallOn = true; const load = async x => { const i = new Image(); i.src = `img/elements.${x}?v=2`; await i.decode(); return i; };
  try { const img = await load('avif').catch(() => load('webp')), half = (s, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, w, h); return c; }, w = SW * 12, h = SH * 10, a = half(img, w, h), b = half(a, w / 2, h / 2); mips = [a, b, half(b, w / 4, h / 4)]; } catch (e) { console.warn('标本图没加载出来', e); }
  shade = document.createElement('canvas'); shade.width = shade.height = 128; const g = shade.getContext('2d'); g.filter = 'blur(9px)'; g.fillStyle = '#17181a'; g.fillRect(26, 26, 76, 76);
}
function wallSize() {
  const w = bc.clientWidth, h = bc.clientHeight, d = Math.min(devicePixelRatio || 1, 2.5), safe = hint.offsetTop + 92, /* 地址栏露出时的可见高度，不随它收放而变 */ wide = w > h; if (bc.width !== Math.round(w * d)) bc.width = Math.round(w * d); if (bc.height !== Math.round(h * d)) bc.height = Math.round(h * d);
  const u0 = wide ? Math.min(w * .92 / 18.6, (h - 96) / 10.2) : (w - 16) / 18.4, u1 = wide ? clamp(h / 7.1, 62, 190) : w / 5.1, top = 64, bottom = wide ? 24 : 196;
  wall = { w, h, d, wide, u0, u1, us: wide ? u0 : w / 8.4, y0: wide ? 76 + u0 * 4.95 + (h - 76 - u0 * 10.2) / 2 : safe * .56, ys: wide ? 0 : safe * .62, y1: (top + safe - bottom) / 2, rows: (safe - top - bottom) / u1 / 2, cols: w / u1 / 2 };
  if (wide) { say4.style.left = w / 2 - 6.9 * u0 + 'px'; say4.style.top = wall.y0 - 4.6 * u0 + 'px'; say4.style.maxWidth = 9 * u0 + 'px'; } else say4.style.left = say4.style.top = say4.style.maxWidth = '';
}
function showCard(i) {
  if (i === shownEl) return; shownEl = i; const e = D.el[i], [b, s, p] = card.children; b.textContent = e[0]; s.textContent = `${e[1]}　${i + 1} 号`; p.textContent = e[5]; card.style.backgroundColor = COLOR[e[4]]; card.classList.toggle('dark', e[4] === 'ae' || e[4] === 'ml'); card.classList.remove('new'); void card.offsetWidth; card.classList.add('new');
}
function drawTable(dt, now) {
  const s = local('table'); if (s > -2.4) bootTable(); if (s < -1.02 || s > 3.5 || !wall.w) return;
  const enter = ramp(s, -.85, .02), z1 = soft(ramp(s, .1, .34)), z2 = soft(ramp(s, 2.06, 2.3)), z = z1 * (1 - z2), p = ramp(s, .36, 2.02) * (STOPS.length - 1), i = Math.min(Math.floor(p), STOPS.length - 2), f = soft(ramp(p - i, .22, .78)), A = STOPS[i], B = STOPS[i + 1];
  if (pick && Math.abs(y - pick.y) > 70) pick = null; const goal = pick ? pick.t : { c: mix(A.c, B.c, f), r: mix(A.r, B.r, f) }, k = follow(dt, 11); F.x = mix(F.x, goal.c, k); F.y = mix(F.y, goal.r, k);
  const span = (v, lo, hi, half) => hi - lo < 2 * half ? (lo + hi) / 2 : clamp(v, lo + half, hi - half), { w, h, d, wide, u1 } = wall, end = wide || s > 1.2, ua = end ? wall.u0 : wall.us, ya = end ? wall.y0 : wall.ys; // 手机上先看左半边，走完一圈再看全表
  cam.u = ua * (u1 / ua) ** z; cam.x = mix(end ? 9.5 : 4.75, span(F.x, .3, 18.7, wall.cols), z); cam.y = mix(5, span(F.y, -.4, F.y > 7.5 ? 10 : 7.7, wall.rows), z); cam.ay = mix(ya, wall.y1, z); const u = cam.u;
  on(say4, z < .12 && s > -.8); on(card, z > .6 || pick); if (pick || z > .3) showCard(pick ? pick.t.i : (p - i > .5 ? B : A).i);
  if (!mips) return; const m = u * d / UNIT, lv = m > .55 ? 0 : m > .28 ? 1 : 2, q = 1 << lv, src = mips[lv]; waves = waves.filter(v => now - v.t < 2600); const T = now / 1000, hump = Math.max(z, pick ? .8 : 0);
  bx.setTransform(d, 0, 0, d, 0, 0); bx.clearRect(0, 0, w, h); bx.imageSmoothingQuality = 'high'; const far = z * .5;
  for (const t of tiles) {
    const e = soft(ramp(enter * 1.75 - (t.c * .55 + t.r) / 20, 0, .6)); if (e <= 0) continue; const X = w / 2 + (t.c - cam.x) * u, Y = cam.ay + (t.r - cam.y) * u; if (X < -u || X > w + u || Y < -u * 1.2 || Y > h + u * 1.6) continue;
    const dx = t.c - F.x, dy = t.r - F.y, g = Math.exp(-(dx * dx + dy * dy) / 2.6); let up = (1 - z) * (.1 + .1 * Math.sin(t.c * .5 + t.r * .55 - T * 1.9)) + hump * (.28 * g + .36 * Math.exp(-(dx * dx + dy * dy) / .4));
    for (const v of waves) { const a = (now - v.t) / 1000, o = Math.hypot(t.c - v.c, t.r - v.r) - a * 8; up += .62 * Math.exp(-a * 1.3 - o * o / 1.1); }
    const grow = 1 + hump * .2 * Math.exp(-(dx * dx + dy * dy) / .35), b = u * grow; if (up > .02 && shade) { bx.globalAlpha = e * Math.min(.5, up); bx.drawImage(shade, X - u * .84, Y - u * .56 + up * u * .16, u * 1.68, u * 1.5); }
    bx.globalAlpha = e; bx.drawImage(src, t.i % 12 * SW / q, (t.i / 12 | 0) * SH / q, SW / q, SH / q, X - .66 * b, Y - 1.0 * b - up * u + (1 - e) * u * 1.7, 1.32 * b, 2.02 * b);
    if (t.pad) { bx.fillStyle = '#fff'; bx.font = `700 ${(.29 * b).toFixed(1)}px system-ui,"Noto Sans SC",sans-serif`; bx.textAlign = 'center'; bx.textBaseline = 'middle'; bx.fillText(t.i === 118 ? '镧系' : '锕系', X, Y + .37 * b - up * u + (1 - e) * u * 1.7); }
  }
  bx.globalAlpha = 1; if (far > .01) { const X = w / 2 + (F.x - cam.x) * u, Y = cam.ay + (F.y - cam.y) * u - .4 * u, g = bx.createRadialGradient(X, Y, u * 1.5, X, Y, u * 5.2); g.addColorStop(0, '#e6e7e400'); g.addColorStop(1, `rgba(230,231,228,${far.toFixed(3)})`); bx.fillStyle = g; bx.fillRect(0, 0, w, h); }
}
bc.addEventListener('click', e => { // 点一格：波纹从那里荡开，下面出现说明
  const b = bc.getBoundingClientRect(), c = cam.x + (e.clientX - b.left - wall.w / 2) / cam.u, r = cam.y + (e.clientY - b.top - cam.ay) / cam.u; let best = null, min = .75;
  for (const t of tiles) { const o = Math.max(Math.abs(t.c - c), Math.abs(t.r - r)); if (o < min && !t.pad) { min = o; best = t; } } if (best) { pick = { t: best, y }; waves.push({ c: best.c, r: best.r, t: performance.now() }); }
});

/* ---------- 敲背解题：手机里循环演示 ---------- */
const phone = $('.phone', app), text = $('.ans p', phone); text.innerHTML = [...text.textContent].map(c => `<span>${c}</span>`).join(''); const chars = [...text.children];
let demo = 0, stage = -1, typed = 0;
function drawApp(dt) {
  if (y < at.app - L * .55) { demo = 0; if (stage !== 0) scene(0); return; }
  demo += dt; const t = demo, tap = (t > 1.1 && t < 1.23) || (t > 1.4 && t < 1.53); if (phone.classList.contains('press') !== tap) phone.classList.toggle('press');
  scene(t < 1.7 ? 0 : t < 2.15 ? 1 : t < 3.7 ? 2 : 3); const n = clamp(Math.floor((t - 4.1) / .045), 0, chars.length); while (typed < n) chars[typed++].classList.add('on'); if (t > 4.1 + chars.length * .045 + 4.5) demo = 0;
}
function scene(n) { if (n === stage) return; stage = n; phone.classList.remove('s0', 's1', 's2', 's3'); phone.classList.add('s' + n); if (!n) { typed = 0; for (const c of chars) c.classList.remove('on'); } }

/* ---------- 顶栏 ---------- */
const bar = $('.bar'), tabs = [...bar.querySelectorAll('.tabs a')], meta = $('meta[name=theme-color]'), SEC = { hole: ['#fff3e4', '#060506'], tower: ['#2a221b', '#eee5d1'], table: ['#17181a', '#e6e7e4'], app: ['#fff', '#cc3d0a'], foot: ['#ffe9dc', '#1a0f0b'] }; let sec = '';
function drawBar() {
  const v = y + 26, now = v >= at.foot ? 'foot' : v >= at.app ? 'app' : v >= at.table ? 'table' : local('tower') > .235 ? 'tower' : 'hole'; if (now !== sec) { sec = now; bar.style.setProperty('--ink', SEC[now][0]); meta.content = SEC[now][1]; }
  const ends = [0, at.tower + .23 * L, at.table, at.app, at.end]; tabs.forEach((a, i) => { const p = ramp(y, ends[i], Math.max(ends[i + 1], ends[i] + 1)); a.style.setProperty('--p', (i === 3 ? ramp(y, at.app - L * .5, at.app) : p).toFixed(3)); const cur = sec === ['hole', 'tower', 'table', 'app'][i]; if (cur !== a.hasAttribute('aria-current')) cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
}
const GOAL = { top: () => 0, hole: () => 1.3 * L, tower: () => at.tower + 2.4 * L, table: () => at.table + 4, app: () => at.app };
function jump(id) {
  const go = () => { scrollTo(0, GOAL[id]()); y = scrollY; still = 0; if (id === 'tower') shown = N - 1; draw(.016, 16, performance.now()); }; document.startViewTransition && !document.hidden ? document.startViewTransition(go) : go();
}
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'), id = a?.hash.slice(1); if (GOAL[id]) { e.preventDefault(); jump(id); history.replaceState(null, '', id === 'top' ? location.pathname : '#' + id); } });

/* ---------- 主循环 ---------- */
function measure() { L = hp.offsetHeight; W = root.clientWidth; at = { tower: tower.offsetTop, table: table.offsetTop, app: app.offsetTop, foot: foot.offsetTop, end: root.scrollHeight - innerHeight }; wallSize(); }
function draw(dt, gap, now) { drawHole(dt, gap); drawTower(dt); drawTable(dt, now); drawApp(dt); drawBar(); }
function tick(now) {
  requestAnimationFrame(tick); const gap = now - last; last = now; const dt = clamp(gap / 1000, 0, .05), d = scrollY - y; if (Math.abs(d) < .4) { y = scrollY; still += dt; } else { y += d * follow(dt, matchMedia('(pointer:fine)').matches ? 13 : 26); still = 0; }
  draw(dt, gap, now);
}
measure(); addEventListener('resize', measure); addEventListener('load', measure); new ResizeObserver(measure).observe(document.body);
if (GOAL[location.hash.slice(1)]) { scrollTo(0, GOAL[location.hash.slice(1)]()); y = scrollY; }
requestAnimationFrame(tick);
})();
