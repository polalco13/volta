// Does the city keep up with a car? Leads a plain box of a car's size along a real street at a steady speed.
// time: with traffic, notes every frame, every cell, and every vehicle that appears where one can see it. look: without traffic, keeps a picture every 100 m, then goes back, waits until all has arrived and takes the same picture again. film: every second frame as a small picture.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { open } from '../chrome.mjs';

const [url, street, kmh, way] = process.argv.slice(2), option = (name, other) => { const i = process.argv.indexOf('--' + name); return i < 0 ? other : process.argv[i + 1]; };
const NAMES = { granvia: ['Gran Via de les Corts Catalanes'], diagonal: ['Avinguda Diagonal'], litoral: ['Ronda Litoral'] }, metres = +option('metres', 2500), cpu = +option('cpu', 1), folder = path.join(option('out', 'work/drive'), `${street}-${kmh}-${way}${cpu > 1 ? '-cpu' + cpu : ''}`);
const quality = option('quality', 'high')?.toLowerCase(), channel = option('browser', 'chrome');
if (!NAMES[street] || !+kmh || !['time', 'look', 'film'].includes(way) || !['low', 'auto', 'high'].includes(quality) || !['chrome', 'msedge'].includes(channel)) {
  console.error('usage: speed.mjs <url> <granvia|diagonal|litoral> <km/h> <time|look|film> [--quality low|auto|high] [--browser chrome|msedge] [--metres 2500] [--cpu 4] [--out work/drive]'); process.exit(2);
}
fs.rmSync(folder, { recursive: true, force: true }); fs.mkdirSync(folder, { recursive: true });

/** In the page: the longest way in one piece along the main lanes of a street, as points and the metres up to each. */
function road(names) {
  const S = LDN.streets, mine = []; for (let e = 0; e < S.n; e++) if (names.includes(S.names[S.name[e] - 1]) && S.rank[e] <= 3) mine.push(e);
  const out = new Map(), link = (v, step) => { if (!out.has(v)) out.set(v, []); out.get(v).push(step); }; for (const e of mine) { link(S.a[e], [e, 1, S.b[e]]); if (!S.one[e]) link(S.b[e], [e, 0, S.a[e]]); }
  let best = { d: 0 }; for (const v0 of out.keys()) {
    const D = new Map([[v0, 0]]), from = new Map(), open = new Set([v0]);
    while (open.size) { let v = null; for (const q of open) if (v === null || D.get(q) < D.get(v)) v = q; open.delete(v); for (const [e, f, w] of out.get(v) || []) { const d = D.get(v) + S.len[e]; if (d < (D.get(w) ?? 1e9)) { D.set(w, d); from.set(w, [v, e, f]); open.add(w); } } }
    for (const [v, d] of D) if (d > best.d) best = { d, v, from };
  }
  const steps = []; for (let v = best.v; best.from.has(v);) { const [u, e, f] = best.from.get(v); steps.unshift([e, f]); v = u; }
  const P = []; for (const [e, f] of steps) { const q = S.pts.of(e), n = q.length / 2; for (let i = 0; i < n; i++) { const k = f ? i : n - 1 - i, x = q[k * 2], z = q[k * 2 + 1], l = P.at(-1); if (!l || Math.hypot(l[0] - x, l[1] - z) > .5) P.push([x, z, l ? l[2] + Math.hypot(l[0] - x, l[1] - z) : 0]); } }
  return P;
}

