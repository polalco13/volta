import * as THREE from 'three';
import { COLOURS, FINISH_NAMES, FINISHES, PANES } from '../drive/finishes.js';
import { aloof } from '../land.js';

const vertexShader = `
attribute vec4 aSh;
varying vec3 n, p;
varying float shade;
flat varying int finish;
void main() {
  n = mat3(modelMatrix) * normal;
  #ifdef FLIP_SIDED
    n = -n;
  #endif
  p = (modelMatrix * vec4(position, 1.)).xyz;
  finish = int(aSh.y * 255. + .5);
  shade = aSh.x;
  gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.));
}`;

const fragmentShader = `
varying vec3 n, p;
varying float shade;
flat varying int finish;
uniform sampler2D samples;
uniform vec4 paint, surface;
uniform float metal, through, cabin, flop;
uniform bool painted, indexed;
vec3 studio(vec3 r, float rough) {
  float w = .05 + rough * rough * .45;
  vec3 sky = mix(vec3(1.,.79,.61), vec3(.24,.41,.69), smoothstep(.02,.85,r.y));
  vec3 light = mix(vec3(.048,.051,.067), sky, smoothstep(.06-w,.12+w,r.y));
  float box = 1. - smoothstep(.12, .12+w, abs(r.y - .57));
  light += vec3(1.,1.15,1.4) * box * smoothstep(.3,.55,abs(r.x));
  light += vec3(2.4,1.95,1.65) * smoothstep(.61,.96,r.z) * smoothstep(.1,.45,r.y);
  light += vec3(1.25,1.1,.94) * (1.-smoothstep(.015,.035+w,abs(r.y+.21))) * smoothstep(.7,.93,abs(r.x));
  return light;
}
const vec3 keyDir = normalize(vec3(-.72,.84,-.68));
const vec3 rimDir = normalize(vec3(.5,.4,.7));
vec3 clearcoat(vec3 r, float blur) {
  vec3 sky = mix(vec3(.72,.78,.9), vec3(.21,.32,.55), smoothstep(.08,.84,r.y));
  vec3 ground = mix(vec3(.26,.24,.23), vec3(.025,.027,.035), smoothstep(-.6,-.12,r.y));
  vec3 reflection = mix(ground, sky, smoothstep(.02 - blur,.23 + blur,r.y));
  float softbox = 1. - smoothstep(.014,.073 + blur,abs(r.y - .53));
  float strip = 1. - smoothstep(.005,.062 + blur,abs(r.y + .29));
  float panel = smoothstep(.43,.58,r.z) * (1. - smoothstep(.75,.91,r.z));
  reflection += vec3(4.,4.45,5.) * softbox * smoothstep(.45,.84,abs(r.x));
  reflection += vec3(1.1,1.12,1.16) * strip * smoothstep(.46,.79,abs(r.x));
  reflection += vec3(1.15,1.21,1.33) * panel * smoothstep(-.26,-.04,r.y) * (1. - smoothstep(.09,.15,r.y));
  reflection += vec3(2.8,2.5,2.2) * smoothstep(.58,.8,r.z) * smoothstep(.2,.35,r.y) * (1. - smoothstep(.43,.58,r.y));
  reflection += vec3(14.,11.,8.) * pow(max(dot(r,keyDir),0.),128.);
  reflection += vec3(5.,4.,3.) * pow(max(dot(r,rimDir),0.),68.);
  return reflection;
}
vec3 lacquer(vec3 normal, vec3 r, float nv, float key, float rim) {
  float blur = min(1., length(fwidth(normal)));
  float fresnel = .04 + .96 * pow(max(0., 1. - nv - blur), 5.);
  vec3 ambient = mix(vec3(.12,.115,.11), vec3(.44,.55,.72), normal.y * .5 + .5);
  vec3 direct = vec3(1.05,1.,.98) * key + vec3(1.5,1.04,.78) * rim;
  vec3 pigment = paint.rgb * mix(1. - flop, 1. + flop * .75, nv * nv);
  vec3 base = pigment * (direct + ambient * mix(.65,1.,shade)) * (1. - paint.a * .65);
  base += paint.rgb * paint.a * studio(r, .56) * .65;
  vec3 reflection = clearcoat(r, blur) * smoothstep(.22,.75,shade) * (1. - blur);
  float seam = smoothstep(.16,.68,blur) * (1. - smoothstep(.75,1.,shade));
  vec3 colour = mix(base * smoothstep(0.,.36,shade), reflection, fresnel) * mix(1.,.08,seam);
  vec3 peak = max(colour - .72, 0.);
  return min(colour, .72) + .28 * peak / (.28 + peak);
}
vec4 trim(vec3 normal, vec3 r, float nv, float key, float rim) {
  float edge = pow(1. - nv, 4.);
  vec4 base = surface;
  float m = metal, ao = shade;
  if (indexed) {
    base = texelFetch(samples, ivec2(0,finish), 0);
    m = texelFetch(samples, ivec2(1,finish), 0).r;
    if (finish == ${FINISH_NAMES.indexOf('paint_inner')}) base.rgb = paint.rgb * .56;
  }
  vec3 light = vec3(.37,.42,.51) + normal.y * .21 + key * vec3(1.12,1.,.89) + rim * vec3(1.25,.84,.55);
  vec3 gloss = studio(r, base.a) * (1. - .86 * base.a);
  vec3 reflected = mix(mix(vec3(.046), base.rgb, m), vec3(.92), edge);
  vec3 colour = base.rgb * light * (1. - m) + reflected * gloss;
  colour *= mix(ao * ao, ao, .4) + .05 + cabin * .14;
  if (indexed) colour += texelFetch(samples, ivec2(1,finish), 0).gba;
  float opacity = 1.;
  if (through > 0.) {
    float shine = (.07 + edge * .6) * metal * (1. - cabin * .88);
    opacity = 1. - through * (1. - shine);
    colour = base.rgb + gloss * shine / opacity;
  }
  return vec4(colour, opacity);
}
void main() {
  vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
  vec3 view = normalize(cameraPosition - p);
  vec3 r = reflect(-view, normal);
  float nv = clamp(dot(view, normal), 0., 1.);
  float key = max(0., dot(normal, keyDir));
  float rim = max(0., dot(normal, rimDir));
  gl_FragColor = painted ? vec4(lacquer(normal, r, nv, key, rim), 1.) : trim(normal, r, nv, key, rim);
  #include <colorspace_fragment>
}`;

