import { Vector3 } from 'three';
import './live.css';
import { audience } from './audience.js';
import { panel, mark } from './studio.js';
import { endings, rounds, speakers } from './pitch.js';
import { atGarage } from './doors.js';
import { flex } from './plan.js';
import { Tertulia, tertulia } from './tertulia.js';

const quit = { text:'Leave the mic', quit:true };
const reactions = ['weak','fair','great'];

const verdict = score => score>=6 ? 2 : score>=3 ? 1 : 0;

export class LivePitch {
  constructor(visit) {
    this.visit = visit;
    this.f = visit.foot;
    this.room = visit.room;
    this.sound = visit.G.sound;
    this.actors = {};
    this.clips = new Map();
    this.cheer = 0;
    this.audience = audience(visit);
    this.load();
  }

  async load() {
    try {
      const {makeActor} = await import('./presenters.js');
      for (const role of Object.keys(panel)) {
        if (this.closed) return;
        const actor = await makeActor(role,this.visit.G.renderer);
        if (this.closed) { actor.dispose(); return; }
        this.actors[role] = actor;
        this.room.root.add(actor.root);
        actor.look = this.point(mark[0],1.6,mark[1]);
        actor.settle(.6);
      }
    } catch (error) {
      if (!this.closed) console.error('Loading the Itnig stage',error);
    }
  }

  point(x,y,z) {
    const floor = this.room.floors, [a,b] = floor.out(x,z);
    return new Vector3(a,floor.fy+y,b);
  }

  near() {
    const m = this.point(mark[0],0,mark[1]);
    return Math.hypot(m.x-this.f.pos.x,m.z-this.f.pos.z)<2.05;
  }

  start() {
    this.played = true;
    this.stopListening();
    const f = this.f, spot = this.point(mark[0],0,mark[1]);
    this.before = [f.pos.x,f.pos.z,f.y,f.yaw];
    f.land(this.room.floors,spot.x,spot.z,spot.y,this.room.floors.fa+Math.PI/2);
    this.visit.G.walk.head = f.yaw;
    f.blend = null;
    f.ask.root.classList.add('on-air');
    this.sound.start();
    this.score = 0;
    this.question(0);
  }

  cut(role) {
    const f = this.f, tall = innerWidth<=innerHeight;
    this.role = role;
    this.aspect = innerWidth/innerHeight;
    const shot = (from,at,fov) => {
      const relative = p => { p.y -= f.lift; return p.toArray(); };
      this.shot = f.shot = {from:relative(from),at:relative(at),fov};
    };
    const [mx,mz] = mark;
    if (role==='seat') {
      const from = new Vector3(f.sat.x,this.room.floors.fy+2.03,f.sat.z);
      shot(from,this.point(mx+1.68,1.58,mz),tall?70:42);
      return;
    }
    if (role==='hosts') {
      shot(this.point(mx-(tall?2.45:.65),1.81,mz),this.point(panel.bernat.x,1.39,mz),tall?80:43);
      return;
    }
    if (role==='audience') {
      const [x,z] = mark;
      shot(this.point(x+2.62,2.44,z),this.point(x-3.35,tall?.38:1.28,tall?z:z-1.5),tall?76:49);
      return;
    }
    const {x,z,y,yaw} = panel[role], eye = role==='berta'?1.6:y+1.28;
    const angle = role==='berta' ? (Math.atan2(mx-x,z-mz)+yaw)/2 : yaw;
    const d = tall?1.41:1.32, sx = Math.sin(angle), sz = -Math.cos(angle);
    let shift = tall ? 0 : Math.min(.32,this.aspect*.16);
    if (this.showing && role==='jordi') shift = -shift;
    const drop = tall ? (this.showing ? .21 : .32) : .08;
    shot(this.point(x+sx*d,eye+.04,z+sz*d),this.point(x+sz*shift,eye-drop,z-sx*shift),tall?48:36);
  }

  clip(id) {
    const c = this.sound.c;
    if (!c) return null;
    if (!this.clips.has(id)) {
      const audio = fetch(`./data/voices/itnig/${id}.mp3`)
        .then(r=>r.ok?r.arrayBuffer():Promise.reject())
        .then(bytes=>c.decodeAudioData(bytes)).catch(()=>null);
      this.clips.set(id,audio);
    }
    return this.clips.get(id);
  }

  hush() {
    clearTimeout(this.silentEnd);
    this.cheer = 0;
    if (this.source) this.source.onended = null;
    this.source?.stop();
    this.applause?.stop();
    this.applause = this.source = null;
    for (const actor of Object.values(this.actors)) actor.hush();
  }

  applaud() {
    this.cheer = 2.4;
    this.applause = this.audience?.applaud();
  }

  async speak(card,role,id,after) {
    const buffer = await this.clip(id);
    if (this.closed || this.f.ask.now!==card || this.card!==card) return;
    const seconds = buffer?.duration ?? card.text.split(' ').length/2.7;
    const finish = () => {
      if (!this.closed && this.card===card && this.f.ask.now===card) after?.();
    };
    if (buffer && this.sound.m) {
      const src = this.source = this.sound.c.createBufferSource();
      src.buffer = buffer;
      src.connect(this.sound.m.ui);
      src.onended = finish;
      src.start();
    } else if (after) this.silentEnd = setTimeout(finish,seconds*1000);
    this.perform(role,card.text,seconds);
  }

  perform(role,text,seconds,loud) {
    for (const [name,actor] of Object.entries(this.actors)) {
      if (name===role) {
        actor.do('talk');
        actor.speak(text,seconds,loud);
      } else actor.listen(seconds);
    }
  }

