/* 淡金星图：真实的一千四百多颗星、八十八个星座。平时漂着，页面往下滑就从北天转到南天；点一下，近处的星座整个亮起；按住，满天的星聚成一整张图，绕天极转，拖出各自的轨迹。
   星表来自 d3-celestial（BSD-3，见 LICENSE-d3-celestial.txt） */
const Sky = (() => {
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ramp = (x, a, b) => clamp((x - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t, soft = x => x * x * (3 - 2 * x), follow = (dt, k) => 1 - Math.exp(-dt * k);
let seed0 = 7; const rand = () => (seed0 = seed0 * 16807 % 2147483647) / 2147483647, gauss = () => (rand() + rand() + rand() + rand() - 2) * 1.73;

/* ---------- 星表：方向存成单位向量，z 轴指向北天极 ---------- */
const raw = Uint8Array.from(atob(SKY_STARS), c => c.charCodeAt(0)), N = raw.length / 6, F = (n = N) => new Float32Array(n);
const ux = F(), uy = F(), uz = F(), mag = F(), core = F(), amp = F(), phase = F(), wait = F(), X = F(), Y = F(), tint = new Uint8Array(N), own = new Int16Array(N).fill(-1);
for (let i = 0, o = 0; i < N; i++, o += 6) {
  const ra = (raw[o] | raw[o + 1] << 8) / 65535 * TAU, th = (1 - (raw[o + 2] | raw[o + 3] << 8) / 65535) * Math.PI, bv = raw[o + 5] / 100 - .4; ux[i] = Math.sin(th) * Math.sin(ra); uy[i] = Math.sin(th) * Math.cos(ra); uz[i] = Math.cos(th); mag[i] = raw[o + 4] / 28 - 2;
  core[i] = .55 + Math.max(0, 4.9 - mag[i]) * .4; amp[i] = clamp(1.06 - mag[i] * .145, .34, 1); tint[i] = bv > 1.15 ? 1 : bv < .06 ? 2 : 0; phase[i] = rand() * TAU; wait[i] = rand();
}
const figs = SKY_FIGS.split('|').map((s, k) => {
  const [name, body] = s.split(':'), E = []; for (const l of body.split(';')) { const v = l.split(',').map(t => parseInt(t, 36)); for (let i = 1; i < v.length; i++) E.push([v[i - 1], v[i]]); }
  const ids = [...new Set(E.flat())]; for (const i of ids) if (own[i] < 0) own[i] = k; return { name, E, ids, p: rand() * TAU, q: rand() * TAU, d: .6 + .8 * rand(), u: 0, v: 0, lit: 0, on: 0, t: 9, fuse: new Map(), c: [0, 0], reach: 1, side: 1 };
});
for (const f of figs) { const s = f.side = f.ids.reduce((v, i) => v + uz[i], 0) / f.ids.length < -.42 ? -1 : 1, P = f.ids.map(i => { const m = 2 / Math.max(.05, 1 + s * uz[i]); return [ux[i] * m, uy[i] * m * s]; }), c = f.c = [0, 1].map(k => (Math.min(...P.map(p => p[k])) + Math.max(...P.map(p => p[k]))) / 2); f.reach = Math.max(...P.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))); } // 偏南的星座聚拢时以南天极为中心
for (const f of figs) { const t = rand() * .92; for (const i of f.ids) wait[i] = t + rand() * .08; } // 一个星座整块飞，不散架
const EA = [], EB = [], EF = []; figs.forEach((f, k) => { for (const [a, b] of f.E) { EA.push(a); EB.push(b); EF.push(k); } }); const M = EA.length, level = new Uint8Array(M);
const POLE = uz.indexOf(Math.max(...uz.filter((z, i) => mag[i] < 2.5)));
/* 银河：沿银道面撒的金粉，中间留出那条暗缝 */
const DUST = 760, CLOUD = 34, dx = F(DUST + CLOUD), dy = F(DUST + CLOUD), dz = F(DUST + CLOUD), dA = F(DUST + CLOUD);
for (let i = 0; i < DUST + CLOUD; i++) {
  const cloud = i >= DUST; let l, b; do { l = cloud ? (i - DUST + rand() * .6) / CLOUD * TAU : rand() * TAU; b = gauss() * (cloud ? 1.6 : 5.5 + 2.5 * Math.cos(l)); } while (!cloud && (rand() > .5 + .5 * Math.cos(l) * .8 || Math.abs(b - 1.5) < 2.2 && l > .1 && l < 1.3 && rand() < .8));
  const B = b * Math.PI / 180, dG = .47348, q = 2.14556 - l, sd = Math.sin(B) * Math.sin(dG) + Math.cos(B) * Math.cos(dG) * Math.cos(q), ra = 3.36603 + Math.atan2(Math.cos(B) * Math.sin(q), Math.sin(B) * Math.cos(dG) - Math.cos(B) * Math.sin(dG) * Math.cos(q)), cd = Math.sqrt(1 - sd * sd);
  dx[i] = cd * Math.sin(ra); dy[i] = cd * Math.cos(ra); dz[i] = sd; dA[i] = cloud ? .55 + .45 * Math.cos(l) : .25 + rand() * .75;
}

/* ---------- 贴图：星点、十字星芒、银河的云 ---------- */
const GOLD = ['236,211,146', '244,190,116', '255,243,214'], sheet = (n, fn) => { const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n / 2); return c; };
const DOT = GOLD.map(c => sheet(48, (g, r) => { const a = g.createRadialGradient(r, r, 0, r, r, r); for (const [p, v] of [[0, 1], [.2, 1], [.3, .55], [.48, .17], [.74, .045], [1, 0]]) a.addColorStop(p, `rgba(${p < .2 ? '255,248,226' : c},${v})`); g.fillStyle = a; g.fillRect(0, 0, r * 2, r * 2); }));
const FLARE = sheet(192, (g, r) => { g.globalCompositeOperation = 'lighter'; const a = g.createRadialGradient(r, r, 0, r, r, r); for (const [p, v] of [[0, .55], [.12, .3], [.35, .08], [1, 0]]) a.addColorStop(p, `rgba(240,205,130,${v})`); g.fillStyle = a; g.fillRect(0, 0, r * 2, r * 2); for (const q of [0, 1]) { g.save(); g.translate(r, r); g.rotate(q * Math.PI / 2); const b = g.createLinearGradient(-r, 0, r, 0); for (const [p, v] of [[0, 0], [.34, .12], [.5, 1], [.66, .12], [1, 0]]) b.addColorStop(p, `rgba(255,240,200,${v})`); g.fillStyle = b; g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, 0, 0, -2.6); g.quadraticCurveTo(0, 0, r, 0); g.quadraticCurveTo(0, 0, 0, 2.6); g.quadraticCurveTo(0, 0, -r, 0); g.fill(); g.restore(); } });
const HAZE = sheet(96, (g, r) => { const a = g.createRadialGradient(r, r, 0, r, r, r); for (const [p, v] of [[0, .5], [.4, .24], [.75, .05], [1, 0]]) a.addColorStop(p, `rgba(226,192,120,${v})`); g.fillStyle = a; g.fillRect(0, 0, r * 2, r * 2); });