function plate() {
  const canvas = document.createElement('canvas');
  canvas.width = 520;
  canvas.height = 112;
  const g = canvas.getContext('2d');
  g.fillStyle = '#e6e5df';
  g.fillRect(0, 0, 520, 112);
  g.fillStyle = '#10307a';
  g.fillRect(0, 0, 48, 112);
  g.fillStyle = '#fff';
  g.font = 'bold 29px sans-serif';
  g.fillText('E', 14, 89);
  g.fillStyle = '#14161a';
  g.font = 'bold 100px sans-serif';
  g.fillText('V O L T A', 73, 92, 415);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = 2;
  return new THREE.MeshBasicMaterial({ map, color: 0xdfdfdf });
}

export function finishes() {
  const data = FINISH_NAMES.flatMap(name => {
    const f = FINISHES[name], lit = f.lamp === 'day' || f.lamp === 'tail';
    return [...f.c, f.r, f.m || 0, ...(lit ? f.glow : [0, 0, 0])];
  });
  const samples = new THREE.DataTexture(new Float32Array(data), 2, FINISH_NAMES.length, THREE.RGBAFormat, THREE.FloatType);
  samples.needsUpdate = true;
  const paint = { value: new THREE.Vector4() }, flop = { value: 0 }, cabin = { value: 0 };
  const materials = { plate: plate() };
  for (const name of ['solid', 'paint', 'screen', 'mirror_glass_l', 'mirror_glass_r', 'mirror_glass_in', ...Object.keys(PANES)]) {
    const pane = PANES[name], finish = FINISHES[name], rgb = pane?.red ? [.65, .01, .01] : pane?.tint || finish?.c || [0, 0, 0];
    const glass = name.startsWith('glass_');
    const material = side => new THREE.ShaderMaterial({
      vertexShader, fragmentShader, side, forceSinglePass: true, transparent: !!pane, depthWrite: !pane,
      uniforms: {
        samples: { value: samples }, paint, flop, cabin, painted: { value: name === 'paint' }, indexed: { value: name === 'solid' },
        surface: { value: [...rgb, pane ? .08 : finish?.r ?? .18] }, metal: { value: pane?.mirror ?? finish?.m ?? 0 }, through: { value: pane?.through ?? 0 },
      },
    });
    materials[name] = material(glass ? THREE.FrontSide : THREE.DoubleSide);
    if (glass) materials[name + '_back'] = material(THREE.BackSide);
  }
  for (const m of Object.values(materials)) aloof(m);
  return {
    materials,
    inside(on) { cabin.value = +on; },
    paint(i) { const c = COLOURS[i]; paint.value.set(...c.base, c.metal); flop.value = c.flop; },
    dispose() { samples.dispose(); materials.plate.map.dispose(); for (const m of Object.values(materials)) m.dispose(); },
  };
}