/** In the page: puts the box in the place of the bike and leads it. `DRIVE.go(from, v)` starts, `DRIVE.at` is how far it is. */
function rig(P) {
  const L = LDN, B = L.bike, total = P.at(-1)[2], pose = Object.getPrototypeOf(B).camera, cells = L.cells;
  const spot = m => { m = Math.max(0, Math.min(total, m)); let i = 0, j = P.length - 1; while (j - i > 1) { const k = i + j >> 1; P[k][2] <= m ? i = k : j = k; } const a = P[i], b = P[j], u = (m - a[2]) / (b[2] - a[2] || 1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
  const heading = m => { const a = spot(m - 7), b = spot(m + 11); return Math.atan2(b[0] - a[0], a[1] - b[1]); };
  const Geometry = B.simple.geometry.constructor, Numbers = B.simple.geometry.attributes.position.constructor, x = .925, z = 2.35, lo = .25, hi = 1.44, c = [[-x, lo, -z], [x, lo, -z], [x, hi, -z], [-x, hi, -z], [-x, lo, z], [x, lo, z], [x, hi, z], [-x, hi, z]], faces = [[1, 0, 3, 2, 0, 0, -1], [4, 5, 6, 7, 0, 0, 1], [0, 4, 7, 3, -1, 0, 0], [5, 1, 2, 6, 1, 0, 0], [3, 7, 6, 2, 0, 1, 0]], pos = [], nor = [], col = [];
  for (const [a, b, d, e, ...n] of faces) for (const k of [a, b, d, a, d, e]) { pos.push(...c[k]); nor.push(...n); col.push(.55, .02, .02); }
  const g = new Geometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col], ['uv', new Array(pos.length / 3 * 2).fill(0)]]) g.setAttribute(k, new Numbers(new Float32Array(v), k === 'uv' ? 2 : 3)); const box = new B.simple.constructor(g, B.simple.material); box.castShadow = box.receiveShadow = true;
  for (const o of B.root.children) if (!o.isLight && o !== B.lampL.target) o.visible = false; B.root.add(box);
  const D = window.DRIVE = { total, spot, heading, at: 0, v: 0, want: 0, last: 0, still: null, clock: null };
  B.update = () => { if (!L.traffic.density) L.traffic.v.length = 0; const now = performance.now(), dt = D.last ? Math.min(.25, (now - D.last) / 1000) : 0; D.last = now; if (D.still !== null) { D.at = D.still; D.v = 0; if (D.clock !== null) L.clock = D.clock; } else { D.v = Math.min(D.want, D.v + 9 * dt); D.at = Math.min(total, D.at + D.v * dt); } const [px, pz] = spot(D.at); B.pos.set(px, 0, pz); B.yaw = heading(D.at); B.v = D.v; B.y = 0; B.lean = B.steer = 0; B.root.position.set(px, 0, pz); B.root.rotation.set(0, -B.yaw, 0); };
  B.camera = (cam, dt, I) => { pose.call(B, cam, dt, I); const s = Math.sin(B.yaw), k = -Math.cos(B.yaw); cam.position.set(B.pos.x - s * 6.2, 2.1, B.pos.z - k * 6.2); cam.rotation.order = 'YXZ'; cam.rotation.set(-.1, -B.yaw, 0); cam.fov = 64; cam.updateProjectionMatrix(); };
  B.view = 1; L.traffic.hit = () => false; if (L.play?.heat) L.play.heat.off = true; if (L.play?.dares) L.play.dares.wait = 1e9;
  const R = window.REC = { on: false, frames: [], cells: [], pops: [], born: 0, asked: new Map(), js: 0 }, shown = cells.onchange, edge = c => Math.hypot(Math.max(c.cx * 512 - B.pos.x, 0, B.pos.x - (c.cx + 1) * 512), Math.max(c.cz * 512 - B.pos.z, 0, B.pos.z - (c.cz + 1) * 512));
  cells.onchange = (c, on) => { shown?.(c, on); if (on && R.on) { const s = Math.sin(B.yaw), k = -Math.cos(B.yaw), ahead = ((c.cx + .5) * 512 - B.pos.x) * s + ((c.cz + .5) * 512 - B.pos.z) * k > 0; R.cells.push([c.key, +edge(c).toFixed(0), +((performance.now() - (R.asked.get(c) || performance.now())) / 1000).toFixed(2), ahead]); } };
  const T = L.traffic, spawn = T.spawnCar.bind(T), seen = v => { const s = Math.sin(B.yaw), k = -Math.cos(B.yaw), ex = B.pos.x - s * 6.2, ez = B.pos.z - k * 6.2, dx = v.x - ex, dz = v.z - ez, d = Math.hypot(dx, dz); return dx * s + dz * k > d * .67 && L.streets.clear(ex, ez, v.x, v.z) ? d : 0; };
  T.spawnCar = (...a) => { const n = T.v.length; spawn(...a); if (R.on && T.v.length > n) { R.born++; const d = seen(T.v.at(-1)); if (d) R.pops.push(+d.toFixed(0)); } };
  const free = m => { for (let q = 0; q <= 900; q += 32) { const [px, pz] = spot(m + q), key = Math.floor(px / 512) + '_' + Math.floor(pz / 512); if (cells.all.has(key) && cells.live.get(key)?.state !== 'ready') return q; } return 900; };
  const raf = window.requestAnimationFrame.bind(window), motion = L.finish.motion;
  let last;
  window.requestAnimationFrame = f => raf(t => {
    const before = motion.frame, a = performance.now(); f(t);
    if (motion.frame === before || t === last) return;
    const js = performance.now() - a;
    for (const c of cells.live.values()) if (!R.asked.has(c)) R.asked.set(c, a);
    if (R.on && last !== undefined) R.frames.push([+(t - last).toFixed(2), +js.toFixed(2), +D.at.toFixed(1), free(D.at), cells.missing(), L.traffic.v.length]);
    last = t;
  });
  D.go = (from, v) => { D.at = from; D.v = 0; D.want = v; D.still = null; D.clock = null; D.last = 0; };
}

