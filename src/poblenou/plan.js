export const sites = {
  '69': { street: 'Pujades 69', pin: [2030.42, -1105.79], plot: 33556, buildings: [56956, 56957, 56958] },
  '94': { street: 'Pujades 94–96', pin: [1976.80, -1021.46], plot: 33539, buildings: [56929, 56930] },
  '100': { street: 'Pujades 100', pin: [2021.50, -1061.49], plot: 33542, buildings: [56934] },
  C: { street: 'Llacuna 56 · C', pin: [2424.33, -1578.33], plot: 34697, buildings: [59237, 59238] },
  A: { street: 'Llacuna 56 · A', pin: [2424.33, -1578.33], plot: 34697, buildings: [59235, 59236] },
};

/** Fit a local point in metres to Volta x,z. Unplaced studies have no frame. These are art guides, not spawn points. */
export function toWorld(plan, x, z) {
  if (!plan.frame) return null;
  const [ox, oz, angle] = plan.frame, a = angle * Math.PI / 180;
  return [ox + x * Math.cos(a) - z * Math.sin(a), oz + x * Math.sin(a) + z * Math.cos(a)];
}

const rectangle = (w, d) => [[0, 0], [w, 0], [w, d], [0, d]];
const grid = (x, z, nx, nz, dx, dz) => Array.from({ length: nx * nz }, (_, i) => [
  +(x + i % nx * dx).toFixed(2), +(z + Math.floor(i / nx) * dz).toFixed(2),
]);

const coworking = {
  id: 'coworking', site: '69', name: 'Coworking', level: 0, basis: 'photos',
  frame: [1993.5, -1092.6, -45],
  outline: rectangle(27, 18),
  study: {
    rooms: [[1, 1, 6, 6], [7, 1, 10, 6], [22.5, 6, 3.5, 2.2], [22.5, 8.2, 3.5, 2.2], [22.5, 10.4, 3.5, 2.2], [22.5, 12.6, 3.5, 2.2]],
    columns: grid(5, 8.3, 3, 2, 7, 5), tables: [[2, 10.2, 6, 1.4], [9, 10.2, 6, 1.4], [20.7, 7.7, .8, 6.7]],
    sofas: [[15, 7.8, 3, 1], [16, 11.6, 3, 1]], counters: [[4, 14.8, 3, .8]],
    labels: [[4, 4, 'Meet'], [12, 4, 'Glass office'], [8.5, 10.9, 'Hot desks'], [24.2, 10.4, 'Pods'], [5.5, 16.3, 'Desk']],
  },
};

const corner = {
  site: '94', basis: 'supplied', frame: [1995.78, -1041.72, 44.72],
  shell: [[0, 14.1], [14.2, 0], [29.45, 0], [29.45, 49.55], [0, 49.55]],
};

const p0 = {
  ...corner, id: 'p0', name: 'P0 · Reception', level: 0,
  outline: [[0, 14.1], [14.2, 0], [20.9, 0], [20.9, 14.8], [20, 14.8], [20, 29.7], [21.6, 29.7], [21.6, 36.7], [24.5, 36.7], [24.5, 49.5], [0, 49.5]],
  fixed: {
    entry: [[7.5, 6.65, 9.1, 5.06]],
    rooms: [[5, 12.1, 4.9, 3.3], [9.9, 12.1, 5, 3.3], [15.4, 0, 5.5, 6.8], [15.4, 6.8, 5.5, 5], [7.5, 36.1, 2.7, 7.1], [10.2, 34.4, 5.6, 1.7], [17.8, 36.7, 6.7, 6.5], [5, 43.2, 19.5, 6.3]],
    cores: [[10.6, 6.8, 1.9, 2.04], [19.3, 10.8, 1.6, 3.3], [0, 25.7, 4, 3.5], [19.3, 33.6, 2.3, 3.1], [10.2, 36.1, 1.3, 4.9], [13.5, 38.3, 3.6, 3]],
    decks: [[0, 43.2, 5, 6.3]], counters: [[7.1, 10.41, 3.52, .7], [15, 44.4, 6, 1.1], [20, 45.5, 1, 2.6]],
    tables: [...[1.65, 5.6, 9, 12.55, 16.15].map(x => [x, 15.65, 1.35, 4.25]), ...[9, 12.55, 16.15].map(x => [x, 21.3, 1.35, 4.3]), ...grid(6.3, 28, 2, 2, 6.55, 3.45).map(([x, z]) => [x, z, 4.35, 1.3])],
    sofas: [[.5, 23.8, 2.5, 1.1], [.55, 35, .9, 5.9], [1.45, 40, 2.3, .9]],
    trees: [[3.8, 12, .7], [12, 4.7, .65], [19, 21.7, .55], [4.9, 27.5, .6], [1, 48, .65], [23, 41.5, .6]],
    labels: [[8.9, 10.1, 'Front desk'], [7.45, 13.75, 'Office 2'], [12.4, 13.75, 'Office 1'], [18.1, 3.3, 'Focus'], [17.7, 9.1, 'Meet'], [24.9, 11, 'Bikes'], [24.9, 13.2, 'Lockers'], [20.4, 35.1, 'WC'], [4.8, 22.8, 'Lounge'], [11.4, 26.8, 'Desks'], [3.6, 35.8, 'Lounge'], [8.8, 39.6, 'Meet', -90], [13, 35.2, 'Phone'], [21.2, 39.9, 'Podcast'], [2.5, 46, 'Patio'], [13.2, 46.7, 'Kitchen + dining']],
  },
};

