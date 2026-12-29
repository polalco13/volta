// Sky, sun, clouds, haze and rain. How light falls on things is in src/light/chunks.js, the finishing pass in src/light/finish.js; docs/LIGHT.md explains them. The clouds are photographs (public/data/sky-*.webp), with a drawn sky until they arrive.
import * as THREE from 'three';
import { U, lerp, clamp, hash } from './data.js';
import { L, HAZE } from './light/chunks.js';
import { Town, Walls } from './light/town.js'; import { Kept, shadeless } from './light/kept.js'; import { Casters } from './light/casters.js';
import { Finish, LOOK } from './light/finish.js';
import { Beams } from './light/beams.js'; import { Rain } from './light/rain.js'; import { Around } from './light/around.js'; import { picture, fetchSkies, meanOf, EVEN, STOPS } from './light/pictures.js'; import { H, LAND, landUniforms } from './land.js';
import { above } from './sticky.js'; import { TIMES } from './light/hours.js';
export { Finish };

export { TIMES };

const PHOTOS = ['morning', 'noon', 'golden', 'night', 'rain'], PAD = 16 / 4096, SOFT = 1.3, LATE = 800;
const COLOURS = ['sun', 'zen', 'hor', 'glow'], RAD = Math.PI / 180;
const smooth = t => t * t * (3 - 2 * t), byte = (a, b, t) => [16, 8, 0].reduce((v, s) => v | Math.round(lerp(a >> s & 255, b >> s & 255, t)) << s, 0);
/** PAD: the overlap at both ends of a photograph. SOFT: seconds a change of light takes. LATE: ms it waits for its photograph.
 *  blend: any two lights in the form of TIMES, mixed: every number, the colours (as 0xrrggbb) by their parts, and the look. What is no number stays that of a. */
export function blend(a, b, t) { const o = {}; for (const k in a) { const u = a[k], v = b[k]; o[k] = COLOURS.includes(k) ? byte(u, v, t) : typeof u === 'number' && typeof v === 'number' ? lerp(u, v, t) : k === 'look' && v ? blend(u, v, t) : u; } return o; }
const apart = (a, b) => Math.hypot(a.az - b.az, a.el - b.el) > 8;
/** The light between two moments of the day. The sun goes out in one place before it comes up in the other, as if a cloud passed: to sweep it over the city in a second sent flashes of sunshine through every street. */
function between(a, b, k) { const T = blend(a, b, k); if (apart(a, b)) { const q = k < .5 ? a : b; T.seen = smooth(Math.abs(k - .5) * 2); T.az = q.az; T.el = q.el; T.sun = q.sun; T.si = q.si * T.seen; } return T; }
/** An entry of TIMES with what follows from it: how strong the light from above is that knows no walls, how pale, and how much of sun or moon is seen. */
const whole = t => ({ ...structuredClone(t), hemi: t.night > .5 ? .3 : .12, pale: t.night ? 0 : .6, seen: 1 });
/** Under rain every colour goes towards grey. */
const washed = (c, wet) => { const q = new THREE.Color(c), l = q.r * .3 + q.g * .59 + q.b * .11; return q.lerp(new THREE.Color(l, l * 1.01, l * 1.04), wet * .85); };
const horizonOf = (T, wet) => washed(T.hor, wet).multiplyScalar(lerp(1, .74, wet));
/** How a photograph hangs under this light: which way it is turned, how bright it is and how strongly it lights the town. */
const hanging = (T, wet) => ({ turn: T.az * RAD, eg: T.eg / (wet > .5 ? lerp(1, .9, T.night) : 1), pg: wet > .5 ? new THREE.Vector3().setFromColor(horizonOf(T, wet)).multiplyScalar(lerp(1.15, 2.4, T.night)) : new THREE.Vector3(...(Array.isArray(T.pg) ? T.pg : [T.pg, T.pg, T.pg])) });

