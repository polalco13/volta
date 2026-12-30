// What everything in the penthouse is made of. Each material and each picture is made when it is first asked for.
import * as T from 'three';
import { aloof } from '../land.js';
import { U } from '../data.js';
import { FLAT, FRAME, LIFT, STAIR } from './place.js';
import * as paint from './paint.js';

/** name: [painter, width, height, metres one copy covers (none: laid on once)] */
const PICTURES = {
  grain: [paint.grain, 512, 512, 1.4],
  boards: [paint.boards, 1024, 1024, 2.6],
  weave: [paint.weave, 128, 128, 0.32],
  marble: [paint.marble, 1024, 1024, 2.8],
  paving: [paint.paving, 512, 512, 2],
  tiles: [paint.tiles, 256, 256, 0.8],
  pictures: [paint.pictures, 1024, 512],
  hall: [paint.hall, 1024, 880],
  sign: [paint.sign, 1024, 58],
  spot: [paint.spot, 64, 64],
};

/** The game's light takes the flat for a roof in the open. In here each spot gets its share of the sky through the three glass fronts instead, what the floors throw back, and the lamps after dark. */
const n = v => v.toFixed(2),
  ROOM = `{
  vec3 m = mat3(uOwn) * lN, q = (uOwn * vec4(lW, 1.)).xyz + m * .06;
  if (abs(q.z - ${n(LIFT.z)}) < ${n(LIFT.half)} && q.x > ${n(LIFT.x0)} && q.x < ${n(LIFT.x1)} && q.y > -.02 && q.y < ${n(LIFT.high)}) { // the cabin has a light of its own
    reflectedLight.indirectDiffuse = diffuseColor.rgb * vec3(1., .8, .58) * (.5 + .22 * q.y); reflectedLight.indirectSpecular *= .5;
    totalEmissiveRadiance += diffuseColor.rgb * metalnessFactor * vec3(1., .78, .54) * .35;
  } else if (abs(q.x) < ${n(FLAT.x)} && abs(q.z) < ${n(FLAT.z)} && q.y > -.05 && q.y < ${n(FLAT.top)}) {
    float reach = q.z > ${n(STAIR.head)} ? 5.5 : 3.6;
    vec3 far = vec3(q.x + ${n(FLAT.x)}, ${n(FLAT.z)} - q.z, q.z + ${n(FLAT.z)}) / reach, to = .5 + .5 * vec3(-m.x, m.z, -m.z);
    float open = dot(to / (1. + far * far), vec3(1., .85, .7));
    bool bath = q.x > 1.5 && q.z < -1.8 && q.y > ${n(FLAT.upper - 0.1)};
    open = q.z < -7.86 ? 1.25 : bath ? .95 : clamp(.34 + .62 * open, 0., 1.);
    reflectedLight.indirectDiffuse *= open * vec3(1.07, 1., .92) * (1. - .7 * m.y * step(m.y, 0.)); // what the floors throw back is warm, and lights the ceilings. Linen before a window lets the day through
    reflectedLight.indirectSpecular *= open * .8;
    reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .72, .45) * uLamps * (.62 + .2 * m.y) * (bath ? 1.25 : 1.);
  }
}`;
/** Lamp glass: a body by day, a light after dark. */
const LAMP = 'totalEmissiveRadiance += diffuseColor.rgb * (.4 + 2.2 * uLamps);';
/** The pool is lit from below after dark. */
const DEEP = 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.4, .95, 1.) * uLamps * 1.5;';
const RIPPLE = `{ vec3 p = cameraPosition - vViewPosition * mat3(viewMatrix); float t = uTime * .9;
  vec2 d = vec2(cos(p.x * 5.1 + t) + cos(p.x * 2.3 - p.z * 7.7 - t * 1.3), sin(p.z * 4.7 - t * 1.1) + cos(p.z * 3.1 + p.x * 8.3 + t * .8)) * .028;
  normal = normalize(normal + (viewMatrix * vec4(d.x, 0., d.y, 0.)).xyz); }`;

export class Finishes {
  /** y: the true height of the living room's floor. */
  constructor(y) {
    this.made = new Map();
    this.pictures = new Map();
    this.own = { value: new T.Matrix4().compose(new T.Vector3(FRAME.x, y, FRAME.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -FRAME.yaw), new T.Vector3(1, 1, 1)).invert() };
    this.lamps = { value: 0 };
  }