  async tuneIn() {
    this.sound.start();
    if (this.broadcast) return;
    this.hush();
    this.played = true;
    const show = this.broadcast = {};
    const buffer = await this.clip('tertulia');
    if (this.broadcast!==show) return;
    show.track = new Tertulia(this.sound,buffer);
  }

  listen() {
    this.tuneIn();
    const caption = document.createElement('div');
    caption.className = 'itnig-caption';
    caption.setAttribute('aria-live','polite');
    this.f.ask.root.append(caption);
    caption.textContent = 'La Tertulia de Itnig · Bernat & Jordi';
    this.showing = {caption};
    this.cut('seat');
  }

  radio(dt) {
    const [x,z] = atGarage(this.f.pos), inHall = z<flex.outline[4][1];
    if (!this.played && inHall && x<mark[0]-2) this.tuneIn();
    const track = this.broadcast?.track;
    if (!track) return;
    const seated = this.showing;
    const gain = inHall ? Math.max(.12,.48-.02*Math.abs(x-mark[0])) : 0;
    track.update(dt,seated ? 1 : gain);
    if (track.time>=track.duration) {
      this.stopListening();
      if (seated) this.applaud();
      return;
    }
    const {cue} = track;
    const [,role,text,translation] = tertulia[cue];
    const end = tertulia[cue+1]?.[0] ?? track.duration;
    if (this.broadcast.cue!==cue && this.actors[role]) {
      this.broadcast.cue = cue;
      const listener = role==='bernat' ? panel.jordi : panel.bernat;
      for (const [name,actor] of Object.entries(this.actors)) {
        actor.hush();
        const other = name===role ? listener : panel[role];
        actor.look = name==='berta' && cue%3!==1 ? this.point(mark[0]-5,1.36,mark[1]) : this.point(other.x,1.5,other.z);
      }
      this.perform(role,text,end-track.time,track.loud);
    }
    if (!seated || seated.cue===cue) return;
    const by = document.createElement('strong');
    by.textContent = `${speakers[role]}  ·  La Tertulia  ·  12 Mar 2026`;
    seated.caption.replaceChildren(by,translation);
    if (seated.cue!==undefined) {
      if (end-track.time>2.6) this.cut(role);
      else if (this.role!==role) this.cut('hosts');
    }
    seated.cue = cue;
  }

  stopListening() {
    if (!this.broadcast) return;
    this.broadcast.track?.stop();
    this.broadcast = null;
    this.clips.delete('tertulia');
    this.hush();
    for (const actor of Object.values(this.actors)) actor.look = this.point(mark[0],1.6,mark[1]);
    if (!this.showing) return;
    if (this.f.shot===this.shot) this.f.shot = null;
    this.role = this.shot = null;
    this.showing.caption.remove();
    this.showing = null;
  }

  show(role,id,title,text,small,options,after) {
    this.hush();
    this.cut(role);
    const who = `● LIVE   /   itnig   ·   ${speakers[role]}`;
    this.card = {chat:true,who,title,text,small,options:[...options,quit]};
    this.f.ask.show(this.card);
    this.speak(this.card,role,id,after);
  }

  question(i) {
    const {question,answers} = rounds[i];
    const note = i===0 ? 'Scripted pitch · Stock AI voices' : '';
    this.show('berta',`question-${i}`,`Molla  ·  ${i+1} / ${rounds.length}`,question,note,answers.map(([text],j)=>({text,go:()=>this.answer(i,j)})));
    answers.forEach((_,j)=>this.clip(`reply-${i}-${j}`));
  }

  answer(i,j) {
    const {host,answers} = rounds[i], [,points,text,translation] = answers[j];
    this.score += points;
    const more = i+1<rounds.length;
    const next = {text:more?'Next question':'Hear the verdict',go:()=>more?this.question(i+1):this.verdict()};
    this.show(host,`reply-${i}-${j}`,'',text,translation,[next],()=>{
      for (const actor of Object.values(this.actors)) actor.react(reactions[points]);
      this.cheer = points*.45;
    });
  }

  verdict() {
    const n = verdict(this.score);
    const [role,text,translation] = endings[n];
    const exit = this.room.doors[0], [,,,back,label] = exit;
    this.show(role,`closing-${n}`,['Try another pitch','A second meeting','Two introductions'][n]+`  ·  ${this.score}/8`,text,translation,[
      {text:'Pitch again',go:()=>{ this.score=0; this.question(0); }},
      {text:'Back to '+label,go:()=>back==='street'?this.visit.leave(exit):this.visit.go(back,'flex')},
    ],()=>{
      this.cut('audience');
      this.applaud();
    });
  }

  stop() {
    this.hush();
    const f = this.f;
    f.ask.root.classList.remove('on-air');
    if (this.card && f.ask.now===this.card) f.ask.close();
    if (this.shot && f.shot===this.shot) f.shot = null;
    if (this.before && f.floor===this.room.floors) {
      f.land(f.floor,...this.before);
      this.visit.G.walk.head = f.yaw;
    }
    this.card = this.shot = this.before = null;
  }

  draw(camera,dt) {
    if (this.showing && !this.f.sat) this.stopListening();
    if (!this.card && (!this.played || this.broadcast)) this.radio(dt);
    if (this.card && this.f.ask.now!==this.card) this.stop();
    if ((this.card || this.showing) && this.aspect!==innerWidth/innerHeight) this.cut(this.role);
    this.cheer = Math.max(0,this.cheer-dt);
    this.audience?.draw(camera,dt,this.cheer);
    for (const actor of Object.values(this.actors)) {
      actor.far(camera.position.distanceTo(actor.headAt()));
      actor.update(dt);
    }
  }

  dispose() {
    this.closed = true;
    this.stopListening();
    this.stop();
    this.audience?.leave();
    for (const actor of Object.values(this.actors)) actor.dispose();
    this.clips.clear();
  }
}
