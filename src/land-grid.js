// The grid of heights by itself, without three.js, for workers and tools. In the game ask src/land.js.
/** The file as metres: { x0, z0, nx, nz, h }. For workers and tools too. */
export async function unpack(f) {
  const b = atob(f.h), z = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) z[i] = b.charCodeAt(i);
  const q = new Uint16Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), { nx, nz } = f, h = new Float32Array(nx * nz); if (!(f.step > 0) || q.length !== h.length) throw new Error('land: not the file this game knows');
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (k) q[k] += q[i ? k - 1 : k - nx]; h[k] = q[k] / 64 - 20; } return { x0: f.x0, z0: f.z0, step: f.step, nx, nz, h };
}
/** Height of the ground in metres at world x, z on grid g. The same to a millimetre as landAt() in the shaders: each square is two flat triangles, cut from north-west to south-east. */
export function heightOf(g, x, z) {
  const { nx, nz, h, step } = g; let u = (x - g.x0) / step, v = (z - g.z0) / step; u = u > 0 ? u < nx - 1.001 ? u : nx - 1.001 : 0; v = v > 0 ? v < nz - 1.001 ? v : nz - 1.001 : 0;
  const i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * nx + i, a = h[k], m = p > q ? h[k + 1] : h[k + nx], e = h[k + nx + 1]; return p > q ? a + (m - a) * p + (e - m) * q : a + (m - a) * q + (e - m) * p;
}
/** Metres to the rim of the grid; negative beyond it, where only the horizon knows the heights. */
export const inland = (g, x, z) => Math.min(x - g.x0, z - g.z0, g.x0 + (g.nx - 1) * g.step - x, g.z0 + (g.nz - 1) * g.step - z);

// ---------- cutting
export const BEND = .012; // metres a straight edge may lie off the ground
/** Splits triangles where the ground bends, always on the lines of its grid, so that what is laid on the ground lies on it (within `tol`, and three times that in the middle of a large piece). Where the ground is even nothing is cut. Whether and where an edge is cut depends on that edge alone, so neighbours always agree.
 *  P: x, y, z of every corner; I: three corners to a triangle; more: { name: [array, size] } of what else belongs to a corner. ox, oz: where the mesh stands. tol: how far off the ground an edge may lie. rim: the size of a square tile whose outline is always cut finely, so that a coarse tile meets a fine one without a gap. -> { P, I, more } */