const p1 = {
  ...corner, id: 'p1', name: 'P1 · Work floor', level: 1,
  outline: [[0, 14.1], [14.2, 0], [19.3, 0], [19.3, 15], [18.1, 15], [18.1, 36], [19.8, 36], [19.8, 28.7], [21.4, 28.7], [21.4, 31.3], [25.2, 31.3], [25.2, 28.5], [26.9, 28.5], [26.9, 30.3], [29.4, 30.3], [29.4, 49.5], [0, 49.5]],
  fixed: {
    rooms: [[14.2, 3.1, 5.1, 6.8], [3.2, 37.9, 6.5, 5.4], [15.3, 41.9, 6.9, 7.6], [22.2, 41.9, 7.2, 7.6]],
    cores: [[15.8, 25.8, 2.3, 3], [19.8, 31.3, 7.1, 3.6], [19.8, 37.2, 7.1, 3.3]],
    voids: [[0, 14.1, 3.2, 14.3], [0, 43.3, 15.3, 6.2]],
    games: [[16.1, 46, 1.55, 2.5], [19.25, 45.4, 1.9, 3.1]],
    stairs: [[12.5, 3.7, 1.7, 7.8], [9.7, 33.2, 5.6, 2], [12.5, 35.2, 3.8, 5.5], [26.9, 30.3, 2.5, 10.4]],
    tables: [...grid(5.5, 16.3, 4, 1, 3.35, 0).map(([x, z]) => [x, z, 1.15, 4.25]), ...grid(5.5, 21.1, 3, 1, 3.35, 0).map(([x, z]) => [x, z, 1.15, 3]), [4.1, 26.6, 4, 1.3], [9.9, 26.6, 4.9, 1.3], [4.1, 30.7, 4, 1.3], [10.1, 30.7, 5.5, 1.3], [4.1, 34.9, 4, 1.3]],
    sofas: [[5, 11, 1, 3.5], [6, 10.3, 5, 1.1], [.45, 29, 2.35, 12.5]],
    trees: [[5.6, 10.7, .65], [9.4, 25.6, .48], [4, 40, .45], [23.2, 48.3, .5]],
    labels: [[16.7, 6.5, 'Office 3'], [9.5, 13, 'Lounge'], [10.7, 20.9, 'Desks'], [6.45, 40.4, 'Meet'], [23.3, 33, 'WC'], [16.95, 27.3, 'WC'], [18.7, 43.8, 'Games'], [25.8, 43.8, 'Kitchen'], [25.8, 45.4, 'Dining']],
  },
};

const garden = {
  id: 'garden', site: '94', name: 'The Garden', level: 0, area: 140, basis: 'plan',
  outline: [[0, 0], [11.8, 0], [11.8, .7], [25, .7], [25, 7.4], [0, 7.4]],
  fixed: {
    decks: [[0, 0, 5, 7.4]], glazing: [[5, 0, 5, 3.1], [5, 4.5, 5, 7.4]],
    counters: [[7.4, 0, .8, 3.3], [8.2, 2.6, 2.2, .7]], tiers: [[18.5, 4.05, 3.15, 3.35, 4]],
    tables: [[1.8, 2.2, 1.2, .8], [1.9, 5, .7, .7], [3.1, 5.9, .7, .7], [1, 5.9, .7, .7]],
    labels: [[2.5, 4, 'Terrace'], [8.8, 1.7, 'Bar'], [21.4, 4, 'Tiers']],
  },
  study: { tables: [[11.7, 3.6, 5.8, .9], [6.2, 6, 4.3, .8]], labels: [[14.6, 4, 'Shared table']] },
};