const load = () => os.loadavg()[0].toFixed(1), g = await open('about:blank', { w: 1280, h: 720, channel }), p = g.p; p.setDefaultTimeout(240000); const before = load();
await p.goto(url); await p.waitForFunction(() => window.LDN || document.querySelector('.err'));
if (!await p.evaluate(() => !!window.LDN)) { console.error('Game failed to start. Check the build and WebGL 2 support.'); await g.close(); process.exit(1); }
const system = { platform: process.platform, browser: `${channel} ${g.b.version()}` };
if (way === 'time') {
  system.renderer = await p.evaluate(() => {
    const gl = LDN.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
    return info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
  });
  if (!system.renderer || /swiftshader|llvmpipe|softpipe|swrast|software|basic render driver|basic display adapter|\bwarp\b|gdi generic/i.test(system.renderer)) {
    console.error(`Hardware rendering required. WebGL renderer: ${system.renderer || 'unknown'}`); await g.close(); process.exit(1);
  }
  system.backend = system.renderer.match(/Direct3D\d+|D3D\d+|Metal|Vulkan|OpenGL(?: ES)?/i)?.[0] ?? 'unknown';
}
await p.waitForTimeout(2500); await p.keyboard.press('Enter');
await p.evaluate(k => { LDN.ride(); LDN.fly = null; LDN.A.when('noon'); LDN.A.quality(k); }, quality); await p.waitForTimeout(800); await p.evaluate(() => { LDN.ui?.close?.(); });
const way0 = await p.evaluate(road, NAMES[street]), length = way0.at(-1)[2], v = +kmh / 3.6, from = Math.max(0, Math.min(length - metres - 200, street === 'litoral' ? 300 : (length - metres) / 2)), run = Math.min(metres, length - from - 60);
if (way === 'look') await p.evaluate(() => { LDN.traffic.density = 0; LDN.traffic.clear(); Object.defineProperty(LDN.traffic, 'buses', { get: () => null, set() {} }); });
await p.evaluate(rig, way0);
await p.evaluate(m => { DRIVE.still = m; }, from); await p.waitForTimeout(1500); await p.waitForFunction(() => !LDN.cells.busy && !LDN.cells.missing(), null, { timeout: 120000 }); await p.waitForTimeout(5000);
if (cpu > 1) { const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: cpu }); }

