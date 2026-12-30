// The picture under water: one more pass between the drawn world and the memory of the last pictures (src/light/finish.js), only while the eye is in the sea or just over it.
// For each dot it works out how far the light has come through water. The bottom fades into the colour of the sea and wears the net of light that the waves throw; upwards the surface is a mirror, but for a round window straight above, through which the sky shows.
import * as THREE from 'three';
import { U } from '../../data.js';
import { L } from '../../light/chunks.js';
import { pass, v, v2 } from '../../light/pass.js';

/** How much the sky and the sun lend to the light under water. */
const SKY = 0.9,
  SUN = 0.25;
const bright = (c) => 0.3 * c.x + 0.59 * c.y + 0.11 * c.z;

export class Under {
  constructor(finish) {
    this.finish = finish;
    this.m = pass(
      { tC: v(null), tD: v(null), nf: v2(), P: v2(), turn: v(new THREE.Matrix3()), eye: v(new THREE.Vector3()), top: v(0), time: U.uTime, kept: v(0), light: v(1), shine: v(0), sun: v(new THREE.Vector3(0, 1, 0)), body: v(new THREE.Vector3(0.03, 0.17, 0.2)) },
      `uniform sampler2D tC; uniform highp sampler2D tD; uniform vec2 nf, P; uniform mat3 turn; uniform vec3 eye, body, sun; uniform float top, time, light, shine, kept;
      float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float hill(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1., 0.)), f.x), mix(dice(i + vec2(0., 1.)), dice(i + 1.), f.x), f.y); }
      /** The net of light on the bottom: where two moving ridges cross. */
      float net(vec2 p) { p += .35 * vec2(hill(p * .9 + time * .23), hill(p * .9 + 7. - time * .19)); float a = 1. - abs(2. * hill(p * 1.5 + time * .31) - 1.), b = 1. - abs(2. * hill(p.yx * 1.9 - time * .27 + 31.) - 1.); return pow(a * .55 + b * .55, 5.); }
      void main() {
        vec4 raw = texture2D(tC, u); vec3 way = vec3((u * 2. - 1.) * P, -1.), dir = normalize(turn * way);
        // the water's line across the glass, a hand's breadth before the eye
        float line = top + .004 * sin(u.x * 9. + time * 1.8) + .002 * sin(u.x * 23. - time * 2.6) - (eye.y + (turn * way).y * .1);
        if (line < -.005) { gl_FragColor = raw; return; }
        float d = texture2D(tD, u).r * 2. - 1., far = 2. * nf.x * nf.y / (nf.y + nf.x - d * (nf.y - nf.x)) * length(way), deep = max(top - eye.y, 0.);
        float up = dir.y > .001 ? max(deep, .02) / dir.y : 1e5, wet = min(far, up); vec3 at = eye + dir * wet;
        float lit = light * exp(-deep * .05);
        vec3 water = body * lit * mix(vec3(.34, .5, .68), vec3(1.35, 1.2, 1.1), smoothstep(-.75, .6, dir.y)); // blue and dark below, green and light above
        vec3 c = raw.rgb;
        if (up < far) {
          // the surface from below, leaning with small waves
          vec2 w = at.xz, e = vec2(.12, 0.); float k = 1. / (1. + wet * .12);
          #define SWELL(p) (hill((p) * 1.1 + time * .5) * .7 + hill((p) * 2.7 - time * .7) * .3)
          float h = SWELL(w); vec3 n = normalize(vec3((SWELL(w + e.xy) - h) * 2.6 * k, 1., (SWELL(w + e.yx) - h) * 2.6 * k));
          float over = dot(dir, n), open = smoothstep(.0, .3, 1. - 1.769 * (1. - over * over));
          vec3 sky = vec3(.10, .155, .17) * light; vec3 out_ = normalize(refract(dir, -n, 1.33) + vec3(0., 1e-4, 0.)); sky += vec3(1., .95, .8) * light * shine * (pow(max(dot(out_, sun), 0.), 90.) * 1.6 + pow(max(dot(out_, sun), 0.), 8.) * .12);
          c = mix(water * (1.1 + .55 * (h - .5) * k), sky, open);
        } else c *= 1. + 3.2 * net(at.xz) * shine * exp(-(top - at.y) * .13) * exp(-far * .05) * smoothstep(0., .25, top - at.y);
        // red goes first; then everything goes into the colour of the water
        c *= exp(-(wet + max(top - at.y, 0.)) * vec3(.075, .018, .014)); float murk = max(wet - 2.2, 0.); c = mix(water, c, exp(-murk * .11));
        // shafts of sun, slowly crossing
        { vec3 side = normalize(cross(sun, vec3(.3, 0., .95))), q2 = cross(sun, side); float s = 0.; for (int i = 1; i < 5; i++) { vec3 p = eye + dir * min(wet, 14.) * (float(i) - .5) / 4.; s += hill(vec2(dot(p, side), dot(p, q2)) * .8 + time * .06); } s = smoothstep(.5, .8, s / 4.); c += body * lit * s * shine * .55 * smoothstep(0., 7., wet) * smoothstep(-.6, .5, dir.y); }
        // the line itself: a dark, thin edge
        c *= 1. - .55 * smoothstep(.005, 0., line);
        // nothing down here is sky, whatever was drawn: the sky is developed in its own way, and its edge would show through the water (note() in steady.js)
        gl_FragColor = vec4(mix(raw.rgb, c, smoothstep(-.005, 0., line)), kept > .5 ? mod(raw.a, 16.) + 64. * step(64., raw.a) : 0.);
      }`
    );
    this.draw = (from, depth, camera) => this.lay(from, depth, camera);
    // made beside the game, so that the first dive does not stop the picture
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(), this.m));
    finish.r.compileAsync?.(scene, new THREE.Camera()).catch(() => {});
  }
  /** top: height of the water at the eye, or null when the eye is well out of it. */
  set(top) {
    this.top = top;
    if (top !== null) this.finish.under = this.draw;
    else if (this.finish.under === this.draw) this.finish.under = null;
  }
  lay(from, depth, camera) {
    const { width: w, height: h } = from,
      m = this.m.uniforms,
      { lSun, lSunC, lSky } = L,
      t = Math.tan((camera.fov * Math.PI) / 360);
    if (this.to?.width !== w || this.to?.height !== h) {
      this.to?.dispose();
      this.to = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, type: THREE.HalfFloatType });
    }
    m.P.value.set(t * camera.aspect, t);
    m.nf.value.set(camera.near, camera.far);
    m.turn.value.setFromMatrix4(camera.matrixWorld);
    m.eye.value.setFromMatrixPosition(camera.matrixWorld);
    m.sun.value.set(lSun.value.x, Math.max(0.2, lSun.value.y), lSun.value.z).normalize();
    const high = lSun.value.w > 0 ? Math.max(0, lSun.value.y) : 0;
    m.light.value = Math.max(0.08, SKY * bright(lSky.value) + SUN * bright(lSunC.value) * high * 3.14); // the lamps of the promenade leave a little of it at night
    m.shine.value = high * (1 - U.uWet.value);
    this.finish.draw(this.m, this.to, { tC: from.texture, tD: depth, top: this.top, kept: this.finish.old ? 1 : 0 });
    return this.to;
  }
  dispose() {
    this.set(null);
    this.to?.dispose();
    this.m.dispose();
  }
}
