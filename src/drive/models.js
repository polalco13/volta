import { TESLAS } from './teslas.js';
import { SALO } from './salo-cars.js';

const sports = {
  ferrari_f40: {
    name: 'Ferrari F40', mph60: 4.1, eye: [-.446, .975, .16], paint: 4,
    spec: {
      mass: 1235, frontLoad: .415, hl: 2.179, hw: .985, front: 1.15, back: 1.3, track: 1.662, rearTrack: 1.677, radius: .314,
      cd: .34, frontalArea: 1.79, top: 324 / 3.6, push: 10.1, power: 249, rearShare: 1, grip: 1.19, sideRatio: .84, brake: 10.6, lock: .5,
      suspension: { high: .41, spring: [42000, 54000], bar: [24000, 19000], bump: .05 },
      petrol: { cylinders: 8, flatPlane: true, idle: 1050, red: 7750, torque: 577, peak: 4000, turbo: true, lag: .47, shiftTime: .24, final: 3.64, ratios: [2.77, 1.72, 1.23, .96, .77] }
    }
  },
  lamborghini_aventador: {
    name: 'Lamborghini Aventador', mph60: 2.9, eye: [-.46, .97, -.1], paint: 6,
    spec: {
      mass: 1730, frontLoad: .43, hl: 2.39, hw: 1.015, front: 1.388, back: 1.312, track: 1.712, rearTrack: 1.727, radius: .3305,
      cd: .33, frontalArea: 1.98, top: 350 / 3.6, push: 12.8, power: 256, rearShare: .69, grip: 1.28, sideRatio: .85, brake: 12.1, lock: .52,
      suspension: { high: .41, spring: [53000, 67000], bar: [29000, 24000], anti: .31 },
      petrol: { cylinders: 12, idle: 950, red: 8500, torque: 690, peak: 5500, shiftTime: .055, final: 2.867, ratios: [3.909, 2.438, 1.81, 1.458, 1.185, .967, .844] }
    }
  },
  hispano_suiza_carmen: {
    name: 'Hispano Suiza Carmen', mph60: 2.9, eye: [-.462, 1.08, .3], paint: 5,
    spec: {
      mass: 1690, frontLoad: .437, hl: 2.367, hw: 1.02, front: 1.404, back: 1.396, track: 1.712, rearTrack: 1.693, radius: .3467,
      cd: .325, frontalArea: 2.05, top: 250 / 3.6, push: 12.5, power: 371, rearShare: 1, grip: 1.46, sideRatio: .74, brake: 11.6, lock: .53,
      suspension: { high: .45, spring: [39000, 49000], bar: [22000, 16000] },
      voice: 'carmen', regen: 1.65, regenPower: 42, response: 8
    }
  },
  nissan_skyline_r34: {
    name: 'Nissan Skyline GT-R R34', mph60: 4.9, eye: [.404, 1.16, .17], paint: 1,
    spec: {
      mass: 1560, frontLoad: .55, hl: 2.3, hw: .893, front: 1.352, back: 1.313, track: 1.477, rearTrack: 1.492, radius: .3266,
      cd: .35, frontalArea: 2.06, top: 250 / 3.6, push: 8.7, power: 126, rearShare: .68, rearSteer: .018, grip: 1.12, sideRatio: .86, brake: 10.6, lock: .55,
      suspension: { high: .49, spring: [37000, 39000], bar: [19000, 13000] },
      petrol: { cylinders: 6, idle: 850, red: 8000, torque: 392, peak: 4400, turbo: true, lag: .29, shiftTime: .19, final: 3.545, ratios: [3.827, 2.36, 1.685, 1.312, 1, .793] }
    }
  },
  bmw_m3_gtr: {
    name: 'BMW M3 GTR', mph60: 4.6, eye: [-.404, 1.14, .09], paint: 5,
    spec: {
      mass: 1350, hl: 2.245, hw: .9, front: 1.391, back: 1.341, track: 1.496, rearTrack: 1.511, radius: .3313,
      cd: .32, frontalArea: 1.98, top: 295 / 3.6, push: 9.5, power: 169, rearShare: 1, grip: 1.22, sideRatio: .87, brake: 11.4, lock: .56,
      suspension: { high: .44, spring: [49000, 52000], bar: [27000, 18000] },
      petrol: { cylinders: 8, idle: 980, red: 8000, torque: 365, peak: 5000, shiftTime: .15, final: 3.62, ratios: [4.23, 2.53, 1.67, 1.23, 1, .83] }
    }
  },
  toyota_supra: {
    name: 'Toyota GR Supra', mph60: 4.2, eye: [-.42, 1.09, .35], paint: 0,
    spec: {
      mass: 1495, hl: 2.19, hw: .933, front: 1.247, back: 1.223, track: 1.536, rearTrack: 1.551, radius: .3305,
      cd: .31, frontalArea: 2.02, top: 250 / 3.6, push: 9.2, power: 150, rearShare: 1, grip: 1.29, sideRatio: .81, brake: 11.5, lock: .59,
      suspension: { high: .46, spring: [36000, 44000], bar: [22000, 15000] },
      petrol: { cylinders: 6, idle: 750, red: 7000, torque: 500, peak: 2200, turbo: true, lag: .14, shiftTime: .17, final: 3.46, ratios: [3.498, 2.128, 1.536, 1.179, 1, .846] }
    }
  },
  porsche_taycan: {
    name: 'Porsche Taycan Turbo S', mph60: 2.6, eye: [-.445, 1.135, -.02], paint: 3,
    spec: {
      mass: 2295, hl: 2.482, hw: .983, front: 1.492, back: 1.408, track: 1.638, rearTrack: 1.653, radius: .3595,
      cd: .25, frontalArea: 2.33, top: 260 / 3.6, push: 12.25, power: 222, rearShare: .63, rearSteer: .049, grip: 1.31, sideRatio: .8, brake: 11.9, lock: .56,
      suspension: { high: .44, spring: [43000, 51000], bar: [26000, 16000], anti: .32 },
      voice: 'taycan', regen: .32, regenPower: 26, response: 11, rearShift: 22
    }
  },
  ford_mustang: {
    name: 'Ford Mustang GT', mph60: 4.3, eye: [-.434, 1.15, .235], paint: 4,
    spec: {
      mass: 1681, hl: 2.395, hw: .958, front: 1.445, back: 1.275, track: 1.598, rearTrack: 1.613, radius: .3433,
      cd: .34, frontalArea: 2.24, top: 250 / 3.6, push: 8.6, power: 179, rearShare: 1, grip: 1.16, sideRatio: .84, brake: 10.8, lock: .59,
      suspension: { high: .52, spring: [32000, 40000], bar: [21000, 12000] },
      petrol: { cylinders: 8, idle: 740, red: 7500, torque: 569, peak: 4600, shiftTime: .22, final: 3.73, ratios: [3.237, 2.104, 1.422, 1, .814, .622] }
    }
  },
  audi_tt_rs: {
    name: 'Audi TT RS', mph60: 3.6, eye: [-.415, 1.12, .18], paint: 2,
    spec: {
      mass: 1440, frontLoad: .59, hl: 2.095, hw: .916, front: 1.208, back: 1.297, track: 1.524, rearTrack: 1.539, radius: .3271,
      cd: .32, frontalArea: 2.04, top: 250 / 3.6, push: 10, power: 177, rearShare: .51, grip: 1.16, sideRatio: .87, brake: 11.4, lock: .59,
      suspension: { high: .46, spring: [38000, 35000], bar: [19000, 14500] },
      petrol: { cylinders: 5, idle: 850, red: 7100, torque: 480, peak: 2250, turbo: true, lag: .17, shiftTime: .08, final: 4.059, ratios: [3.563, 2.526, 1.679, 1.22, .97, .761, .635] }
    }
  },
  toyota_gr_yaris: {
    name: 'Toyota GR Yaris', mph60: 5.2, eye: [-.409, 1.19, .21], paint: 0,
    spec: {
      mass: 1280, frontLoad: .58, hl: 1.998, hw: .903, front: 1.153, back: 1.407, track: 1.517, rearTrack: 1.532, radius: .3186,
      cd: .35, frontalArea: 2.12, top: 230 / 3.6, push: 7.5, power: 131, rearShare: .52, grip: 1.12, sideRatio: .87, brake: 10.9, lock: .61,
      suspension: { high: .51, spring: [31000, 34000], bar: [17500, 13000] },
      petrol: { cylinders: 3, idle: 850, red: 7000, torque: 370, peak: 3000, turbo: true, lag: .2, shiftTime: .19, final: 3.941, ratios: [3.538, 2.238, 1.535, 1.162, .951, .793] }
    }
  }
};

export const MODELS = {};
for (const model of Object.values(TESLAS)) {
  MODELS[model.id] = { ...model, name: `Tesla ${model.name}` };
}
for (const [id, model] of Object.entries({ ...sports, ...SALO })) {
  MODELS[id] = { id, ...model, spec: { reverse: 9, ...model.spec } };
}
