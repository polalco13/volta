import * as THREE from 'three';
import { ball, box, cyl, merge } from '../shapes.js';

const kit = 0xffae19, trim = 0x17223a, socks = 0xff8711, skin = 0xb97650, hair = 0x271c1d, white = 0xfffaf2;
const clamp = THREE.MathUtils.clamp, mix = THREE.MathUtils.lerp;
const shape = (x, y, z, w, h, d, color) => ball(1, color).scale(w, h, d).translate(x, y, z);

export function keeper() {
  const root = new THREE.Group(), material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const hits = [], joints = [];
  function part(...pieces) {
    const mesh = new THREE.Mesh(merge(pieces), material);
    mesh.castShadow = true;
    root.add(mesh);
    return mesh;
  }
  const torso = part(
    cyl(.245, .167, .51, kit, 18, 0, 0, 0).scale(1, 1, .6).translate(0, .292, 0),
    shape(0, .51, 0, .25, .085, .138, kit), shape(0, .012, 0, .196, .129, .137, trim),
    cyl(.091, .105, .055, trim, 16, 0, .58), cyl(.066, .076, .105, skin, 14, 0, .62),
    box(.036, .168, .012, trim, 0, .32, .134), box(.043, .033, .012, trim, -.021, .38, .134, 0, 0, .58),
    box(.077, .021, .014, trim, 0, .24, .134), box(.033, .052, .017, 0x9d183a, .106, .455, .124), box(.033, .052, .017, 0x184892, .139, .455, .111),
    shape(0, .759, .035, .113, .145, .125, skin), shape(0, .836, .018, .12, .09, .129, hair),
    shape(0, .751, .152, .018, .028, .023, skin), shape(0, .702, .147, .03, .005, .006, hair),
    ...[-1, 1].flatMap(s => [shape(.108 * s, .754, .031, .019, .032, .014, skin), shape(.046 * s, .773, .149, .012, .008, .006, hair), box(.046, .01, .01, hair, .048 * s, .797, .143, 0, 0, s * .13)])
  );
  const up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
  function joint(x, y, z) {
    const p = new THREE.Vector3(x, y, z); joints.push(p); return p;
  }
  function segment(a, b, radius, ...pieces) {
    const mesh = part(...pieces);
    const rest = a.distanceTo(b);
    hits.push({ line: new THREE.Line3(a, b), radius });
    return () => {
      direction.subVectors(b, a);
      mesh.position.lerpVectors(a, b, .5);
      mesh.scale.y = direction.length() / rest;
      mesh.quaternion.setFromUnitVectors(up, direction.normalize());
    };
  }
  const hip = joint(0, 0, 0), chest = joint(0, .49, 0), head = joint(0, .8, .035);
  hits.push({ line: new THREE.Line3(hip, chest), radius: .195 }, { line: new THREE.Line3(chest, head), radius: .127 });
  const limbs = [-1, 1].map(s => {
    const shoulder = joint(s * .212, .49, 0), elbow = joint(s * .417, .241, .045), hand = joint(s * .63, .027, .25);
    const thigh = joint(s * .099, 0, 0), knee = joint(s * .268, -.37, .246), ankle = joint(s * .414, -.796, 0);
    const bones = [
      segment(shoulder, elbow, .083, cyl(.072, .102, .36, kit, 12), shape(0, -.145, 0, .102, .089, .1, kit), cyl(.09, .09, .032, trim, 12, 0, .034)),
      segment(elbow, hand, .068, cyl(.05, .075, .35, socks, 12), cyl(.069, .069, .06, trim, 12, 0, .101)),
      segment(thigh, knee, .105, cyl(.086, .11, .45, skin, 14), cyl(.111, .126, .289, trim, 14, 0, -.096), cyl(.114, .114, .024, kit, 14, 0, .04)),
      segment(knee, ankle, .078, cyl(.051, .089, .49, socks, 12), shape(0, -.225, 0, .09, .09, .088, skin), cyl(.092, .092, .041, trim, 12, 0, -.149))
    ];
    const glove = part(shape(0, 0, 0, .093, .115, .063, white), shape(-s * .079, .02, .014, .037, .065, .04, white), box(.13, .033, .023, trim, 0, .06, .048));
    const boot = part(shape(0, -.017, .045, .078, .067, .15, trim), shape(0, -.053, .061, .082, .029, .154, white));
    hits.push({ line: new THREE.Line3(hand, hand), radius: .128 }, { line: new THREE.Line3(ankle, ankle), radius: .105 });
    return { s, hand, elbow, ankle, knee, bones, glove, boot };
  });
  const rest = joints.map(p => p.clone()), near = new THREE.Vector3();
  function pose(clock, dive, elapsed) {
    const side = dive?.side || 0, high = dive?.high || 0;
    const t = dive ? Math.max(0, elapsed - dive.delay) : 0, reach = clamp(t / .34, 0, 1), fall = clamp((t - .36) / .34, 0, 1);
    const tilt = side * mix(reach * (1.51 - .58 * high), 1.55, fall);
    const jump = Math.sin(Math.min(t / .7, 1) * Math.PI);
    const sway = .24 * Math.sin(clock * 2.4) * (1 - reach);
    const x = sway + side * (Math.min(t, .44) * 3.96 + .28 * fall);
    const y = side ? mix(.89 + (.6 * high - .37) * jump, .225, fall) : .89 + .03 * Math.cos(clock * 6) + (high - .5) * .8 * jump;
    torso.position.set(x, y, .06 + .32 * reach);
    torso.rotation.z = -tilt;
    for (let i = 0; i < joints.length; i++) joints[i].copy(rest[i]);
    for (const { s, hand, elbow, knee, ankle } of limbs) {
      const stretch = side ? reach : 0;
      hand.set(s * mix(.64 + .062 * Math.sin(clock * 5), .21, stretch), mix(.053 + .057 * Math.sin(clock * 5), 1.24, stretch), .24);
      elbow.set(s * mix(.415, .275, stretch), mix(.25, .85, stretch), .088);
      if (!side) hand.y += (high - .5) * 1.5 * reach;
      ankle.x += -sway + s * .16 * stretch; ankle.y = -.8 + (s === side ? .22 : 0) * stretch;
      knee.z -= .2 * stretch;
    }
    for (const p of joints) {
      p.applyQuaternion(torso.quaternion).add(torso.position);
      p.y = Math.max(.095, p.y);
    }
    for (const limb of limbs) {
      for (const draw of limb.bones) draw();
      limb.glove.position.copy(limb.hand); limb.glove.rotation.z = -tilt;
      limb.boot.position.copy(limb.ankle); limb.boot.rotation.z = -tilt;
    }
  }
  return { root, torso, pose, touches(p, r) {
    return hits.some(({ line, radius }) => {
      const point = line.start === line.end ? line.start : line.closestPointToPoint(p, true, near);
      return point.distanceToSquared(p) <= (r + radius) ** 2;
    });
  } };
}