/* ---------- 开场用：一张以 (cx,cy) 为北极的星图。born 从里往外画出来；fall 起，离得近的先走，转着圈被吸进圆心 ---------- */
const SX = F(), SY = F(), SE = F();
function swallow(g, { cx, cy, far, turn, born, fall, dim = 1 }) {
  const k = far / 3, cL = Math.cos(turn), sL = Math.sin(turn), law = (r, j, t = fall) => clamp((t - r / far * .62 - j * .1) / .85) ** 2.4, seen = r => clamp(born * 1.7 - r / far * .7), pen = (c, lw, a) => { g.strokeStyle = c; g.lineWidth = lw; g.globalAlpha = Math.min(1, a) * dim; g.stroke(); }; if (dim <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (let n = 1; n < 5; n++) { const r = 2 * k * Math.tan(n * Math.PI / 12), e = law(r, .5), rr = r * (1 - e); if (rr < 1) continue; g.beginPath(); g.arc(cx, cy, rr, -Math.PI / 2, -Math.PI / 2 + TAU * seen(r)); pen('#e6cb8c', n === 3 ? 1.4 : .9, (n === 3 ? .5 : .26) * (1 - e * .4)); if (n === 3) { g.beginPath(); for (let q = 0; q < 24; q++) { const f = q / 24 * TAU - turn - 4 * e, s = (q % 6 ? 5 : 9) * (1 - e); g.moveTo(cx + Math.sin(f) * rr, cy - Math.cos(f) * rr); g.lineTo(cx + Math.sin(f) * (rr + s), cy - Math.cos(f) * (rr + s)); } pen('#e6cb8c', 1, .6 * seen(r) * (1 - e)); } }
  const at = (x, y, e) => { const c = Math.cos(4 * e), s = Math.sin(4 * e), z = 1 - e; return [cx + (x * c + y * s) * z, cy + (y * c - x * s) * z]; }; g.beginPath();
  for (let i = 0; i < N; i++) {
    const c = uz[i]; SE[i] = 1; if (c < -.5 || own[i] < 0 && mag[i] > 4.4) continue; const m = 2 * k / (1 + c), x = (ux[i] * cL - uy[i] * sL) * m, y = -(uy[i] * cL + ux[i] * sL) * m, r = Math.hypot(x, y), e = law(r, wait[i]); if (e >= 1) continue; SE[i] = e; [SX[i], SY[i]] = at(x, y, e);
    if (e > .015) { const [px, py] = at(x, y, law(r, wait[i], fall - .05)); g.moveTo(px, py); g.lineTo(SX[i], SY[i]); }
  }
  pen('#ffe2a0', 1.4, .75);
  for (let n = 1; n < 6; n++) { let any = false; g.beginPath(); for (let j = 0; j < M; j++) { const a = EA[j], b = EB[j], e = Math.max(SE[a], SE[b]); if (e >= 1) continue; const l = Math.ceil((1 - e) * seen(Math.hypot((SX[a] + SX[b]) / 2 - cx, (SY[a] + SY[b]) / 2 - cy) / (1 - e || 1)) * 5); if (l !== n) continue; any = true; g.moveTo(SX[a], SY[a]); g.lineTo(SX[b], SY[b]); } if (any) pen('#edd08c', 1.15, n * .15); }
  for (let i = 0; i < N; i++) { const e = SE[i]; if (e >= 1) continue; const s = core[i] * 3.7 * (1 + e), al = dim * amp[i] * seen(Math.hypot(SX[i] - cx, SY[i] - cy) / (1 - e)) * ramp(1 - e, .03, .16); if (al < .02) continue; g.globalAlpha = al; g.drawImage(DOT[e > .4 ? 2 : tint[i]], SX[i] - s, SY[i] - s, 2 * s, 2 * s); if (mag[i] < 1.9) { const f = 13 * (1 - e * .4); g.drawImage(FLARE, SX[i] - f, SY[i] - f, 2 * f, 2 * f); } }
  g.restore();
}

/* ---------- 开场的另一半：星离开星图，一颗颗落到 pts 上，再顺着 ties 连成形。S 记住哪颗星去哪儿 ---------- */
function weave(g, S, { cx, cy, far, turn, t, pts, ties, w, h, al = 1 }) {
  const k = far / 3, cL = Math.cos(turn), sL = Math.sin(turn), from = i => { const m = 2 * k / (1 + uz[i]); return [cx + (ux[i] * cL - uy[i] * sL) * m, cy - (uy[i] * cL + ux[i] * sL) * m]; };
  if (!S.who) { // 每个落点从最近的十来颗里挑一颗没用过的
    const pool = []; for (let i = 0; i < N; i++) if (uz[i] > -.5 && (own[i] >= 0 || mag[i] < 4.4)) { const [x, y] = from(i); if (x > -30 && x < w + 30 && y > -30 && y < h + 30) pool.push([i, x, y]); }
    const free = new Set(pool); S.who = []; S.lag = []; S.bend = []; for (const j of pts.map((_, j) => j).sort(() => Math.random() - .5)) { if (!free.size) for (const q of pool) free.add(q); const near = [...free].map(q => [(q[1] - pts[j][0]) ** 2 + (q[2] - pts[j][1]) ** 2, q]).sort((a, b) => a[0] - b[0]).slice(0, 12), q = near[Math.random() * near.length | 0][1]; free.delete(q); S.who[j] = q[0]; S.lag[j] = Math.random() * .3 + .35 * clamp(1 - pts[j][1] / h); S.bend[j] = Math.random() - .5; }
    S.end = Math.max(...S.lag) + 1.05;
  }
  const at = (j, u) => { const [x0, y0] = from(S.who[j]), [x1, y1] = pts[j], e = soft(clamp(u)), b = Math.sin(Math.PI * e) * S.bend[j] * .6; return [mix(x0, x1, e) - (y1 - y0) * b, mix(y0, y1, e) + (x1 - x0) * b]; }; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.beginPath(); const pos = pts.map((_, j) => { const u = (t - S.lag[j]) / .75, p = at(j, u); if (u > 0 && u < 1) { const q = at(j, u - .12); g.moveTo(...q); g.lineTo(...p); } return p; });
  g.strokeStyle = '#ffe2a0'; g.lineWidth = 1.3; g.globalAlpha = .6 * al; g.stroke(); g.beginPath(); for (const [a, b] of ties) { const u = clamp((t - Math.max(S.lag[a], S.lag[b]) - .72) / .26); if (!u) continue; const [p, q] = S.lag[a] < S.lag[b] ? [pos[a], pos[b]] : [pos[b], pos[a]]; g.moveTo(...p); g.lineTo(mix(p[0], q[0], u), mix(p[1], q[1], u)); }
  g.strokeStyle = '#eebf66'; for (const [lw, a] of [[6, .1], [3, .2]]) { g.lineWidth = lw; g.globalAlpha = a * al; g.stroke(); } g.strokeStyle = '#ffeec2'; g.lineWidth = 1.2; g.globalAlpha = al; g.stroke();
  pos.forEach((p, j) => { const i = S.who[j], u = (t - S.lag[j]) / .75, hit = u > .9 ? Math.max(0, 1 - (u - .9) * 2.2) : 0, r = mix(core[i] * 3.7, 4.6, clamp(u)); g.globalAlpha = al * mix(amp[i], 1, clamp(u)); g.drawImage(DOT[u > .5 ? 2 : tint[i]], p[0] - r, p[1] - r, 2 * r, 2 * r); if (hit) { const f = 5 + 9 * hit; g.globalAlpha = al * hit; g.drawImage(FLARE, p[0] - f, p[1] - f, 2 * f, 2 * f); } });
  g.restore(); return t > S.end;
}

function make(cv, { under, over, hide, busy, name, run, deep, still: calm }) {
const g = cv.getContext('2d'); g.lineCap = 'round'; let w = 1, h = 1, dpr = 1, kf = 200, tilt = .44, cx = 0, cy = 0, R = 100, kh = 100, zoom = 1, last = -1, L = 4.47, spin = .006, A = 0, hold = null, turned = 0, trail = 0, time = 0, odd = 1, seen = 1, pulses = [], tag = null, suck = 0, shade = 1, said = '', was = false, cap = 2.5, later = 0, dip = 0, dips = 0, side = 1;
function size() {
  w = innerWidth; h = innerHeight; dpr = Math.min(devicePixelRatio || 1, cap); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = 'round';
  kf = Math.max(h * .3, w * .29, 200); tilt = clamp(1.833 - 2 * Math.atan(h / 4 / kf), .35, 1.05); R = Math.min(w * .435, h * .36, 380); cx = w / 2; cy = h * .45; run.style.top = cy + R + 26 + 'px';
}

/* ---------- 每颗星此刻在屏幕哪里：漂着的位置，和聚成整张图的位置，之间飞过去 ---------- */
function place(look, sx, sy) {
  const cL = Math.cos(L), sL = Math.sin(L), ta = tilt + dip + look.y * .05, cT = Math.cos(ta), sT = Math.sin(ta), cP = Math.cos(look.x * .07), sP = Math.sin(look.x * .07), x0 = w / 2, y0 = h / 2, loose = 1 - soft(A), H = figs[last], hero = A && H ? { k: last, x: (H.c[0] * cL - side * H.c[1] * sL) * kh, y: (H.c[1] * cL + side * H.c[0] * sL) * kh } : null;
  for (const f of figs) { f.u = Math.sin(time * .47 / f.d + f.p) * 14 * f.d + look.x * 9 * (f.d - 1); f.v = Math.cos(time * .39 / f.d + f.q) * 14 * f.d + look.y * 9 * (f.d - 1); }
  for (let i = 0; i < N; i++) {
    const a = ux[i] * cL - uy[i] * sL, b = uy[i] * cL + ux[i] * sL, c = uz[i]; let x = 0, y = 0, e = A && soft(clamp(A * 1.5 - wait[i] * .5));
    if (e < 1) { const b2 = b * cT + c * sT, c2 = c * cT - b * sT, a3 = a * cP + c2 * sP, m = 2 * kf / Math.max(.16, 1 + c2 * cP - a * sP), f = own[i] < 0 ? null : figs[own[i]]; x = x0 + a3 * m + (f ? f.u : Math.sin(time * .4 + phase[i]) * 9); y = y0 - b2 * m + (f ? f.v : Math.cos(time * .33 + phase[i]) * 9); }
    if (e > 0) { const m = 2 * kh / Math.max(.05, 1 + side * c), big = hero && own[i] === hero.k ? soft(A) * (zoom - 1) : 0, X1 = cx + a * m + (big && (a * m - hero.x) * big), Y1 = cy - side * b * m - (big && (side * b * m - hero.y) * big); if (e === 1) { x = X1; y = Y1; } else { const q = 1.5 * e * (1 - e), cq = Math.cos(q), sq = Math.sin(q), px = mix(x, X1, e) - cx, py = mix(y, Y1, e) - cy; x = cx + px * cq + py * sq; y = cy + py * cq - px * sq; } }
    if (suck) { const px = x - sx, py = y - sy, d = Math.hypot(px, py), q = clamp(suck * 1.7 - d / 1500), k = 1 - q * q * q, cq = Math.cos(q * 1.3), sq = Math.sin(q * 1.3); x = sx + (px * cq + py * sq) * k; y = sy + (py * cq - px * sq) * k; }
    X[i] = x; Y[i] = y;
  }
  return { cL, sL, ta: mix(side < 0 ? Math.PI : 0, tilt + dip + look.y * .05, loose), k: mix(kf, kh, 1 - loose), x: mix(x0, cx, 1 - loose), y: mix(y0, cy, 1 - loose) };
}
const inside = (x, y, m) => x > -m && x < w + m && y > -m && y < h + m;

/* ---------- 点中了哪个星座；亮起来时，光从手指这头沿着连线走过去 ---------- */
function nearest(x, y) {
  let best = -1, bd = 1e9; for (let e = 0; e < M; e++) { const ax = X[EA[e]], ay = Y[EA[e]], bx = X[EB[e]], by = Y[EB[e]]; if (!inside(ax, ay, 0) && !inside(bx, by, 0)) continue; const ex = bx - ax, ey = by - ay, t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)), d = Math.hypot(ax + ex * t - x, ay + ey * t - y); if (d < bd) { bd = d; best = EF[e]; } }
  return best;
}
function light(k, x, y) {
  for (const f of figs) f.on = 0; const f = figs[k]; if (!f) return; f.on = 1; if (f.t > 3.4) f.lit = 0; f.t = 0; f.fuse.clear(); for (const i of f.ids) f.fuse.set(i, 1e9); const s = f.ids.reduce((a, b) => Math.hypot(X[b] - x, Y[b] - y) < Math.hypot(X[a] - x, Y[a] - y) ? b : a); f.fuse.set(s, 0);
  for (let n = 0; n < f.ids.length; n++) { let moved = false; for (const [a, b] of f.E) { const d = Math.hypot(X[a] - X[b], Y[a] - Y[b]), p = f.fuse.get(a), q = f.fuse.get(b); if (p + d < q - .01) { f.fuse.set(b, p + d); moved = true; } else if (q + d < p - .01) { f.fuse.set(a, q + d); moved = true; } } if (!moved) break; }
  for (const i of f.ids) if (f.fuse.get(i) > 1e8) f.fuse.set(i, Math.hypot(X[i] - x, Y[i] - y)); return f;
}
/* 名字放在星座旁边的空处：不出屏幕、不压卡片、不在手指底下 */
function call(f, x, y) {
  const boxes = hide(), wide = f.name.length * 19 / 2 + 8, shown = (a, b) => inside(a, b, -6) && !boxes.some(q => !q.soft && a > q.left && a < q.right && b > q.top && b < q.bottom + 12), on = f.ids.filter(i => shown(X[i], Y[i])); if (!on.length) { tag = null; return; }
  const xs = on.map(i => X[i]), ys = on.map(i => Y[i]), l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys), mx = (l + r) / 2, my = (t + b) / 2, dots = f.E.flatMap(([p, q]) => [0, .2, .4, .6, .8, 1].map(k => [mix(X[p], X[q], k), mix(Y[p], Y[q], k)]));
  const cost = ([px, py]) => (boxes.some(q => px + wide > q.left - 4 && px - wide < q.right + 4 && py + 14 > q.top - 4 && py - 14 < q.bottom + 16) ? 900 : 0) + (Math.hypot(px - x, py - y) < 48 ? 400 : 0) + dots.filter(d => Math.abs(d[0] - px) < wide + 5 && Math.abs(d[1] - py) < 18).length * 60 + Math.hypot(px - mx, py - my) * .2;
  const at = [[mx, b + 28], [mx, t - 28], ...[my, t + 12, b - 12].flatMap(v => [[r + wide + 16, v], [l - wide - 16, v]]), [x, y - 64], [x, y + 68]].map(([p, q]) => [clamp(p, wide + 8, w - wide - 8), clamp(q, 24, h - 24)]).reduce((p, q) => cost(q) < cost(p) ? q : p); tag = { x: at[0], y: at[1], i: on[0], ox: X[on[0]], oy: Y[on[0]] }; name.textContent = f.name;
}