const studio = {
  id: 'studio', site: '94', name: 'Podcast Room', level: null, area: 71, basis: 'photos',
  outline: rectangle(9, 7.9),
  study: {
    sofas: [[1.5, 2, 1.15, 1.2], [1.5, 4, 1.15, 1.2], [6.2, 2, 1.15, 1.2], [6.2, 4, 1.15, 1.2]],
    trees: [[4.5, .95, .6], [8, 1, .6]], tables: [[3.8, 3, 1.2, 1.2]],
    labels: [[4.4, 3.6, 'Set'], [4.5, 6.8, 'Camera side']],
  },
};

const cornerDepth = 14.4, cut = 7.32;
export const aisle = {z:9, slope:.075, yaw:Math.PI/2-Math.atan(.075)};
const diagonal = Math.SQRT1_2;

/** Convert a café point to the garage frame. The two fronts meet at the left end of the arches. */
export function inGarage(x,z) {
  return [(11+x-z)*diagonal,cornerDepth+(x+z-11)*diagonal];
}

export const cafe = {
  id: 'cafe', site: '100', name: 'Itnig Café', level: 0, basis: 'photos',
  frame: [2030.79, -1065.74, 90],
  outline: [[cut,0],[19.89,0],[19.89,11],[0,11],[0,cut]],
  study: {
    glazing: [[1.8, 11, 4.2, 11], [5, 11, 6.6, 11], [7.4, 11, 9.8, 11], [10.95, 11, 19.3, 11]],
    entry: [[11.22, 11, 13.02, 11]],
    counters: [[6.7, 1.45, 8.6, 3.45], [13.35, 10.1, 5.66, .52]],
    tables: [[17.4, 2.1, 1, 3.7], [1.65, 8.45, 2.45, .83], [5.1, 8.45, 1.4, .83], [7.5, 8.45, 2.45, .83], [16.95, 6.7, 1.85, .85]],
    sofas: [[5.09, 3.55, .88, 2.42], [16.75, .35, 2.65, .88]],
    labels: [[11, 3, 'Syra Coffee'], [12.12, 9.9, 'Pujades'], [2, 6.1, 'Live podcast']],
  },
};

const [cornerX,cornerZ] = toWorld(cafe,0,11);
export const flex = {
  id: 'flex', site: '100', name: 'Itnig Podcast · Garage', level: 0, area: 337, basis: 'plan',
  frame: [cornerX+cornerDepth*diagonal,cornerZ-cornerDepth*diagonal,45],
  outline: [[0, 6.1], [39.2, 0], [39.2, 11.6], [28, 11.6], inGarage(cut,0), inGarage(0,cut), inGarage(0,11)],
  fixed: {
    terraces: [[[0, 7.4], [6.7, 6.4], [6.7, 12.7], [0, 13.4]]],
    glazing: [[6.7, 5.1, 6.7, 9.2], [6.7, 11, 6.7, 12.7]],
    pods: [
      [[27.7, 9.7], [31.9, 8.6], [32.7, 11.6], [28.2, 11.6]],
      [[33.2, 11.6], [35.8, 6.7], [38, 8.2], [38, 9.6], [36.8, 11.6]],
      [[34.5, 3.2], [37.3, 1.8], [39, 6.2], [36.6, 7.5]],
    ],
    trees: [[29.9, 6.3, 1.6], [22.5, 5.5, .85], [24.7, 10.7, .78]],
    counters: [[20.4, 11.65, 4, .45]],
    labels: [[2, 9.8, 'Garage'], [21, 9, 'Lounge'], [30, 6.3, 'Tree'], [36.7, 4.6, 'Meet']],
  },
  study: {
    entry: [[0, 6.96, 0, 13.36]],
    seats: grid(5.1, 5.69, 11, 10, 1.125, .53).map(([x, z]) => [x, +(z + (z>8 ? .98 : 0) - (x-5.1)*aisle.slope).toFixed(2)]),
    stage: [[18.2, 5.22, 2.44, 5.08]], sofas: [[21.1, 10.4, 2.4, .95]],
    labels: [[11, 8, 'Audience'], [19.42, 7.76, 'Stage']],
  },
};

