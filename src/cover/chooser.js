import { PEOPLE, CLOTHES, HELMETS } from '../together/people.js';
import { LONGEST, allowed, madeUp } from '../together/names.js';
import { me, change, shuffle } from '../together/me.js';
import { COLOURS, DEFAULT_PAINT } from '../drive/colours.js';
import { MODELS } from '../drive/models.js';

const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, dot = (x, y) => `<circle cx="${x}" cy="${y}" r="1.100" fill="currentColor" stroke="none"/>`;
const DICE = line(`<rect x="3.600" y="3.600" width="16.800" height="16.800" rx="4"/>${dot(8.4, 8.4)}${dot(15.6, 8.4)}${dot(12, 12)}${dot(8.4, 15.6)}${dot(15.6, 15.6)}`);
const hex = c => '#' + c.toString(16).padStart(6, '0'), make = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };
/** The picture of one of the people, out of the one sheet that has them all in a row. */
export const portrait = id => `background-image:url(./cover/people.webp);background-position:${PEOPLE.findIndex(p => p.id === id) / (PEOPLE.length - 1) * 100}% 0`;
/** One of several to choose: round buttons that the arrow keys go through. list: [value, what a screen reader says, style, class]. */
function round(name, list, now, pick) {
  const box = make('div', name === 'faces' ? 'round faces' : 'round'); box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', name); const all = list.map(([value, says, style, kind]) => { const b = make('button', kind); b.type = 'button'; b.style.cssText = style; b.title = says; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', says); b.onclick = () => pick(value); box.append(b); return b; });
  const mark = () => all.forEach((b, i) => { const on = list[i][0] === now(); b.setAttribute('aria-checked', on); b.tabIndex = on || !list.some(q => q[0] === now()) && !i ? 0 : -1; });
  box.onkeydown = e => { const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault(); e.stopPropagation(); const i = (all.indexOf(document.activeElement) + step + all.length) % all.length; all[i].focus(); pick(list[i][0]); }; mark(); return { box, mark };
}
export function carChooser() {
  const row = make('div', 'paintwork'), paint = make('div', 'paints');
  const models = make('div', 'models'), menu = make('select'), drift = make('button', 'drift', 'Drift');
  menu.setAttribute('aria-label', 'Car model');
  for (const { id, name } of Object.values(MODELS)) menu.add(new Option(name, id));
  drift.type = 'button';
  drift.title = 'Drift mode: use the accelerator to slide through bends';
  let colour = DEFAULT_PAINT, slide = false;
  if (!new URLSearchParams(location.search).has('film')) try {
    const id = localStorage.getItem('volta-car-model'), saved = localStorage.getItem('volta-car-colour');
    if (Object.hasOwn(MODELS, id)) menu.value = id;
    slide = localStorage.getItem('volta-car-drift') === 'on';
    const i = COLOURS.findIndex(c => c.name === saved);
    colour = i >= 0 ? i : MODELS[menu.value].paint ?? DEFAULT_PAINT;
  } catch {}
  const swatches = round('Car colour', COLOURS.map((c, i) => [i, c.name, '--c:' + c.swatch]), () => colour, i => {
    colour = i;
    swatches.mark();
    try { localStorage.setItem('volta-car-colour', COLOURS[i].name); } catch {}
    row.dispatchEvent(new Event('change', { bubbles: true }));
  });
  const arrow = (step, title, path) => {
    const button = make('button', '', line(`<path d="${path}"/>`));
    button.type = 'button';
    button.setAttribute('aria-label', title);
    button.onclick = () => {
      menu.selectedIndex = (menu.selectedIndex + step + menu.length) % menu.length;
      menu.dispatchEvent(new Event('change', { bubbles: true }));
    };
    return button;
  };
  menu.onchange = () => {
    colour = MODELS[menu.value].paint ?? DEFAULT_PAINT;
    paint.classList.toggle('steel', menu.value === 'cyberbeast');
    swatches.mark();
    try {
      localStorage.setItem('volta-car-model', menu.value);
      localStorage.setItem('volta-car-colour', COLOURS[colour].name);
    } catch {}
  };
  drift.setAttribute('aria-pressed', slide);
  drift.onclick = () => {
    slide = !slide;
    drift.setAttribute('aria-pressed', slide);
    try { localStorage.setItem('volta-car-drift', slide ? 'on' : 'off'); } catch {}
  };
  models.append(arrow(-1, 'Previous car', 'M15 5l-7 7 7 7'), menu, arrow(1, 'Next car', 'M9 5l7 7-7 7'));
  paint.classList.toggle('steel', menu.value === 'cyberbeast');
  paint.append(swatches.box, drift);
  row.append(models, paint);
  return { row, get model() { return menu.value; }, get colour() { return colour; }, get drift() { return slide; } };
}