if (way === 'time') {
  await p.evaluate(([m, v]) => { DRIVE.go(m, v); }, [from, v]); await p.waitForTimeout(v / 9 * 1000 + 300); await p.evaluate(() => { REC.on = true; LDN.cells.stats.worst = 0; });
  await p.waitForFunction(m => DRIVE.at >= m, from + run, { polling: 200 }); const R = await p.evaluate(() => { REC.on = false; return { frames: REC.frames, cells: REC.cells, pops: REC.pops, born: REC.born, worst: [LDN.cells.stats.worst, LDN.cells.stats.worstIn], level: LDN.finish.level }; });
  const col = i => R.frames.map(f => f[i]), at = (L, q) => [...L].sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(L.length * q))], dt = col(0), js = col(1), ahead = R.cells.filter(c => c[3]);
  if (!dt.length) { console.error('No frames at speed. Increase --metres.'); await g.close(); process.exit(1); }
  const over60 = dt.filter(d => d > 60).length;
  const sum = { ...system, quality, street, kmh: +kmh, cpu, metres: Math.round(run), frames: dt.length, fps: +(1000 * dt.length / dt.reduce((a, b) => a + b)).toFixed(1),
    mid: at(dt, .5), p95: at(dt, .95), p99: at(dt, .99), longest: Math.max(...dt), over34: dt.filter(d => d > 34).length, over60, over60Pct: +(100 * over60 / dt.length).toFixed(2),
    jsMid: at(js, .5), jsLongest: Math.max(...js), freeAhead: Math.min(...col(3)), nearestShown: ahead.length ? Math.min(...ahead.map(c => c[1])) : null, slowestCell: Math.max(0, ...R.cells.map(c => c[2])), cells: R.cells.length, cellStep: R.worst, cars: at(col(5), .5), born: R.born, appearInSight: R.pops.length, nearestAppearing: Math.min(...R.pops, 999), level: R.level, load: [before, load()], errors: new Set(g.errors.filter(e => !/404/.test(e))).size };
  fs.writeFileSync(path.join(folder, 'run.json'), JSON.stringify({ sum, ...R })); console.log(JSON.stringify(sum));
} else if (way === 'film') {
  await p.evaluate(([m, v, end]) => { const F = LDN.finish, was = F.render.bind(F); let n = 0; window.FILM = []; F.render = (...a) => { const r = was(...a); if (DRIVE.still === null && DRIVE.at < end && n++ % 2 === 0) { const o = new OffscreenCanvas(960, 540); o.getContext('2d').drawImage(LDN.renderer.domElement, 0, 0, 960, 540); FILM.push([performance.now(), o.convertToBlob({ type: 'image/jpeg', quality: .9 })]); } return r; }; DRIVE.go(m, v); }, [from, v, from + run]);
  await p.waitForFunction(m => DRIVE.at >= m, from + run, { polling: 200 }); const n = await p.evaluate(() => FILM.length), times = await p.evaluate(() => FILM.map(f => f[0]));
  for (let i = 0; i < n; i += 40) (await p.evaluate(async i => Promise.all(FILM.slice(i, i + 40).map(async ([, b]) => { const u = new Uint8Array(await (await b).arrayBuffer()); let s = ''; for (let q = 0; q < u.length; q += 8192) s += String.fromCharCode(...u.subarray(q, q + 8192)); return btoa(s); })), i)).forEach((b, k) => fs.writeFileSync(path.join(folder, String(i + k).padStart(5, '0') + '.jpg'), Buffer.from(b, 'base64')));
  fs.writeFileSync(path.join(folder, 'list.txt'), times.map((t, i) => `file '${String(i).padStart(5, '0')}.jpg'\nduration ${((times[i + 1] ?? t + 33) - t) / 1000}`).join('\n')); console.log(`${street} ${kmh} km/h: ${n} pictures in ${folder}`);
} else {
  await p.evaluate(([m, v, end]) => { const F = LDN.finish, was = F.render.bind(F); window.SHOTS = []; let next = m + 200; window.keep = async () => { const o = new OffscreenCanvas(1280, 720); o.getContext('2d').drawImage(LDN.renderer.domElement, 0, 0, 1280, 720); return o.convertToBlob({ type: 'image/png' }); }; F.render = (...a) => { const r = was(...a); if (DRIVE.still === null && DRIVE.at >= next && next <= end) { next += 100; SHOTS.push({ at: DRIVE.at, clock: LDN.clock, a: keep() }); } if (window.WANT) { const q = WANT; window.WANT = null; q(keep()); } return r; }; DRIVE.go(m, v); }, [from, v, from + run]);
  await p.waitForFunction(m => DRIVE.at >= m, from + run, { polling: 200 }); const n = await p.evaluate(async () => { for (const s of SHOTS) s.a = await s.a; return SHOTS.length; });
  const save = async (k, i) => fs.writeFileSync(path.join(folder, `${String(i).padStart(2, '0')}-${k}.png`), Buffer.from(await p.evaluate(async ([k, i]) => { const u = new Uint8Array(await SHOTS[i][k].arrayBuffer()); let s = ''; for (let q = 0; q < u.length; q += 8192) s += String.fromCharCode(...u.subarray(q, q + 8192)); return btoa(s); }, [k, i]), 'base64'));
  for (let i = 0; i < n; i++) { await p.evaluate(i => { DRIVE.still = SHOTS[i].at; DRIVE.clock = SHOTS[i].clock; }, i); await p.waitForTimeout(500); await p.waitForFunction(() => !LDN.cells.busy && !LDN.cells.missing() && !LDN.world.busy, null, { timeout: 60000 }); await p.waitForTimeout(3500); await p.evaluate(async i => { SHOTS[i].b = await new Promise(r => window.WANT = r); }, i); await save('a', i); await save('b', i); }
  fs.writeFileSync(path.join(folder, 'shots.json'), JSON.stringify(await p.evaluate(() => SHOTS.map(s => ({ at: s.at, clock: s.clock }))))); console.log(`${street} ${kmh} km/h: ${n} pairs in ${folder}`, [...new Set(g.errors)].filter(e => !/404/.test(e)).slice(0, 3));
}
await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]); process.exit();