/* ---------- 手指 ---------- */
cv.addEventListener('pointerdown', e => {
  if (e.button || hold) return; const x = e.clientX, y = e.clientY, k = nearest(x, y); pulses.push({ x, y, t: 0 }); pulses = pulses.slice(-4); const f = light(k, x, y); if (f) call(f, x, y); hold = { id: e.pointerId, x, y, t: 0, on: false, k };
  if (calm) { clearTimeout(later); later = setTimeout(() => { if (hold) { gather(); still(); } }, 420); still(); }
});
const drop = e => { if (!hold || e && e.pointerId !== hold.id) return; if (hold.on) { deep(false); run.classList.remove('on'); figs[hold.k].t = 1.6; } hold = null; if (calm) { clearTimeout(later); later = setTimeout(() => { for (const f of figs) f.on = 0; tag = null; still(); }, 2600); still(); } };
addEventListener('pointermove', e => { if (hold && !hold.on && e.pointerId === hold.id && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 14) hold = null; }, { passive: true });
addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('blur', () => drop()); document.addEventListener('visibilitychange', () => drop());
cv.addEventListener('touchmove', e => { if (hold?.on && e.cancelable) e.preventDefault(); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
function gather() {
  if (hold.k < 0) { hold = null; return; } const f = figs[hold.k]; hold.on = true; turned = 0; last = hold.k; if (A < .02) side = f.side; const c = Math.hypot(...f.c); zoom = 1; for (let n = 0; n < 6; n++) { kh = clamp((R - 12) / (c + f.reach * zoom), R * .2, R * 1.7); zoom = clamp(R * .3 / (kh * f.reach), 1, 2); } navigator.vibrate?.(14); tag = null; name.classList.remove('on'); run.firstElementChild.textContent = f.name; said = ''; run.classList.add('on'); deep(true);
}

/* ---------- 画 ---------- */
const stroke = (c, lw, a) => { g.strokeStyle = c; g.lineWidth = lw; g.globalAlpha = Math.min(1, a); g.stroke(); };
function frame(dt, look, sx, sy, fall, scroll = 0, busyNow = false) { // scroll：页面滑了多少，星图跟着慢慢往南天转；busyNow：有别的东西在星图上飞，别隔帧
  time += dt; const d0 = dip; dips = scroll * .18 / kf; dip += (dips - dip) * (dt ? follow(dt, 9) : 1); suck = clamp(suck + (fall ? dt / .55 : -dt / .5)); const up = hold?.on ? 1 : 0; if (hold && !hold.on && (hold.t += dt) > .42) gather(); A = clamp(A + (up ? dt / 1.25 : -dt / 1)); const going = up && A > .78;
  spin += ((going ? .36 : .006) - spin) * follow(dt, going ? 1.5 : 3.2); L = (L + spin * dt) % TAU; if (going) turned += spin * dt; trail += ((going ? 1 : 0) - trail) * follow(dt, going ? 3 : 8);
  for (const p of pulses) p.t += dt; pulses = pulses.filter(p => p.t < 2.6); let some = 0; for (const f of figs) { f.t += dt; const want = f.on && (up || f.t < 3) ? 1 : 0; f.lit += (want - f.lit) * follow(dt, want ? 9 : 2.2); if (f.lit < .004) f.lit = 0; some = Math.max(some, f.lit); }
  if (was !== (some > .1 || A > 0)) busy(was = !was); if (!A && !suck && !some && !pulses.length && !busyNow && Math.abs(dip - d0) < 2e-4 && (odd ^= 1)) return; // 平时动得慢，隔一帧画一次就够
  const V = place(look, sx, sy), away = soft(A), dust = 1 - .35 * some; shade += ((up ? 0 : 1 - away) - shade) * follow(dt, up ? 14 : 7); g.clearRect(0, 0, w, h); if (shade > .01) { g.globalAlpha = shade; under(g); } g.globalCompositeOperation = 'lighter';
  // 银河
  const cT = Math.cos(V.ta), sT = Math.sin(V.ta); for (let i = 0; i < DUST + CLOUD; i++) { const a = dx[i] * V.cL - dy[i] * V.sL, b = dy[i] * V.cL + dx[i] * V.sL, c = dz[i], q = 1 + c * cT - b * sT; if (q < .2) continue; const m = 2 * V.k / q, x = V.x + a * m, y = V.y - (b * cT + c * sT) * m; if (i < DUST) { if (!inside(x, y, 2)) continue; g.globalAlpha = dA[i] * .72 * dust * seen * (1 - suck); g.fillStyle = '#d9bd7c'; const s = i % 7 ? 1 : 1.6; g.fillRect(x, y, s, s); } else { const s = m * .17; if (!inside(x, y, s)) continue; g.globalAlpha = dA[i] * .3 * dust * seen * (1 - suck); g.drawImage(HAZE, x - s, y - s, 2 * s, 2 * s); } }
  // 经纬网
  if (suck < 1) { g.beginPath(); for (let n = 1; n < 5; n++) { const th = n * Math.PI / 6, st = Math.sin(th), c = Math.cos(th); for (let j = 0; j <= 60; j++) { const b = st * Math.cos(j * TAU / 60), q = 1 + c * cT - b * sT, m = q > .2 ? 2 * V.k / q : 0; if (!m) { continue; } g[j && m ? 'lineTo' : 'moveTo'](V.x + st * Math.sin(j * TAU / 60) * m, V.y - (b * cT + c * sT) * m); } } for (let n = 0; n < 12; n++) { const f = n * TAU / 12 - L; for (let j = 0; j <= 9; j++) { const th = .1745 + j * .2618, b = Math.sin(th) * Math.cos(f), c = Math.cos(th), q = 1 + c * cT - b * sT, m = 2 * V.k / Math.max(.2, q); g[j ? 'lineTo' : 'moveTo'](V.x + Math.sin(th) * Math.sin(f) * m, V.y - (b * cT + c * sT) * m); } } stroke('#cdb06c', .8, mix(.12, .15, away) * seen * (1 - suck)); }
  // 连线：亮度分六档，一档一笔
  const quiet = mix(1, .5, some), fly = A > 0 && A < 1 ? .45 + .55 * Math.abs(1 - 2 * A) : 1, small = clamp(kh / R * 1.1, .55, 1), base = mix(.42, .62 * small, away) * quiet * fly * seen * (1 - suck);
  for (let e = 0; e < M; e++) { const a = EA[e], b = EB[e], f = figs[EF[e]]; level[e] = 0; if (!inside(X[a], Y[a], 30) && !inside(X[b], Y[b], 30) || Math.abs(X[a] - X[b]) + Math.abs(Y[a] - Y[b]) > 900) continue; let v = base * (.72 + .4 * (f.d - .6)); for (const p of pulses) { const d = Math.hypot((X[a] + X[b]) / 2 - p.x, (Y[a] + Y[b]) / 2 - p.y), u = (d - p.t * 540) / 70; v += .75 * Math.exp(-u * u - p.t * 1.3) * (1 - away); } level[e] = clamp(Math.round(v * 12), 0, 12); }
  for (let n = 1; n < 13; n++) { let any = false; g.beginPath(); for (let e = 0; e < M; e++) if (level[e] === n) { const a = EA[e], b = EB[e], ex = X[b] - X[a], ey = Y[b] - Y[a], d = Math.hypot(ex, ey), p = Math.min(.4, (3 + core[a]) / d), q = Math.min(.4, (3 + core[b]) / d); if (d < 3) continue; any = true; g.moveTo(X[a] + ex * p, Y[a] + ey * p); g.lineTo(X[b] - ex * q, Y[b] - ey * q); } if (any) stroke('#e6cb8c', n > 6 ? 1.3 : 1, n / 12); }
  // 轨迹：每颗星身后一段弧，越往后越淡
  if (trail > .01) { const T = Math.min(turned, 2.3), cuts = 5, cs = Math.cos(T / cuts), ss = Math.sin(T / cuts), arcs = (pick, lw, al, col) => { for (let s = 0; s < cuts; s++) { g.beginPath(); for (let i = 0; i < N; i++) { if (!pick(i)) continue; let px = X[i] - cx, py = Y[i] - cy; const r = Math.hypot(px, py); if (r < 2 || r > h * .8) continue; const f0 = Math.atan2(py, px) + side * T * s / cuts; g.moveTo(cx + r * Math.cos(f0), cy + r * Math.sin(f0)); g.arc(cx, cy, r, f0, f0 + side * T / cuts, side < 0); } stroke(col, lw, al * trail * (1 - s / cuts) ** 1.5); } }; arcs(i => mag[i] < 3.7 && (own[i] < 0 || !figs[own[i]].lit), mix(.8, 1, small), .34, '#d8b975'); const f = hold && figs[hold.k]; if (f) { g.beginPath(); for (const i of f.ids) { const r = Math.hypot(X[i] - cx, Y[i] - cy); g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU); } stroke('#e6cb8c', .8, .16 * trail); arcs(i => own[i] === hold.k, 1.3, .62, '#ffdf9a'); } }
  // 星
  const flash = i => { let v = 0; for (const p of pulses) { const d = Math.hypot(X[i] - p.x, Y[i] - p.y), u = (d - p.t * 540) / 60, z = d / 110; v += Math.exp(-u * u - p.t * 1.2) + .8 * Math.exp(-z * z - p.t * 1.4); } return v * (1 - away); }, tiny = mix(1, .62 + .38 * small, away), boxes = A || suck ? [] : hide();
  for (let i = 0; i < N; i++) { const x = X[i], y = Y[i]; if (!inside(x, y, 12) || boxes.some(q => !q.soft && x > q.left + 26 && x < q.right - 26 && y > q.top + 26 && y < q.bottom - 26)) continue; const v = pulses.length ? flash(i) : 0, r = core[i] * 3.5 * tiny * (1 + .5 * v); g.globalAlpha = Math.min(1, amp[i] * (.84 + .16 * Math.sin(time * (1.1 + wait[i] * 1.7) + phase[i])) * mix(1, .8, some) + v * .7) * seen * (1 - suck * .4); g.drawImage(DOT[tint[i]], x - r, y - r, 2 * r, 2 * r); if (i === POLE && away && side > 0) { const s = 13 * away; g.globalAlpha = away; g.drawImage(FLARE, x - s, y - s, 2 * s, 2 * s); } if (mag[i] < 1.7 || v > .45) { const s = (mag[i] < 1.7 ? 15 - mag[i] * 3.4 : 5) * tiny * (1 + v); g.globalAlpha *= mag[i] < 1.7 ? .8 : Math.min(1, v); g.drawImage(FLARE, x - s, y - s, 2 * s, 2 * s); } }
  // 亮起来的星座
  for (const f of figs) if (f.lit) { const go = f.t * 640, al = f.lit * (1 - suck); g.beginPath(); for (const [a, b] of f.E) { const p = f.fuse.get(a), q = f.fuse.get(b), [s, t, d0] = p <= q ? [a, b, p] : [b, a, q], ex = X[t] - X[s], ey = Y[t] - Y[s], d = Math.hypot(ex, ey) || 1, k = A ? 1 : clamp((go - d0) / d), e0 = Math.min(.4, (4 + core[s]) / d), e1 = Math.min(1 - Math.min(.4, (4 + core[t]) / d), k); if (e1 <= e0 || d > 1200) continue; g.moveTo(X[s] + ex * e0, Y[s] + ey * e0); g.lineTo(X[s] + ex * e1, Y[s] + ey * e1); } const z = A ? .75 : 1; for (const [lw, a] of [[25, .016], [20.5, .02], [16.5, .026], [13, .034], [10, .045], [7.2, .065], [4.8, .1], [3, .22]]) stroke('#eebf66', lw * z, a * al * fly); stroke('#fff0c4', 1.6, al * fly); for (const i of f.ids) { const u = A ? 1 : ramp(go, f.fuse.get(i) - 10, f.fuse.get(i) + 90); if (!u) continue; const s = (9 + core[i] * 5.5) * mix(1, .7 + .3 * small, away) * (u + .8 * Math.sin(Math.PI * u) * (1 - away)); g.globalAlpha = al * u; g.drawImage(FLARE, X[i] - s, Y[i] - s, 2 * s, 2 * s); const r = core[i] * 4.4 * u; g.drawImage(DOT[2], X[i] - r, Y[i] - r, 2 * r, 2 * r); } }
  // 刻度环：一格一小时
  if (A > .3) { const a = soft(ramp(A, .35, .95)), r = R + 9, f = hold && figs[hold.k]; g.beginPath(); for (let n = 0; n < 24; n++) { const q = n / 24 * TAU, s = n % 6 ? 5 : 10; g.moveTo(cx + Math.sin(q) * r, cy - Math.cos(q) * r); g.lineTo(cx + Math.sin(q) * (r + s), cy - Math.cos(q) * (r + s)); } stroke('#e6cb8c', 1, .7 * a); g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * a); stroke('#e6cb8c', 1, .35 * a); if (f) { let px = 0, py = 0; for (const i of f.ids) { const q = Math.hypot(X[i] - cx, Y[i] - cy) || 1; px += (X[i] - cx) / q; py += (Y[i] - cy) / q; } const q = Math.atan2(py, px); g.beginPath(); g.arc(cx, cy, r, q, q + side * Math.min(turned, TAU - .001), side < 0); stroke('#ffe7ad', 2.4, .95 * a * trail); g.globalAlpha = a; g.drawImage(FLARE, cx + Math.cos(q) * r - 13, cy + Math.sin(q) * r - 13, 26, 26); const s = Math.floor(turned / TAU * 24), txt = !s ? '\u00a0' : s < 24 ? `运行 ${s} 小时` : `运行 ${Math.floor(s / 24)} 天 ${s % 24} 小时`; if (txt !== said) run.lastElementChild.textContent = said = txt; } }
  // 手指周围：点下去荡开一圈；按住时一圈金线合拢，合上就开始聚
  for (const p of pulses) { g.beginPath(); g.arc(p.x, p.y, 8 + p.t * 540, 0, TAU); stroke('#f0d79a', 1.2, .4 * Math.exp(-p.t * 2.6) * (1 - away)); } if (hold && !hold.on && hold.t > .1) { const q = ramp(hold.t, .1, .42); g.beginPath(); g.arc(hold.x, hold.y, 40, -Math.PI / 2, -Math.PI / 2 + TAU * q); stroke('#ffe7ad', 2.2, .9 * q); }
  g.globalAlpha = 1; over(g, 1 - away); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (tag) { name.style.transform = `translate(${(tag.x + X[tag.i] - tag.ox).toFixed(1)}px,${(tag.y + Y[tag.i] - tag.oy).toFixed(1)}px) translate(-50%,-50%)`; name.classList.toggle('on', figs.some(f => f.on && f.t > .12 && f.t < 3) && !fall); }
}
/* 系统里关了动态效果：不漂、不转，每个状态只画一张 */
function still() { seen = odd = 1; pulses = []; A = trail = hold?.on ? 1 : 0; shade = 1 - A; turned = A * 1.7; for (const f of figs) { f.lit = f.on; f.t = 1.5; } frame(0, { x: 0, y: 0 }, 0, 0, false, scrollY); if (!tag) name.classList.remove('on'); }
return { size, frame, still, pulse(x, y) { pulses.push({ x, y, t: 0 }); }, coarse() { if (cap > 1.5) { cap -= .5; size(); } }, get deep() { return A; }, get waves() { return pulses; }, get alone() { return !!hold?.on && A > .35; } };
}
return { make, swallow, weave, DOT, FLARE };
})();
