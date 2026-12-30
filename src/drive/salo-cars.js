/** The three cars of Saló Motors (src/showroom/), told as the sports cars in models.js are and listed there with them. Their names and figures are invented; who made the models is in src/credits.js. open: there is no cabin to look out of, so V only knows the views from outside. */
export const SALO = {
  follet: {
    name: 'Follet V12', mph60: 2.6, eye: [-.36, 1.06, .1], paint: 3, open: true,
    spec: {
      mass: 1420, hl: 2.36, hw: 1.04, front: 1.24, back: 1.461, track: 1.7, rearTrack: 1.86, radius: .366, wheelInertia: 1.9,
      cd: .33, frontalArea: 1.95, top: 345 / 3.6, push: 12.8, power: 330, powerFade: .05, rearShare: .72, grip: 1.42, sideRatio: .88, brake: 12.4, lock: .56,
      suspension: { high: .38, spring: [44000, 52000], bar: [25000, 18000], bump: .05 },
      petrol: { cylinders: 12, idle: 950, red: 8800, torque: 780, peak: 5600, shiftTime: .06, final: 3.9, ratios: [3.1, 2.2, 1.65, 1.3, 1.1, .97, .86] }
    }
  },
  llampec: {
    name: 'Llampec E', mph60: 3.4, eye: [-.38, 1.4, .1], paint: 0, open: true,
    spec: {
      mass: 1980, hl: 2.31, hw: .99, front: 1.485, back: 1.409, track: 1.78, radius: .417, wheelInertia: 2.7,
      cd: .27, frontalArea: 2.6, top: 216 / 3.6, push: 9.6, power: 178, powerFade: .2, rearShare: .58, grip: 1.14, sideRatio: .88, brake: 11, lock: .6,
      suspension: { high: .56, hub: 50, spring: [36000, 40000], bar: [20000, 12000], pitch: 1.6, lean: .42 },
      voice: 'y', regen: 2, regenPower: 42, response: 9
    }
  },
  garbi: {
    name: 'Garbí 70', mph60: 5.3, eye: [-.34, 1, .1], paint: 4, open: true,
    spec: {
      mass: 1150, frontLoad: .44, hl: 2.23, hw: .9, front: 1.2065, back: 1.5105, track: 1.461, radius: .34, wheelInertia: 1.3,
      cd: .36, frontalArea: 1.72, top: 252 / 3.6, push: 7.4, power: 185, powerFade: .12, rearShare: 1, grip: .98, sideRatio: .92, brake: 9.4, lock: .6,
      suspension: { high: .4, hub: 34, spring: [21000, 25000], bar: [9000, 5000] },
      petrol: { cylinders: 6, idle: 900, red: 7200, torque: 330, peak: 4600, shiftTime: .3, final: 3.6, ratios: [3.1, 2.05, 1.5, 1.16, .94] }
    }
  }
};