const blockC = { site: 'C', frame: [2460.88, -1592.2, 45.4], basis: 'plan' };
const ground = {
  ...blockC, id: 'c0', name: 'C · Ground', level: 0, area: 1080,
  outline: [[0, .4], [36.5, .4], [36.5, 3.3], [39.3, 3.3], [39.3, 9.2], [33.3, 9.2], [33.3, 10.5], [25.3, 10.5], [25.3, 11.5], [16.4, 11.5], [16.4, 19.1], [35.5, 19.1], [35.5, 27.5], [25.7, 37.5], [22, 37.5], [22, 36.9], [0, 36]],
  fixed: {
    cores: [[0, 5.8, 7.6, 13], [7.6, 23.8, 13, 6.7], [20.6, 25.5, 2.4, 5], [19, .4, 2.8, 5.3]],
    columns: [[14.6, 4.7], [14.6, 11.5], [14.6, 19], [29.3, 5.4], [29.3, 25.4], [14.6, 31.7], [22, 31.7]],
    glazing: [[0, 36, 2.5, 36.1], [4.7, 36.2, 7.5, 36.3]],
    labels: [[3.8, 12.3, 'Services'], [14.7, 27, 'Lift core'], [3.9, 33.6, 'Entry']],
  },
  study: { sofas: [[.9, 27.5, 1, 3.6]], counters: [[4.7, 27, 1, 3]], labels: [[25.3, 23.2, 'Gathering space']] },
};

function office(level, area) {
  const lower = level === 1;
  const corner = lower ? [[0, 0]] : [[0, 19], [19.3, 19], [19.3, 0]];
  const base = lower ? [[22, 37], [2, 36.2], [0, 32]] : [[22, 37.7], [0, 37.7]];
  const rows = lower ? [5.4, 11.5, 19].flatMap(z => [[7.3, z], [14.6, z]]) : [];
  const tables = [23.9, 31.3].flatMap(x => [3, 8.6, 15].map(z => [x, z, 3.8, 1.5]));
  if (level === 2) tables.push([6, 5, 6, 1.4], [6, 12, 6, 1.4]);
  return {
    ...blockC, id: 'c' + level, name: 'C · Floor ' + level, level, area,
    outline: [...corner, [39.3, 0], [39.3, 19], [37.9, 19], [37.9, 23.7], [39.3, 23.7], [25.5, 37.5], [22, 37.5], ...base],
    fixed: {
      cores: [[0, 24.9, 7.5, lower ? 6.8 : 5.4], [10, 25.4, 7.2, 4.7], [17.2, 24.4, 2.3, 6.5], [19.5, 25.5, 2.5, 4], [19.3, 0, 2.8, 5.5]],
      columns: [...rows, ...grid(22, 11.5, 3, 2, 7.25, 7.5), [29.25, 5.4], [36.5, 5.4], [29.25, 25.5], [14.6, 31.5], [22, 31.5]],
      decks: level === 2 ? [[0, 0, 19.3, 19]] : [],
      voids: level > 2 ? [[0, 0, 19.3, 19]] : [],
      labels: [[14, 27.7, 'Lifts'], [3.8, 27.7, 'Services'], [20.7, 2.6, 'Stair'], ...(lower ? [] : [[9.5, 9.5, level === 2 ? 'Terrace' : 'Open below']])],
    },
    study: {
      tables,
      trees: level === 2 ? [[2, 3, 1.2], [3, 16, 1.2], [17, 15, 1.3]] : [],
      rooms: [[2, 32.7, 5, 2.9], [8, 32.7, 6, 2.9]],
      labels: [[29.4, 13.5, 'Desk groups'], [7.5, 34.2, 'Focus rooms']],
    },
  };
}

const annex = {
  id: 'a', site: 'A', name: 'A · Typical floor', level: null, area: 1150, basis: 'plan',
  outline: rectangle(58, 19),
  fixed: {
    cores: [[16.5, 10.8, 12.8, 8.2], [29.3, 10.8, 6, 8.2], [35.3, 12, 3.3, 5.4]],
    columns: grid(2, 5.5, 8, 2, 7.1, 8).filter(([x, z]) => z < 10 || x < 16 || x > 39),
    labels: [[27.5, 15, 'Lift core'], [9, 9.5, 'Open bay'], [49, 9.5, 'Open bay']],
  },
};

export const plans = [p0, p1, garden, studio, coworking, cafe, flex, ground, office(1, 1384), office(2, 1047), office(3, 1047), office(4, 1037), annex];