export class Sky {
  constructor(renderer, scene, noise) {
    shadeless(renderer); this.r = renderer; this.scene = scene; this.wet = 0; this.wetTo = 0; this.open = false;
    this.u = { lGlow: L.lGlow, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 1, 0) }, cov: { value: .5 }, grey: { value: 0 }, env: { value: 0 }, night: U.uNight, t: U.uTime, tN: { value: noise }, tP: { value: noise }, pic: { value: 0 }, turn: { value: 0 }, pg: { value: new THREE.Vector3(1, 1, 1) }, eg: { value: 1 }, gP: { value: EVEN }, gQ: { value: EVEN }, tQ: { value: noise }, turnQ: { value: 0 }, pgQ: { value: new THREE.Vector3(1, 1, 1) }, egQ: { value: 1 }, over: { value: 0 }, seen: { value: 1 }, haze: { value: new THREE.Color() }, stars: { value: 1 } /* the film may put them out: they are square, close up */ };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 zen, hor, glow, sunC, dir; uniform float stars, cov, grey, night, t, env, pic, turn, eg, turnQ, egQ, over, seen; uniform vec3 pg, pgQ, haze; uniform vec4 lGlow; uniform sampler2D tN, tP, tQ, gP, gQ; ${HAZE}
      float cl(vec2 p) { return texture2D(tN, p).r * .55 + texture2D(tN, p * 2.7 + .3).g * .28 + texture2D(tN, p * 7.1).r * .12 + texture2D(tN, p * 19.).a * .05; }
      vec3 photo(sampler2D tP, sampler2D gP, vec3 v, float s, float turn) { // clouds sway a little with the wind, but never next to the sun
        v = normalize(v + vec3(.8, 0., .6) * .07 * sin(t * .009) * (v.y + .04) * (1. - smoothstep(.8, .985, s))); vec2 q = vec2(fract((atan(v.x, -v.z) - turn) / 6.2831853 + .5) * ${(1 - 2 * PAD).toFixed(7)} + ${PAD.toFixed(7)}, clamp(1. - asin(clamp(v.y, 0., 1.)) / 1.5707963, .0005, .9995));
        vec3 p = texture2D(tP, q).rgb + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; return p * p * 1.8 * exp2(texture2D(gP, q).r * mix(${(STOPS * .6).toFixed(1)}, ${STOPS.toFixed(1)}, env)); }
      vec3 drawn(vec3 v, float y, float s) { vec3 c = mix(hor, zen, 1. - exp(-y * 3.6)); c += glow * (pow(s, 6.) * .22 + pow(s, 48.) * .4) * (1. - grey * .8) * (1. - night * .6);
        c += sunC * seen * smoothstep(.99965, .9998, s) * 26. * (1. - grey) * (1. - night * .75);
        if (night > .5) { vec3 g = floor(v * 260.); float st = fract(sin(dot(g, vec3(12.98, 78.23, 37.7))) * 43758.5); c += vec3(.8, .85, 1.) * step(.9988, st) * .35 * y; }
        if (v.y > .012) { vec2 p = v.xz / (v.y + .11) * .062 + t * .00016; float n = cl(p), k = mix(cov, .3, grey), a = smoothstep(k, k + .17, n), n2 = cl(p + dir.xz * .012), sh = clamp((n - n2) * 6. + .62, 0., 1.); vec3 lit = mix(mix(hor, zen, .3) * .82, sunC * .62 + hor * .42, sh); lit = mix(lit, vec3(dot(hor, vec3(.33))) * mix(.62, .96, sh), grey); lit += glow * pow(s, 5.) * .3 * (1. - a * .6); lit *= mix(1., .55, night); c = mix(c, lit, a * smoothstep(.012, .13, v.y) * .95); } return c; }
      void main() { vec3 v = normalize(d), c = vec3(0.); float y = max(v.y, 0.), s = max(dot(v, dir), 0.); if (pic < 1.) c = drawn(v, y, s);
        if (pic > 0.) { vec3 g = mix(pg, pgQ, over), p = photo(tP, gP, v, s, turn) * pg; if (over > 0.) p = mix(p, photo(tQ, gQ, v, s, turnQ) * pgQ, over); float q = length(v - dir), k = seen * (1. - grey) * (1. - night * .75);
          if (night > .5) { vec3 f = floor(v * 260.); float st = fract(sin(dot(f, vec3(12.98, 78.23, 37.7))) * 43758.5); p += stars * smoothstep(.5, .6, night) * vec3(.8, .85, 1.) * step(.9988, st) * .3 * y * (1. - smoothstep(.3, .46, dot(p / g, vec3(.3, .59, .11)))); }
          if (env > .5) p *= mix(eg, egQ, over); else { float b = dot(p / g, vec3(.3, .59, .11)), up = 1. - night, low = 1. - smoothstep(.15, .55, dir.y); p = mix(p, g * 1.1, grey * .5 * up) * (1. + .35 * grey * up); // the small file could not hold how bright a sunlit cloud is, but a clear sky must not turn white; air near the ground is pale
            p *= mix(1., 1.12, up); p = mix(p, vec3(dot(p, vec3(.3, .59, .11))) * mix(vec3(1., 1.02, 1.05), hor / dot(hor, vec3(.3, .59, .11)), .7) * 1.25, up * (.42 * exp(-y * 5.) + .1) * (1. - .5 * low)); p = mix(p, mix(vec3(1.), glow, .45) * 1.7, up * seen * (1. - grey) * (.26 * pow(s, 12.) + .03 * pow(s, 2.)) * (1. - .75 * low)); p += sunC * k * (smoothstep(.0088, .0068, q) * 26. + (exp(-q * 60.) * 7. * up + exp(-q * 85.) * 1.6 * night + exp(-q * 13.) * mix(1.1, .45, night) + exp(-q * 4.) * .16 * up) * (1. - night * .7)); }
          c = mix(c, p, pic); } if (env < .5) c = mix(c, hazeAt(v, haze, dir, lGlow), exp(-y * 16.)); else c = mix(c, haze, exp(-y * 20.));
        if (v.y < 0.) c = haze; if (env > .5) { float l = dot(c, vec3(.3, .59, .11)); c = mix(c, vec3(l) * vec3(1.04, 1., .95), mix(.5, .28, pic)); if (v.y < 0.) c = mix(c, vec3(dot(hor, vec3(.33))) * vec3(.34, .31, .27) * mix(1., .6, night), smoothstep(0., -.25, v.y)); } gl_FragColor = vec4(c, 1.); }` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const sh = this.sun.shadow; sh.mapSize.set(4096, 4096); sh.camera.near = 1; sh.camera.far = 900; sh.bias = -.00018; sh.normalBias = .035; sh.radius = 2.2; scene.add(this.sun, this.sun.target); this.half = 0; this.setReach(82);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x665f55, .3); scene.add(this.hemi); scene.fog = new THREE.FogExp2(0xffffff, .0005);
    this.around = new Around(renderer, scene); this.envScene = new THREE.Scene(); this.envDome = new THREE.Mesh(this.dome.geometry, this.dome.material); this.envDome.frustumCulled = false; this.envScene.add(this.envDome);
    this.rain = new Rain(); scene.add(this.rain); this.beams = new Beams(scene); this.pics = new Map(); this.mean = {}; this.show = 0; this.set('morning', 0); this.live = true;
  }
  setReach(h) { if (h === this.half) return; this.half = h; const c = this.sun.shadow.camera; c.left = c.bottom = -h; c.right = c.top = h; c.updateProjectionMatrix(); }
  /** Makes the town's light map, empty; the cells fill it. what: { cells, houses, world }, whose shadows are kept; without them only the far ones are (the film). */
  raise(props, streets, cells, what) { this.town = new Town(this.r, props, streets, cells.all); this.far = new Kept(this.r, this.scene, this.sun, what && new Casters({ scene: this.scene, cells, props, ...what }), new Walls(this.town).sc, !what); this.kept = what && this.far; this.town.sun(this.dir, true); this.halo = new Set(); const s = this.halos([]); s.visible = false; this.scene.add(s); /* so that its shader is made while loading */ }
  *add(c) {
    c.group.userData.still = true; yield* this.town.add(c); if (!c.K.lamp.length) return;
    c.halo = c.put(this.halos(c.K.lamp)); c.halo.visible = U.uNight.value > .5; this.halo.add(c.halo);
    c.extinguish = lamp => {
      const i = c.K.lamp.indexOf(lamp);
      if (i >= 0) {
        const positions = c.halo.geometry.attributes.a;
        positions.setY(i, -10000); positions.needsUpdate = true;
      }
      if (!this.town.todo.includes(c)) this.town.todo.push(c);
    };
  }
  *remove(c) { yield* this.town.remove(c); this.halo.delete(c.halo); c.halo = c.extinguish = null; }
  shown(c) { this.town.shown(c); if (c.halo) c.halo.visible = U.uNight.value > .5; }
  /** The light of TIMES[key] with this much rain, at once. */
  set(key, wet = this.wetTo) {
    U.uPavingWet.value = wet;
    this.aim(key, wet); this.way = null; this.done = this.goal; this.u.over.value = 0; this.put(this.goal.T, wet); this.town?.sun(this.dir); this.bend = this.due = null; if (this.kept) this.kept.stale = true;
    const p = this.pics.get(this.id); if (p?.isTexture) this.hang(p, 1); else { this.worn = this.id; this.turned(hanging(this.goal.T, wet)); this.u.pic.value = this.show = this.at = 0; this.tint(); this.light(); if (this.live) this.load(); }
  }
  /** The same, softly: sun, sky, lamps and rain go over in a second and a bit. At once until `open` is set (src/main.js, when the game is first seen) and while a tool holds the game. */
  change(key, wet = this.wetTo) { if (!this.open || !this.live || performance.now() - this.last > 300) return this.set(key, wet); this.aim(key, wet); this.asking = performance.now(); if (!this.pics.has(this.id)) this.load(); }
  aim(key, wet) { this.key = key; this.t = TIMES[key]; this.wetTo = wet; this.id = wet > .5 ? 'rain' : key; this.goal = { T: whole(this.t), wet, id: this.id, sun: [this.t.az, this.t.el] }; }
  /** The sun has moved on by itself (src/play/day.js: every ten minutes): shadows, bounced light and the light on the walls go over together, within some seconds. False while the light is changing anyway. */
  lean(az, el) {
    if (this.way || this.goal !== this.done || this.bend) return false; const T = this.now, to = { az, el }, d = this.stand(new THREE.Vector3(), to); if (!this.kept?.on || d.dot(this.kept.now[0].d) > .999999) { this.veer(az, el); this.town?.sun(this.dir); return true; } this.bend = { az: T.az, el: T.el, to }; this.kept.turn(d); this.town.drift(d); return true;
  }
  /** Turns the sun, its light and its photograph, but no shadows. */
  veer(az, el) { for (const T of [this.now, this.done.T]) { T.az = az; T.el = el; } const d = this.stand(this.dir); this.u.dir.value.copy(d); this.u.turn.value = az * RAD; Object.assign(L.lSun.value, { x: d.x, y: d.y, z: d.z }); }
  /** A frame of the way to the next place of the sun. */
  drift() { const B = this.bend, k = this.kept.turned, s = smooth(k); if (!k) return; const go = ((B.to.az - B.az + 540) % 360) - 180; this.veer(k < 1 ? B.az + go * s : B.to.az, lerp(B.el, B.to.el, s)); if (this.town.ease(s)) this.bend = null; }
  /** Where the sun of the present light stands, as a direction. */
  stand(v, T = this.now) { const az = T.az * RAD, el = T.el * RAD; return v.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); }
  /** Everything but the photograph: T is a light as whole() or between() gives it, wet the rain from 0 to 1. */
  put(T, wet) {
    this.now = T; this.wet = wet; const n = T.night, grey = clamp((wet - .3) / .4, 0, 1); U.uWet.value = wet; U.uNight.value = n; U.uDay.value = 1 - n; this.dir = this.stand(new THREE.Vector3()); this.u.dir.value.copy(this.dir); this.u.seen.value = T.seen;
    this.u.zen.value.copy(washed(T.zen, wet)).lerp(washed(T.hor, wet), wet * .55).multiplyScalar(lerp(1, .72, wet)); this.u.hor.value.copy(horizonOf(T, wet)); this.u.glow.value.set(T.glow); this.u.sunC.value.set(T.sun); this.u.cov.value = T.cloud; this.u.grey.value = wet;
    this.sun.color.set(T.sun); this.sun.intensity = T.si * lerp(1, .03, wet); this.hemi.color.copy(this.u.zen.value).lerp(this.u.hor.value, .5); this.hemi.color.lerp(new THREE.Color(1, 1, 1).multiplyScalar(.7), T.pale); this.hemi.intensity = T.hemi; this.scene.fog.color.copy(this.u.hor.value).lerp(this.u.zen.value, .12); this.fog = lerp(T.fog, .0004, wet); this.scene.fog.density = this.fog; this.exposure = T.exp * lerp(1, 1.6, wet * (1 - n)); this.scene.environmentIntensity = T.amb * lerp(1, 1.32, wet);
    this.u.haze.value.copy(this.scene.fog.color); const dry = 1 - wet * .92, gl = L.lGlow.value, sc = this.sun.color, si = this.sun.intensity; L.lSun.value.set(this.dir.x, this.dir.y, this.dir.z, n > .5 ? 0 : si); L.lSunC.value.set(sc.r, sc.g, sc.b).multiplyScalar(si); gl.set(this.u.glow.value.r, this.u.glow.value.g, this.u.glow.value.b, 0).multiplyScalar(T.seen * dry * lerp(.75, .1, n)); this.distance(n, wet); L.lAir.value.set(420, n, wet, 0); /* the haze over the sea and the plain is some hundred metres deep: the tops of the hills stand out of it a little */ L.lSh.value.z = n > .3 ? 8 : 0; Object.assign(LOOK, T.look); LOOK.sat *= lerp(1, .92, grey); LOOK.warm *= lerp(1, .4, grey); LOOK.bloom *= lerp(1, 1.25, grey); this.tint();
    this.rain.visible = wet > .1; for (const h of this.halo || []) h.visible = n > .5;
  }
  /** Sets the air in front of distant buildings: the horizon's colour turned towards the blue overhead and kept as bright as the horizon. Weaker at night, so that lit windows carry, and in rain, whose own haze is thick. */
  distance(night, wet) {
    const luma = c => c.r * .3 + c.g * .59 + c.b * .11, horizon = this.u.hor.value, air = horizon.clone().lerp(this.u.zen.value, .5);
    air.multiplyScalar(luma(horizon) / Math.max(luma(air), 1e-4)); L.lFar.value.set(air.r, air.g, air.b, lerp(1, .35, night) * lerp(1, .5, wet));
  }
  /** How the photograph hangs, or with 'Q' the one that is fading in over it. */
  turned({ turn, pg, eg }, Q = '') { const u = this.u; u['turn' + Q].value = turn; u['pg' + Q].value.copy(pg); u['eg' + Q].value = eg; }
  /** Fetches the photograph that is wanted now. */
  load() {
    const id = this.id; this.asked = true; if (this.pics.has(id)) return; const w = picture(this.r, id, () => this.open && performance.now() - this.last < 300); this.pics.set(id, w);
    w.then(t => { if (this.pics.get(id) !== w || this.id !== id) { t.dispose(); if (this.pics.get(id) === w) this.pics.delete(id); return; } this.pics.set(id, t); if (!this.open || !this.show) this.hang(t, 0); }).catch(() => { if (this.pics.get(id) === w) this.pics.delete(id); });
  }
  /** Fetches the files of the skies that may be chosen next. */
  prepare() { return fetchSkies(PHOTOS); }
  /** Lights the town by this photograph at once and shows it with strength k; follow() fades in what is left. */
  hang(t, k) {
    const g = this.goal; this.pics.delete(this.id); this.pics.set(this.id, t); this.worn = this.id; this.wear('P', t); this.wear('Q', t); this.turned(hanging(g.T, g.wet)); this.spare(); this.u.over.value = 0; this.u.pic.value = 1; this.mean[this.id] ??= t.userData?.mean ?? meanOf(t.image); this.tint(); this.light(); this.u.pic.value = k; this.show = k; this.at = performance.now(); this.asked = true;
  }
  /** Puts a photograph, and with it the range of its light, in the first place ('P') or the one that fades in over it ('Q'). */
  wear(at, t) { this.u['t' + at].value = t; this.u['g' + at].value = t.userData?.range ?? EVEN; }
  /** Two photographs may stay on the graphics card, 16 MB each: the one in the sky and the last one before it. */
  spare() { for (const [i, q] of this.pics) if (this.pics.size > 2 && q.isTexture && q !== this.u.tP.value && q !== this.u.tQ.value) { q.userData.range?.dispose(); q.dispose(); this.pics.delete(i); } }
  /** The mean colour of the sky lights whatever cannot see it, after a bounce or two off the walls. */
  tint() { const u = this.u, of = (id, g) => new THREE.Vector3(...(this.mean[id] || [.42, .47, .52])).multiply(g), W = this.way, a = of(this.worn, u.pg.value); if (W) a.lerp(of(W.goal.id, u.pgQ.value), u.over.value); L.lSky.value.copy(a).multiplyScalar(Math.PI * this.now.amb * .19); }
  /** Takes the light of the sky as it is now for the town; without `now` it waits for around.blend(). */
  light(now = true) { this.u.env.value = 1; this.around.take(this.envScene); this.u.env.value = 0; if (now) this.around.blend(1); }
  /** Starts towards what is wanted now. t: its photograph; without it the old one takes the new light and the right one follows. */
  start(t) {
    const G = this.goal, u = this.u, from = { T: this.now, wet: this.wet }, id = this.worn, h = hanging(G.T, G.wet), old = { tex: u.tP.value, turn: u.turn.value, pg: u.pg.value.clone(), eg: u.eg.value }; if (t) this.mean[G.id] ??= t.userData?.mean ?? meanOf(t.image);
    this.wear('P', t || old.tex); this.worn = t ? G.id : id; this.turned(h); this.put(G.T, G.wet); this.light(false); this.wear('P', old.tex); this.worn = id; this.turned(old); this.wear('Q', t || old.tex); this.turned(h, 'Q'); this.way = { from, goal: t ? G : { ...G, id, bare: true }, t: 0, k: 0, want: G, shade: false, leap: false }; this.put(from.T, from.wet); if (!this.kept) return; this.bend = null; const [az, el] = G.sun; if (apart(from.T, { az, el })) { this.way.leap = true; this.due = null; this.kept.turn(this.stand(new THREE.Vector3(), { az, el }), true); } else { this.due = G.sun; G.T.az = from.T.az; G.T.el = from.T.el; }
  }
  /** A frame of the change. A newer wish waits until this one is through, which then hurries. A sun that has only moved on a little keeps its place until all the rest is done. The shade of the town is worked out beside it and changes at once, just when the sun is out. */
  step(dt) {
    const paving = U.uPavingWet;
    paving.value += clamp(this.wet - paving.value, -dt / 18, dt / 7);
    if (!this.way) { if (this.goal === this.done || this.show > 0 && this.show < 1) return; const t = this.pics.get(this.goal.id), ready = t?.isTexture; if (!ready && !(performance.now() - this.asking > LATE)) return; if (!this.show) { if (ready) { this.done = this.goal; this.put(this.goal.T, this.goal.wet); this.town?.sun(this.dir); this.hang(t, 0); } return; } return this.start(ready ? t : null); }
    const W = this.way, u = this.u; W.t = Math.min(1, W.t + dt / SOFT * (W.want === this.goal ? 1 : 2.5)); if (W.leap && W.t >= .5) { if (this.kept.ready) { this.kept.swap(false); W.leap = false; } else W.t = .499; } const k = smooth(W.t); if (!W.shade && W.t > .16) { W.shade = true; if (!this.due) this.town?.sun(this.stand(new THREE.Vector3(), W.goal.T)); } if (W.shade) this.town?.hurry((W.t - .16) / .34); u.over.value = k; this.put(between(W.from.T, W.goal.T, k), lerp(W.from.wet, W.goal.wet, k)); this.around.blend(W.t === 1 ? 1 : (k - W.k) / (1 - W.k)); W.k = k; if (W.t < 1) return;
    this.wear('P', u.tQ.value); this.turned({ turn: u.turnQ.value, pg: u.pgQ.value, eg: u.egQ.value }); u.over.value = 0; this.way = null; this.done = W.goal; this.worn = W.goal.id; if (W.goal.bare) this.asking = Infinity; this.spare(); this.tint();
  }
  /** The glow in the air round every street lamp, one draw for all; far lamps stay visible as points of light. */
  halos(lamps) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const q = lamps.map(o => [o.x, o.bulb ?? 3.62, o.z, hash(o.id, 71)]), n = q.length, a = new Float32Array(n * 3), c = new Float32Array(n); q.forEach((o, i) => { a.set(o.slice(0, 3), i * 3); c[i] = o[3]; });
    g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('c', new THREE.InstancedBufferAttribute(c, 1)); g.instanceCount = n;
    // alpha is a note to the finishing pass, so it is left alone
    const m = new THREE.Mesh(g, this.mHalo ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { n: U.uNight, w: U.uWet, ...landUniforms }, vertexShader: LAND + 'attribute vec3 a; attribute float c; uniform float w; varying vec2 v; varying vec3 k; void main() { v = position.xy; k = c < .18 ? vec3(1., .42, .12) : c < .55 ? vec3(1., .6, .26) : vec3(1., .8, .56); vec4 p = viewMatrix * vec4(a + vec3(0., landAt(a.xz), 0.), 1.); float d = -p.z; if (d < 1. || d > 600.) { gl_Position = vec4(0., 0., 2., 1.); return; } p.xyz *= 1. - .35 / d; float r = max(1.5 + w * .9, d * .014); p.xy += position.xy * r; k *= smoothstep(1.5, 7., d) * smoothstep(600., 350., d); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 v; varying vec3 k; uniform float n, w; void main() { float d = length(v); if (d > 1.) discard; float e = 1. - d; gl_FragColor = vec4(k * n * smoothstep(.5, .65, n) * (exp(-d * d * 90.) * 2. + e * e * e * (.2 + w * .08)), 0.); }' }));
    m.frustumCulled = false; m.renderOrder = 12; return m;
  }
  follow(at, fx, fz, high = 0) { // keep the shadow box on the rider, snapped to its own texels
    const now = performance.now(); this.step(Math.min(.05, (now - (this.last || now)) / 1000)); this.last = now; if (this.bend) this.drift(); else if (this.due && this.lean(...this.due)) this.due = null; if (!this.asked) this.load(); if (this.at && this.show < 1) { this.show = Math.min(1, (performance.now() - this.at) / 900); this.u.pic.value = this.show * this.show * (3 - 2 * this.show); }
    // the shadow box grows with height in steps of a fourteenth, too small to be seen; it used to jump from 82 to 260 to 900 m
    const want = clamp(high * 6.2, 82, 900); if (Math.abs(want - this.half) > this.half * .07 || want === 82 || want === 900) this.setReach(want); const h = this.half, a = h * .62 * (1 - clamp((high - 9) / 20, 0, 1)), tx = at.x + fx * a, tz = at.z + fz * a, s = h * 2 / (this.res || 4096), d = this.dir; const r = new THREE.Vector3(0, 1, 0).cross(d).normalize(), u = new THREE.Vector3().crossVectors(d, r); const c = new THREE.Vector3(tx, H(tx, tz), tz), cr = Math.round(c.dot(r) / s) * s, cu = Math.round(c.dot(u) / s) * s, cd = c.dot(d); c.copy(r).multiplyScalar(cr).addScaledVector(u, cu).addScaledVector(d, cd);
    this.sun.target.position.copy(c); this.sun.position.copy(c).addScaledVector(d, h > 300 ? 800 : 420); const cam = this.sun.shadow.camera; const f = h > 300 ? 1900 : 900; if (cam.far !== f) { cam.far = f; cam.updateProjectionMatrix(); } if (high < 145) this.sun.shadow.autoUpdate = true; /* the horizon stops the shadow map high up, and starts it again only if a frame falls between 20 and 60 m: after a jump to the street all sun shadows stayed those of the air */
    this.sun.shadow.normalBias = .035 * (h / 82) ** 1.52; this.town?.tick(); this.beams.update(this.cars, at.x, at.z, U.uNight.value > .5 && !above('beams', high, 90)); const q = this.res || 4096; if (this.kept) this.kept.follow(at, { x: fx, z: fz }, high, d, q); else if (high < 200) this.far?.update(at.x + fx * 200, at.z + fz * 200, d); L.lSh.value.x = .5 / h; L.lSh.value.y = 1 / (f - 1); L.lQ.value.set(q > 3500 ? 3 : 1, this.far ? 1 : 0, q > 2500 ? 1 : 0, 1);
    this.scene.fog.density = this.fog;
  }
}
