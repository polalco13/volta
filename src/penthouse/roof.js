// The penthouse as the city sees it: it stands on its tower, and its door in the street, for as long as the cell of the tower does. Only this file is loaded from the start.
import { H } from '../land.js';
import { CORE, FRAME, level, step, toWorld, DOOR } from './place.js';

export function penthouseRoof(streets, city) {
  city.gone.add(CORE); // the old machine room; its walls in the street stay solid
  return {
    *add(cell) {
      const own = cell.pack.head.own;
      if (!own || !cell.pack.get('gid').subarray(0, own).includes(CORE)) return;
      let parts;
      const failed = e => console.error('penthouse', e);
      Promise.all([import('./build.js'), import('./finishes.js'), import('./shell.js')]).then(m => (parts = m), e => (failed(e), (parts = [])));
      while (!parts) {
        yield 'wait';
        if (cell.over) return;
      }
      if (!parts.length) return;
      const [{ Build }, { Finishes }, { shell, terrace, porch }] = parts,
        y = level(),
        finishes = new Finishes(y),
        meshes = [];
      cell.penthouse = {
        finishes,
        show(on) {
          for (const mesh of meshes) mesh.visible = on;
        },
      };
      const stand = (b, name, x, h, z) => {
        const root = b.finish(finishes, name),
          here = root.children.slice();
        for (const mesh of here) {
          mesh.position.set(x, h, z);
          mesh.rotation.y = -FRAME.yaw;
          mesh.seenId = -1; // the eye may stand inside it: it must hide nothing
          cell.put(mesh);
        }
        return here;
      };
      const house = new Build();
      shell(house, false);
      yield;
      terrace(house, false);
      yield;
      meshes.push(...stand(house, 'penthouse', FRAME.x, y, FRAME.z));
      yield;
      const door = new Build(),
        [x, z] = toWorld(0, DOOR.z);
      porch(door);
      stand(door, 'penthouse door', x, H(...step) + streets.height(...step), z);
    },
    *remove(cell) {
      cell.penthouse?.finishes.dispose();
      cell.penthouse = null;
    },
  };
}
