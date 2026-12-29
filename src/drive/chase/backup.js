import * as THREE from 'three';

const LOSE = 3, DELAY = 10, ID = 'backup caller';
const SIGNAL = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><path fill="#ffcb26" d="M0 0h48v48H0z"/><path fill="none" stroke="#101c38" stroke-width="4" stroke-linecap="round" d="M9 10Q-2 23 9 36m30-26q11 13 0 26M15 16q-5 7 0 14m18-14q5 7 0 14M24 24v14"/><circle cx="24" cy="23" r="5" fill="#101c38"/></svg>');

export class BackupCall {
  constructor(chase, caller) {
    this.caller = caller; this.seconds = chase.level.next; this.blind = 0;
    const arrow = chase.signal ??= new THREE.Mesh(new THREE.ConeGeometry(.58, .92, 4), new THREE.MeshBasicMaterial({ color: 0xffcb26, fog: false }));
    arrow.rotation.x = Math.PI; chase.drive.scene.add(arrow); this.arrow = arrow;
    this.map = chase.drive.gps()?.blips;
    this.map?.add({ id: ID, icon: 'cop', logo: SIGNAL, label: 'Calling backup', edge: true, live: () => this.caller && !caller.dead && chase.state === 'hunt' ? [caller.x, caller.z] : null, count: () => Math.ceil(LOSE - this.blind) + 's' });
    chase.board.flash('Calling backup', 'Lose the yellow marker for 3 s', 'warn');
  }

  step(dt, chase) {
    const u = this.caller; if (!u) return;
    const present = !u.dead && chase.units.includes(u);
    this.blind = present && u.sees ? 0 : this.blind + dt;
    if (this.blind >= LOSE - 1e-6) {
      this.seconds += DELAY; this.clear(); chase.board.flash('Call cut off', 'Backup delayed 10 s'); return;
    }
    if (!present) { this.arrow.removeFromParent(); this.map?.remove(ID); this.map = null; return; }
    this.arrow.visible = chase.state === 'hunt';
    this.arrow.position.set(u.x, u.item.y + 3.2 + Math.sin(chase.t * 5) * .14, u.z);
    this.arrow.rotation.y = chase.t * 2;
  }

  clear() { this.caller = null; this.arrow.removeFromParent(); this.map?.remove(ID); }
}
