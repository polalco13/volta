import { Vector3 } from 'three';
import { finishes } from '../cover/finish.js';
import { assembleCar } from '../cover/studio.js';
import { loadCar } from '../drive/car-mesh.js';
import { TESLAS } from '../drive/teslas.js';

const parking = [
  {id:'cyberbeast',color:5,x:-13.6,z:5.1,yaw:2.54},
  {id:'s',color:4,x:-17.51,z:6.42,yaw:2.54},
];

export function motorCourt(k) {
  for (const {id,x,z,yaw} of parking) {
    const {hw,hl} = TESLAS[id].spec;
    k.at(x,z,yaw,()=>k.block(0,0,hw*2,hl*2,1.7));
  }
}

export async function park(service) {
  await Promise.all(parking.map(async ({id,x,z,yaw,color})=>{
    const spec = TESLAS[id];
    try {
      const files = await loadCar(id,true);
      if (service.closed) return;
      const finish = finishes();
      finish.paint(color);
      const car = assembleCar(files,finish.materials,new Vector3(...spec.eye));
      car.root.name = spec.name;
      car.root.position.set(x,.012,z);
      car.root.rotation.y = -yaw;
      service.room.root.add(car.root);
      service.cars.push({car,finish});
    } catch (error) {
      if (!service.closed) console.warn('Parking '+spec.name,error);
    }
  }));
}
