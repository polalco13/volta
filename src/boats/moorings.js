// Where the hire boats lie. World metres; yaw: compass bearing of the bow. The places were chosen on the port's own plan (src/port/quay/plan.js) and the map of moored boats.
const RIB = { length: 7.3, beam: 2.9 }, JET = { length: 3.3, beam: 1.24 };
/** Along the pontoon to the south-east; along the quay of Port Olímpic to the south-west, where its mouth is. */
const PONTOON = Math.atan2(.849, -.529), QUAY = Math.atan2(-.709, -.705);

/** deck: how high the ground is where she waits. foot: a place on land beside the boat, which tells on which side the land is. sign: x, z, bearing. */
export const MOORINGS = [
  { name: 'Marina Port Vell', x: 1245, z: 712.5, deck: -.85,
    rib: { x: 1243.4, z: 716.4, yaw: PONTOON, size: RIB, foot: [1244.9, 713.6] },
    jet: { x: 1249.7, z: 719.6, yaw: PONTOON, size: JET, foot: [1250.6, 717.4] },
    sign: [1247.2, 713.2, 0] },
  { name: 'Port Olímpic', x: 2437, z: -58, deck: .12,
    rib: { x: 2438.4, z: -52.9, yaw: QUAY, size: RIB, foot: [2435.9, -55.4] },
    jet: { x: 2442.6, z: -57.9, yaw: QUAY, size: JET, foot: [2440.5, -60] },
    sign: [2437.2, -59.6, 0] },
];