  picture(name) {
    let t = this.pictures.get(name);
    if (t) return t;
    const [draw, w, h, metres] = PICTURES[name],
      sheet = new OffscreenCanvas(w, h);
    draw(sheet.getContext('2d'), w, h);
    t = new T.CanvasTexture(sheet);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    if (metres) {
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.setScalar(1 / metres);
    }
    this.pictures.set(name, t);
    return t;
  }

  /** A solid material: true heights, and the light of the room. */
  solid(o, glow = '', normals = '') {
    const m = aloof(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...o, ...(o.map && { map: this.picture(o.map) }) }));
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uOwn: this.own, uLamps: this.lamps, uTime: U.uTime });
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uOwn; uniform float uLamps, uTime;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normals)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + ROOM + glow);
    };
    m.customProgramCacheKey = () => 'penthouse' + glow.length + '-' + normals.length;
    return m;
  }
  /** A picture that shines by itself. */
  bright(o) {
    const m = aloof(new T.MeshBasicMaterial({ vertexColors: true, ...o, ...(o.map && { map: this.picture(o.map) }) }));
    m.userData.shadow = false;
    return m;
  }

  get(name) {
    let m = this.made.get(name);
    if (!m) {
      this.made.set(name, (m = this.make(name)));
      m.name = 'penthouse ' + name;
      this.tune(name, m);
    }
    return m;
  }
  make(name) {
    const clear = (m, order) => Object.assign(m, { transparent: true, depthWrite: false, userData: { shadow: false, order } });
    switch (name) {
      case 'plain': return this.solid({ roughness: 0.88 });
      case 'china': return this.solid({ roughness: 0.3 });
      case 'metal': return this.solid({ roughness: 0.34, metalness: 0.85 });
      case 'wood': return this.solid({ roughness: 0.62, map: 'grain' });
      case 'boards': return this.solid({ roughness: 0.5, map: 'boards' });
      case 'cloth': return this.solid({ roughness: 0.96, map: 'weave' });
      case 'canvas': return this.solid({ roughness: 0.96, map: 'weave', side: T.DoubleSide });
      case 'marble': return this.solid({ roughness: 0.28, map: 'marble' });
      case 'paving': return this.solid({ roughness: 0.82, map: 'paving' });
      case 'tiles': return this.solid({ roughness: 0.25, map: 'tiles' }, DEEP);
      case 'leaf': return this.solid({ roughness: 0.72, side: T.DoubleSide });
      case 'picture': return this.solid({ roughness: 0.75, map: 'pictures' });
      case 'mirror': return this.solid({ roughness: 0.05, metalness: 1 });
      case 'lamp': return this.solid({ roughness: 0.5 }, LAMP);
      case 'pane': return Object.assign(this.solid({ roughness: 0.1, metalness: 0.55 }), { userData: { shadow: false } });
      case 'glass': return clear(this.solid({ roughness: 0.04, opacity: 0.13 }), 4);
      case 'water': return clear(this.solid({ roughness: 0.07, opacity: 0.62 }, '', RIPPLE), 3);
      case 'light': return this.bright({});
      case 'hall': return this.bright({ map: 'hall' });
      case 'sign': return this.bright({ map: 'sign' });
      case 'shade': return Object.assign(clear(this.bright({ map: 'spot', color: 0x000000, opacity: 0.42 }), 1), { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      case 'pool': return Object.assign(clear(this.bright({ map: 'spot', color: 0xffb662 }), 2), { blending: T.AdditiveBlending });
    }
    throw new Error('penthouse: no finish ' + name);
  }

  /** dusk: 0 by day, 1 at night. */
  light(dusk) {
    if (this.dusk === dusk) return;
    this.dusk = dusk;
    this.lamps.value = dusk;
    for (const [name, m] of this.made) this.tune(name, m);
  }
  tune(name, m) {
    const dusk = this.dusk ?? 0;
    if (name === 'light') m.color.setScalar(1.5 + 1.1 * dusk);
    if (name === 'hall') m.color.setScalar(0.5 + 0.75 * dusk);
    if (name === 'sign') m.color.setScalar(0.8 + 0.9 * dusk);
    if (name === 'pool') m.opacity = 0.34 * dusk;
  }

  dispose() {
    for (const m of this.made.values()) m.dispose();
    for (const t of this.pictures.values()) t.dispose();
  }
}
