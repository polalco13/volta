// What the story writes on the screen: the goal at the foot of the picture, the name of a mission, messages, spoken lines between two black bars, and how it ended.
import './story.css';
const el = (c, h, p, t = 'div') => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; p?.append(e); return e; };
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])), /** *word* is the thing to look for. */ marked = s => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');
const GOAL = 9, SMS = 8, NAME = 5.5;
export class StoryHud {
  constructor(root) {
    this.ui = root; const r = this.root = el('story', '', root);
    this.bars = el('story-bars', '<i></i><i></i>', r); this.goalEl = el('story-goal off', '<p></p><small></small>', r); this.goalEl.setAttribute('role', 'status');
    this.nameEl = el('story-name off', '', r); this.sms = el('story-sms off', '<b></b><p></p>', r); this.sms.setAttribute('role', 'status');
    this.line = el('story-line off', '<b></b><p></p><span><kbd>E</kbd></span>', r); this.line.setAttribute('aria-live', 'polite');
    this.under = el('story-under off', '', r); this.under.setAttribute('aria-live', 'polite'); this.place = el('story-place off', '<b></b><p></p>', r); this.leave = el('story-skip off', '<kbd>Space</kbd>Skip', r, 'button');
    this.veil = el('story-veil', '', r); this.end = el('story-end off', '', r); this.end.setAttribute('role', 'dialog');
    this.left = new Map();
  }
  /** Seconds of the game, not of the clock on the wall: nothing runs out behind the menu. */
  step(dt) { for (const [e, t] of this.left) { if (t - dt > 0) this.left.set(e, t - dt); else { this.left.delete(e); e.classList.add('off'); } } }
  flash(e, sec) { e.classList.remove('off'); this.left.set(e, sec); }
  drop(e) { this.left.delete(e); e.classList.add('off'); }
  active(on) { this.ui.classList.toggle('telling', on); if (!on) this.hush(); }
  hush() { for (const e of [this.goalEl, this.nameEl, this.sms, this.line]) this.drop(e); }
  /** The goal: it stands for some seconds and comes back with O. */
  goal(text, hint = '') { if (!text) return this.drop(this.goalEl); this.goalEl.firstChild.innerHTML = marked(text); this.goalEl.lastChild.textContent = hint; this.flash(this.goalEl, hint ? GOAL * 1.6 : GOAL); }
  name(title) { this.nameEl.textContent = title; this.flash(this.nameEl, NAME); }
  message(from, text) { this.sms.firstChild.textContent = from; this.sms.children[1].textContent = text; this.flash(this.sms, SMS); }
  talking(on) { this.ui.classList.toggle('talking', on); if (!on) this.say(); }
  say(who, text) { const l = this.line; l.classList.toggle('off', !text); if (!text) return; l.firstChild.textContent = who; l.children[1].textContent = text; }
  /** The film has the picture. skip: what its button does. */
  film(on, skip) { this.ui.classList.toggle('talking', on); this.leave.classList.toggle('off', !on); this.leave.onclick = on ? skip : null; if (!on) { this.caption(); this.card(); } }
  caption(text) { const e = this.under; e.classList.toggle('off', !text); if (text && e.textContent !== text) e.textContent = text; }
  card(c) { const e = this.place; e.classList.toggle('off', !c); if (c) { e.firstChild.textContent = c[2]; e.lastChild.textContent = c[3]; } }
  /** Dark, and light again. Resolves when it is. */
  dark(on) { this.veil.classList.toggle('on', on); return new Promise(ok => setTimeout(ok, 260)); }
  passed(title, pay) { const e = this.end; e.className = 'story-end won'; e.innerHTML = `<h2>Mission passed</h2><p>${esc(title)}</p>${pay ? `<p class="pay">+€${pay}</p>` : ''}`; this.left.set(e, 5); }
  /** o: { retry, leave }: what its two buttons do. */
  failed(why, o) {
    const e = this.end; this.left.delete(e); e.className = 'story-end lost'; e.innerHTML = `<h2>Mission failed</h2><p>${esc(why)}</p>`; const row = el('row', '', e);
    for (const [key, text, go] of [['E', 'Try again', o.retry], ['X', 'Leave the mission', o.leave]]) { const b = el('', `<kbd>${key}</kbd>${text}`, row, 'button'); b.onclick = go; } row.firstChild.focus({ preventScroll: true });
  }
  clear() { this.drop(this.end); }
}
