import { aisle, cafe, flex, inGarage, toWorld } from './plan.js';
import { bar } from '../old-fashioned/entrance.js';

const pi = Math.PI;
export const cafeDoors = cafe.study.entry.map(([left,depth,right],i)=>{
  const entry = (left+right)/2, [x,z] = toWorld(cafe,entry,depth);
  return {id:'cafe',name:i ? 'Syra Coffee · Pujades 100' : 'Itnig Café · Pujades 100',x,z,yaw:pi/2,entry,depth};
});
const [gx,gz] = toWorld(flex,0,aisle.z);
export const garage = { id:'flex', name:'Itnig Podcast · Garage', x:gx, z:gz, yaw:pi*.75 };

/** Signed distances along and across the garage aisle. Positive depth is inside the hall. */
export function atGarage({x,z}) {
  const dx = x-gx, dz = z-gz;
  return [(dx+dz)*Math.SQRT1_2,aisle.z+(dz-dx)*Math.SQRT1_2];
}

export const mansion = {id:'villa',name:'Casa 2037 · Pedralbes',x:-5216.28,z:-725.38,yaw:2.62};

export const entrances = [
  bar, mansion,
  { id: 'p0', name: 'Itnig Spaces · Pujades 94', x: 1997.55, z: -1031.72, yaw: pi },
  { id: 'garden', name: 'Itnig · The Garden', x: 1976.3, z: -1022.1, yaw: pi * .75 },
  { id: 'coworking', name: 'Itnig · Pujades 69', x: 1996, z: -1079.55, yaw: 0 },
  cafeDoors[0],
  garage,
  { id: 'c0', name: 'Factorial · Illacuna', x: 2436.42, z: -1563.03, yaw: pi * .25 },
];

export function markEntrances(gps) {
  for (const door of entrances) {
    const [x,z] = pavement(door);
    const data = {text:'Walk up to the entrance and press E.'};
    if (door===bar) {
      data.text = 'Look for the projecting BAR sign. Order a cocktail at the black counter.';
      data.address = bar.address;
      data.search = ['Old Fashioned','Bourbon & Rye Cocktail House',bar.address];
    }
    if (door===mansion) {
      data.text = 'Step through the gate to a fictional 2037. Find the robot butler by the pool.';
      data.search = ['Pedralbes mansion', 'Tesla butler'];
    }
    if (door.id==='p0') {
      data.text = 'Use the glass door marked 22@ on the corner of Pujades and Àlaba. Join the live podcast at reception.';
      data.address = 'Carrer de Pujades 94–96';
    }
    if (door===garage) {
      data.text = 'Walk under the raised yellow shutter beside Itnig Café. Follow the centre aisle to the microphone.';
      data.address = 'Carrer de Pujades 100';
      data.search = ['Itnig Flexroom', 'Itnig Garage'];
    }
    if (door.id==='cafe') {
      data.text = 'Enter through either glass door under the awning. Order at the Syra Coffee counter or walk left to the live podcast.';
      data.search = ['Syra Coffee', 'Itnig Coffee'];
    }
    gps.add({id:'poblenou '+door.id, x,z, icon:'door', label:door===bar?bar.name+' Cocktail Bar':door.id==='p0'?'Itnig Spaces':door.name, data});
  }
}

export function pavement({x, z, yaw}) {
  return [x - 1.65 * Math.sin(yaw), z + 1.65 * Math.cos(yaw)];
}

const street = 'street', lift = 'lift';
const upstairs = [13.35, 25.35, 0, lift, 'Lift', .85];
export const doors = {
  p0: [[8.3, 5.86, .75*pi, street, 'Pujades', 3.11], [13.32, 6.78, pi, 'p1', 'P1 · Offices'], [18.55, 36.69, 0, 'studio', 'Recording studio'], [8.8, 10.44, 0, 'flex', 'Live podcast']],
  p1: [[13.32, 11.5, pi, 'p0', 'P0 · Reception']],
  studio: [[4.5, 7.9, 0, 'p0', 'Reception'], [6.8, 7.84, 0, 'flex', 'Live podcast']],
  garden: [[.04, 3.8, pi/2, street, 'Pujades'], [7.3, 2.2, -pi/2, 'flex', 'Live podcast']],
  coworking: [[11.7, 17.96, 0, street, 'Pujades', .64]],
  flex: [
    [.05, aisle.z, pi/2, street, 'Pujades · Garage',aisle.yaw,garage],
    ...cafeDoors.map((door,i)=>[...inGarage(door.entry,door.depth-.05), pi/4, street, i?'Pujades · Syra':'Pujades · Café',i ? .04 : pi/4,door]),
  ],
  c0: [[3.5, 36.05, 0, street, 'Llacuna', .5], [14, 30.53, pi, lift, 'Lift']],
  c1: [upstairs], c2: [upstairs], c3: [upstairs], c4: [upstairs],
  a: [[23, 10.75, 0, lift, 'Lift']],
};

export const directory = {
  c0: 'C · Lobby and street', c1: 'C1 · Town hall', c2: 'C2 · Terrace',
  c3: 'C3 · Team floor', c4: 'C4 · Quiet floor', a: 'A · Offices',
};
