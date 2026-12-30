// Says what is wrong with the files of the story, in words: cities/<name>/data/story. No browser needed: tools/play/story.test.mjs reads every mission with it, and the game before it begins one.
/** What each kind of step must and may have, beside `do`, `text`, `hint`, `message` and `checkpoint`, which any of them may. */
const KINDS = { go: { must: ['to', 'text'], may: ['near', 'after', 'in', 'stop'] }, talk: { must: ['with', 'lines'], may: [] }, board: { must: ['text'], may: [] }, escape: { must: ['text', 'in'], may: ['cars', 'patience'] },
  shift: { must: ['text', 'room'], may: ['good', 'fail', 'poor'] }, dance: { must: ['text', 'room'], may: ['good', 'fail', 'poor'] }, overhear: { must: ['room', 'who', 'lines'], may: [] }, race: { must: ['text', 'race', 'rival'], may: ['fail', 'poor'] }, act: { must: ['text', 'act'], may: ['fail'] }, burn: { must: ['text', 'to'], may: [] } };
const ANY = ['do', 'text', 'hint', 'message', 'checkpoint'], place = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

/** A list of complaints; empty if the mission can be played. */
export function complaints(story, M) {
  const L = [], say = (where, what) => L.push(`${M?.id ?? '?'}, ${where}: ${what}`), known = id => id === 'you' || !!story.actors[M?.cast?.[id]?.is ?? id];
  if (!M?.id || !M.title) say('head', 'needs an id and a title'); if (!story.missions.includes(M?.id)) say('head', 'is not in the list of story.json'); for (const f of [M.film, M.after]) if (f && !story.films?.includes(f)) say('head', `no such film: ${f}`);
  for (const [id, c] of Object.entries(M.cast || {})) { if (!story.actors[c.is ?? id]) say(`cast ${id}`, 'nobody of that name in story.json'); if (!place(c.at)) say(`cast ${id}`, 'needs at: [lat, lon]'); }
  for (const [id, c] of Object.entries(M.places || {})) if (!c.name || !place(c.at)) say(`place ${id}`, 'needs a name and at: [lat, lon]');
  if (!M.start?.station && !place(M.start?.at)) say('start', 'needs a station or at: [lat, lon]');
  if (M.van && (!M.van.model || !place(M.van.at))) say('van', 'needs a model and at: [lat, lon]');
  if (!M.steps?.length) say('steps', 'there are none'); else if (!M.steps[0].checkpoint) say('step 1', 'must be a checkpoint, for a retry has to begin somewhere');
  (M.steps || []).forEach((s, i) => {
    const at = `step ${i + 1}`, K = KINDS[s.do]; if (!K) return say(at, `no such kind: ${s.do}`);
    for (const k of K.must) if (s[k] === undefined) say(at, `${s.do} needs ${k}`); for (const k of Object.keys(s)) if (![...ANY, ...K.must, ...K.may].includes(k)) say(at, `${s.do} does not know ${k}`);
    for (const id of [s.to, s.with].filter(Boolean)) if (!M.cast?.[id] && !M.places?.[id]) say(at, `${id} is neither in the cast nor a place`);
    if (s.do === 'overhear' && (s.who.length !== 2 || s.who.some(id => !story.actors[id]))) say(at, 'needs who: two people of story.json'); if (s.do === 'race' && !story.actors[s.rival]?.car) say(at, `${s.rival} has no car in story.json`);
    if (s.message && !known(s.message.from)) say(at, `a message from nobody: ${s.message.from}`); if ((s.in || s.do === 'board') && !M.van) say(at, 'the mission has no van');
    if (s.do === 'talk' && s.checkpoint) say(at, 'a talk cannot be a checkpoint: put it on the step after');
    const lines = X => (X || []).forEach(l => { if (l.choose) return l.choose.forEach(c => { if (!c.say) say(at, 'an answer without words'); lines(c.then); }); if (!l.say || !known(l.who)) say(at, `a line without words or by nobody: ${JSON.stringify(l)}`); }); lines(s.lines);
  });
  return L;
}

const PLACES = ['open', 'fire', 'train', 'platform', 'vines'], points = P => Array.isArray(P) && P.length > 1 && P.every(p => p.length === 3 && p.every(Number.isFinite));
/** The same for a film (src/story/film.js). */
export function filmComplaints(M) {
  const L = [], say = (i, what) => L.push(`${M?.id ?? '?'}, shot ${i + 1}: ${what}`); if (!M?.shots?.length) return ['a film without shots'];
  M.shots.forEach((s, i) => {
    if (!PLACES.includes(s.set)) say(i, `no such set: ${s.set}`); if (!(s.sec > 1)) say(i, 'needs sec'); if (!points(s.eye) || !points(s.look)) say(i, 'eye and look need two places or more'); if (s.lens?.length !== 2) say(i, 'needs lens: [from, to]');
    if (s.set === 'vines' && !place(s.with?.at)) say(i, 'needs with: { who, at: [x, z], yaw }'); if (['open', 'fire', 'vines'].includes(s.set) && !place(s.stand)) say(i, 'needs stand: [x, z]'); if (s.set === 'train' && !s.to) say(i, 'needs to: where the train goes on to'); if (s.set === 'platform' && M.shots[i - 1]?.set !== 'train') say(i, 'comes right after the train');
    let last = 0; for (const [a, b, t] of s.say || []) { if (!t || a < last || b <= a || b > s.sec) say(i, `words at a wrong time: ${t}`); else if (t.length / (b - a) > 20) say(i, `too quick to read: ${t}`); last = b; }
  });
  return L;
}
