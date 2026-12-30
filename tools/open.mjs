import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { LOOKS } from '../src/people/head/looks.js';
const HERE = path.resolve(import.meta.dirname, '..'), SCRIPTS = path.join(HERE, 'src/play/interview/scripts'), ROLE = ['Leads the team you would join', 'On the panel today'];
export const NOTICE = 'The people in the interviews and everything they say are invented. The companies are real; they have not taken part or approved.';
export const publicPortraits = new Map([
  ['sm4r', { company: 'remotely', name: 'Sebastián Álvarez' }],
  ['m06r', { company: 'remotely', name: 'Kristian Gosvig' }],
  ['salgueda', { company: 'melso', name: 'Albert Salgueda' }],
  ['alberto', { company: 'didit', name: 'Alberto Rosas' }],
  ['alejandro', { company: 'didit', name: 'Alejandro Rosas' }],
  ['madue', { company: 'itnig', name: 'Berta Madueño' }],
  ['bernat', { company: 'itnig', name: 'Bernat Farrero' }],
  ['jordi', { company: 'itnig', name: 'Jordi Romero' }],
]);
const publicInterviewer = (company, p) => {
  const portrait = publicPortraits.get(p.person);
  return portrait?.company === company && portrait?.name === p.name;
};
export const privateHeads = Object.keys(LOOKS).filter(id => LOOKS[id].likeness && !publicPortraits.has(id));
const load = f => { globalThis.self ??= globalThis; /* src/net.js, which comes along, expects a page */ return import(pathToFileURL(f).href); };
/** Returns a public copy without changing the source script. Only approved name and portrait pairs keep their original roles. */
export async function veil(script) {
  const { dress } = await load(path.join(HERE, 'src/play/interview/people.js')), o = structuredClone(dress(script, false, undefined, true)); o.role.url = script.role?.url || ''; const faces = new Map(); let n = 0;
  const panel = (was, now) => {
    for (const [k, p] of Object.entries(was || {})) {
      if (p.invented) continue;
      if (publicInterviewer(script.company, p)) {
        now[k] = structuredClone(p);
        continue;
      }
      if (!faces.has(p.name)) faces.set(p.name, ROLE[n++ % ROLE.length]);
      Object.assign(now[k], { title: faces.get(p.name), invented: true });
    }
  };
  delete o.masked;
  const say = x => typeof x === 'string' ? x.replace(/\bI started this\b/g, 'I run this').replace(/\bco-?founder/gi, 'boss').replace(/\bfounders\b/g, 'bosses').replace(/\bfounder\b/g, 'boss').replace(/\bFounder/g, 'Boss') : Array.isArray(x) ? x.map(say) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, ['url', 'then', 'who', 'person', 'gender', 'flag', 'sets', 'needs', 'id'].includes(k) ? v : say(v)])) : x;
  const copy = say(o);
  panel(script.people, copy.people);
  panel(script.dream?.people, copy.dream?.people);
  return copy;
}
export async function privateNames() {
  const names = new Set(), published = new Set([...publicPortraits.values()].map(p => p.name));
  for (const f of fs.readdirSync(SCRIPTS).filter(f => f.endsWith('.js'))) {
    const s = (await load(path.join(SCRIPTS, f))).default;
    if (s.company === 'example') continue;
    for (const p of [...Object.values(s.people || {}), ...Object.values(s.dream?.people || {})]) {
      if (!p.invented && !published.has(p.name)) names.add(p.name);
    }
  }
  return names;
}
export const publicCopy = () => { let out; return { name: 'public-copy', enforce: 'pre', apply: () => !!process.env.PUBLIC, configResolved(c) { out = path.resolve(c.root, c.build.outDir); },
  async load(id) { const f = id.split('?')[0]; if (path.dirname(f) === SCRIPTS && f.endsWith('.js')) { const s = (await load(f)).default; return `export default ${JSON.stringify(s?.people ? await veil(s) : s)};`; } if (f.endsWith('src/play/interview/people.js')) { const t = fs.readFileSync(f, 'utf8'), n = t.replace(/export const NOTICE = '[^']*';/, `export const NOTICE = ${JSON.stringify(NOTICE)};`); if (n === t) throw new Error('NOTICE not found'); return n; } },
  writeBundle() { for (const id of privateHeads) fs.rmSync(path.join(out, 'data/heads', id + '.bin'), { force: true }); } }; };
