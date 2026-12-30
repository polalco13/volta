const MPH = .44704;

export const TESLAS = {
  '3': {
    id: '3', name: 'Model 3 Performance', mph60: 2.9, eye: [-.332, 1.147, .235],
    spec: {
      voice: '3', response: 9, mass: 1839, hl: 2.362, hw: .925, track: 1.582, rearTrack: 1.56, front: 1.495, back: 1.38,
      radius: .33625, rearRadius: .3365, wheelInertia: 1.6, cd: .22, frontalArea: 2.34,
      push: 9.85, power: 190, powerFade: .15, top: 163 * MPH, reverse: 9, rearShare: .65,
      brake: 10.58, regen: 2.1, regenPower: 45, grip: 1.11, sideRatio: .87, lock: .604,
      suspension: { high: .48, hub: 44, spring: [36500, 40500], in: [2200, 2450], out: [3800, 4150], bar: [18500, 12000], bump: .06 }
    }
  },
  s: {
    id: 's', name: 'Model S Plaid', mph60: 1.99, eye: [-.401, 1.158, .205],
    spec: {
      voice: 's', response: 11, mass: 2166, hl: 2.5105, hw: .9935, track: 1.69, rearTrack: 1.7, front: 1.539, back: 1.421,
      radius: .35375, rearRadius: .3455, wheelInertia: 1.85, cd: .208, frontalArea: 2.4,
      push: 14.2, power: 320, powerFade: .1, top: 200 * MPH, reverse: 9, rearShare: .7,
      brake: 11.6, regen: 2.2, regenPower: 48, grip: 1.395, sideRatio: .85, lock: .594,
      suspension: { high: .46, hub: 48, spring: [40500, 45500], in: [2500, 2750], out: [4200, 4700], bar: [22000, 15000], anti: .32, pitch: 1.7, lean: .4 }
    }
  },
  y: {
    id: 'y', name: 'Model Y Performance', mph60: 3.5, eye: [-.37, 1.30, .16],
    spec: {
      voice: 'y', response: 8.5, mass: 1995, hl: 2.3755, hw: .9605, track: 1.646, rearTrack: 1.63, front: 1.503, back: 1.387,
      radius: .35595, rearRadius: .36295, wheelInertia: 2.1, cd: .23, frontalArea: 2.63,
      push: 8.25, power: 155, powerFade: .22, top: 155 * MPH, reverse: 9, rearShare: .62,
      brake: 11.5, regen: 1.9, regenPower: 38, grip: 1.1, sideRatio: .9, lock: .587,
      suspension: { high: .55, hub: 49, spring: [34500, 39500], in: [2100, 2350], out: [3650, 3950], bar: [19000, 10500], pitch: 1.55, lean: .42 }
    }
  },
  cyberbeast: {
    id: 'cyberbeast', name: 'Cybertruck Cyberbeast', mph60: 2.6, eye: [-.429, 1.458, -.565], seatTip: .24,
    spec: {
      voice: 'cyberbeast', response: 7.5, mass: 3129, hl: 2.84145, hw: 1.0159, track: 1.772, front: 1.868, back: 1.767,
      radius: .43925, wheelInertia: 5.2, cd: .34, frontalArea: 3.25,
      push: 12.15, power: 200, powerFade: .38, top: 130 * MPH, reverse: 9, rearShare: .71,
      brake: 9.7, regen: 2.05, regenPower: 46, grip: 1.18, sideRatio: .67, lock: .538, rearSteer: .144,
      suspension: { high: .72, hub: 78, spring: [41500, 46000], in: [3150, 3500], out: [5650, 6200], bar: [25500, 16500], anti: .3, pitch: 2.35, lean: .63, tyre: 295000, soft: 2350, bump: .12, droop: .18 }
    }
  }
};