/** The name, to be typed over. What may not be shown gives way to a made-up one. */
export function nameField() {
  const f = make('input', 'nick'); f.type = 'text'; f.maxLength = LONGEST; f.autocomplete = 'off'; f.spellcheck = false; f.setAttribute('autocapitalize', 'words'); f.setAttribute('enterkeyhint', 'done'); f.setAttribute('aria-label', 'Your name'); f.name = 'nickname'; const fill = () => { if (document.activeElement !== f) f.value = me.name; }, wide = () => { f.style.width = `${Math.max(4, [...f.value].length) + 1.5}ch`; };
  f.oninput = wide; f.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') f.blur(); if (e.key === 'Escape') { f.value = me.name; f.blur(); } }; f.onfocus = () => f.select(); f.onblur = () => { const n = allowed(f.value), good = !!n; if (n !== me.name) change(good ? { name: n, own: true } : { name: madeUp(), own: false }); f.value = me.name; wide(); }; fill(); wide(); return { box: f, mark: () => { fill(); wide(); } };
}
export function choices() {
  const box = make('div', 'choices');
  const faces = round('faces', PEOPLE.map(p => [p.id, p.is, portrait(p.id)]), () => me.person, person => change({ person }));
  const marks = [faces.mark];
  box.append(faces.box);
  const colours = (label, control, list, now, pick) => {
    const row = make('div', 'hue'), swatches = round(label, list.map(([name, c], i) => [i, name, c === null ? '' : '--c:' + hex(c), c === null ? 'none' : '']), now, pick);
    row.append(control, swatches.box);
    box.append(row);
    marks.push(swatches.mark);
  };
  for (const [key, label, styles, palette] of CLOTHES) {
    const style = make('select', 'garment');
    style.setAttribute('aria-label', label);
    for (const [id, name] of styles) style.add(new Option(name, id));
    style.onchange = () => change({ [key]: [style.value, me[key][1]] });
    style.onkeydown = e => { if (e.key !== 'Escape') e.stopPropagation(); };
    marks.push(() => { style.value = me[key][0]; });
    colours(label + ' colour', style, palette, () => me[key][1], i => change({ [key]: [me[key][0], i] }));
  }
  colours('Helmet', make('span', '', 'Helmet'), HELMETS, () => me.helmet, helmet => change({ helmet }));
  const mark = () => marks.forEach(refresh => refresh());
  mark();
  return { box, mark };
}
export const randomButton = () => { const b = make('button', 'pill', `${DICE}<span>Random</span>`); b.type = 'button'; b.onclick = shuffle; return b; };

export function coverChooser(cover, bikes, car) {
  const dialog = cover.querySelector('.setup'), menu = cover.querySelector('.menu'), done = dialog.querySelector('.done');
  const customize = cover.querySelector('.customize'), face = customize.querySelector('.face');
  const profile = make('div', 'profile'), name = nameField(), all = choices();
  profile.append(name.box, randomButton());
  cover.querySelector('.loadout').append(bikes, car.row);
  done.before(profile, all.box);
  const mark = () => { face.style.cssText = portrait(me.person); name.mark(); all.mark(); };
  const show = () => {
    const way = menu.querySelector('input:checked');
    bikes.hidden = way.value !== 'bike';
    car.row.hidden = way.value !== 'car';
  };
  mark();
  show();
  addEventListener('me', mark);
  for (const option of menu.querySelectorAll('input')) option.onchange = show;
  customize.onclick = () => dialog.showModal();
  done.onclick = () => dialog.close();
  return () => removeEventListener('me', mark);
}