export function cutOn(g, P, I, more, ox, oz, tol, rim) {
  const steps = cutInSteps(g, P, I, more, ox, oz, tol, rim); let r;
  do { r = steps.next(); } while (!r.done);
  return r.value;
}
export function* cutInSteps(g, P, I, more = {}, ox = 0, oz = 0, tol = BEND, rim = 0) {
  const H = (x, z) => heightOf(g, x, z), STEP = g.step, n0 = P.length / 3, names = Object.keys(more), A = [[P, 3], ...names.map(k => more[k])], out = A.map(([a, s]) => { const b = new Float32Array(Math.max(64, n0 * 1.5 | 0) * s); b.set(a); return b; }), ix = [], seen = new Map(), slack = new Map(), name = (a, b) => a < b ? a * 67108864 + b : b * 67108864 + a; let n = n0, p = out[0], room = p.length / 3 | 0;
  const put = (x, z, w) => { if (n >= room) { room *= 2; for (let j = 0; j < out.length; j++) { const o = out[j]; out[j] = new Float32Array(room * A[j][1]); out[j].set(o); } p = out[0]; } for (let j = 0; j < out.length; j++) { const o = out[j], s = A[j][1]; for (let c = 0; c < s; c++) { let v = 0; for (const [i, k] of w) v += o[i * s + c] * k; o[n * s + c] = v; } } p[n * 3] = x; p[n * 3 + 2] = z; return n++; };
  const mid = (a, b) => { // the place on this edge where the ground lies farthest off it, as a new corner; -1 where it is straight enough
    const key = name(a, b), old = seen.get(key); if (old !== undefined) return old; let xa = p[a * 3], za = p[a * 3 + 2], xb = p[b * 3], zb = p[b * 3 + 2]; if (xb < xa || xb === xa && zb < za) { [a, b, xa, za, xb, zb] = [b, a, xb, zb, xa, za]; } // from the western end, whichever way the triangle runs
    const X = xa + ox, Z = za + oz, dx = xb - xa, dz = zb - za, h0 = H(X, Z), dh = H(xb + ox, zb + oz) - h0; const edge = rim && (Math.abs(dx) < .01 && (xa < .02 || xa > rim - .02) || Math.abs(dz) < .01 && (za < .02 || za > rim - .02)); let best = slack.get(key) ?? (edge ? BEND / 3 : tol), at = -1; for (let f = 0; f < 3; f++) { const u = (f === 0 ? X : f === 1 ? Z : X - Z) / STEP, d = (f === 0 ? dx : f === 1 ? dz : dx - dz) / STEP; if (Math.abs(d) < 1e-6) continue; const lo = Math.min(u, u + d), hi = Math.max(u, u + d); for (let k = Math.ceil(lo); k <= hi; k++) { const t = (k - u) / d; if (t < 1e-3 || t > .999) continue; const e = Math.abs(H(X + dx * t, Z + dz * t) - h0 - dh * t); if (e > best) { best = e; at = t; } } }
    const m = at < 0 ? -1 : put(xa + dx * at, za + dz * at, [[a, 1 - at], [b, at]]); seen.set(key, m); return m; };
  if (rim) { const once = new Set(); for (let i = 0; i < I.length; i++) { const k = name(I[i], I[i % 3 === 2 ? i - 2 : i + 1]); if (!once.delete(k)) once.add(k); } for (const k of once) slack.set(k, BEND / 3); } // outlines finer still: beyond them lies another layer with corners of its own
  const todo = []; let triangles = 0; for (let t = 0; t < I.length; t += 3) { todo.push(I[t], I[t + 1], I[t + 2]); while (todo.length) {
    if (++triangles % 256 === 0) yield;
    const c = todo.pop(), b = todo.pop(), a = todo.pop(); let l = -1, cut = null; for (const [q, r, s] of [[a, b, c], [b, c, a], [c, a, b]]) { const m = mid(q, r); if (m < 0) continue; const e = (p[q * 3] - p[r * 3]) ** 2 + (p[q * 3 + 2] - p[r * 3 + 2]) ** 2; if (e > l) { l = e; cut = [q, m, s, m, r, s]; } } // the longest side first: the new edge is shorter than it. But a splinter beside an edge that is only just straight enough would be cut for ever; so inside splinters each new edge is allowed a little more than the ones around it. What an edge is allowed is settled when it is made, for the triangles on both its sides: no slits
    if (cut) {
      const [q, m, s, , r] = cut, give = slack.get(name(q, r)); if (give) { slack.set(name(q, m), give); slack.set(name(m, r), give); } const thin = Math.abs((p[b * 3] - p[a * 3]) * (p[c * 3 + 2] - p[a * 3 + 2]) - (p[c * 3] - p[a * 3]) * (p[b * 3 + 2] - p[a * 3 + 2])) < .6 * Math.sqrt(l);
      if (thin) slack.set(name(m, s), 1.5 * Math.max(tol, give || 0, slack.get(name(r, s)) || 0, slack.get(name(s, q)) || 0)); todo.push(...cut); }
    else { const xa = p[a * 3], xb = p[b * 3], xc = p[c * 3], za = p[a * 3 + 2], zb = p[b * 3 + 2], zc = p[c * 3 + 2], area = Math.abs((xb - xa) * (zc - za) - (xc - xa) * (zb - za)); if (area > 300) { const x = (xa + xb + xc) / 3, z = (za + zb + zc) / 3; if (Math.abs(H(x + ox, z + oz) - (H(xa + ox, za + oz) + H(xb + ox, zb + oz) + H(xc + ox, zc + oz)) / 3) > tol * 3) { const m = put(x, z, [[a, 1 / 3], [b, 1 / 3], [c, 1 / 3]]); todo.push(a, b, m, b, c, m, c, a, m); continue; } } ix.push(a, b, c); } } }
  return { P: p.slice(0, n * 3), I: ix, more: Object.fromEntries(names.map((k, j) => [k, [out[j + 1].slice(0, n * A[j + 1][1]), A[j + 1][1]]])) };
}
/** Makes the triangles of a level piece of ground compact, by turning the diagonal of any two that would be better the other way (Lawson). The map comes in splinters up to a tile long, and a splinter crosses a hundred bends of the ground. Only corners of the same height take part. Gives a new list of corners; the outline stays. */
export function compact(P, I) {
  const n = P.length / 3, spot = new Map(), one = Int32Array.from({ length: n }, (_, i) => { const k = P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2]; if (!spot.has(k)) spot.set(k, i); return spot.get(k); }), T = Int32Array.from(I, i => one[i]), E = new Map(), key = (a, b) => a < b ? a * n + b : b * n + a, todo = []; for (let i = 0; i < T.length; i++) { const t = i / 3 | 0, k = key(T[i], T[i % 3 === 2 ? i - 2 : i + 1]), e = E.get(k); if (!e) E.set(k, [t, -1]); else if (e[1] < 0) { e[1] = t; todo.push(k); } else { e[0] = e[1] = -1; } }
  const X = i => P[i * 3], Z = i => P[i * 3 + 2], turn = (a, b, c) => (X(b) - X(a)) * (Z(c) - Z(a)) - (X(c) - X(a)) * (Z(b) - Z(a)), other = (t, a, b) => { for (let i = 0; i < 3; i++) { const v = T[t * 3 + i]; if (v !== a && v !== b) return v; } return -1; }; let left = T.length * 6;
  while (todo.length && left-- > 0) { const k = todo.pop(), e = E.get(k); if (!e || e[0] < 0 || e[1] < 0) continue; let a = k / n | 0, b = k - a * n; const [t, u] = e, c = other(t, a, b), d = other(u, a, b); if (c < 0 || d < 0 || c === d || P[a * 3 + 1] !== P[b * 3 + 1] || P[c * 3 + 1] !== P[a * 3 + 1] || P[d * 3 + 1] !== P[a * 3 + 1]) continue;
    for (let i = 0; i < 3; i++) if (T[t * 3 + i] === b && T[t * 3 + (i + 1) % 3] === a) { const q = a; a = b; b = q; break; } // t runs a, b, c and u runs b, a, d
    const s = turn(a, b, c) < 0 ? -1 : 1, w1 = turn(c, a, d) * s, w2 = turn(d, b, c) * s; if (w1 <= 1e-4 || w2 <= 1e-4) continue; // the two do not make a convex shape
    const ax = X(a) - X(d), az = Z(a) - Z(d), bx = X(b) - X(d), bz = Z(b) - Z(d), cx = X(c) - X(d), cz = Z(c) - Z(d), inside = ((ax * ax + az * az) * (bx * cz - cx * bz) - (bx * bx + bz * bz) * (ax * cz - cx * az) + (cx * cx + cz * cz) * (ax * bz - bx * az)) * s; if (inside <= 1e-3 || E.has(key(c, d))) continue;
    T.set([c, a, d], t * 3); T.set([d, b, c], u * 3); E.delete(k); E.set(key(c, d), [t, u]); const m = E.get(key(a, d)), q = E.get(key(b, c)); if (m) m[m[0] === u ? 0 : 1] = t; if (q) q[q[0] === t ? 0 : 1] = u; todo.push(key(a, d), key(b, c), key(a, c), key(b, d)); }
  return T;
}
