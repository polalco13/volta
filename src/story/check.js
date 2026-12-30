// Says what is wrong with the files of the story, in words: cities/<name>/data/story. No browser needed: tools/play/story.test.mjs reads every mission with it, and the game before it begins one.
/** What each kind of step must and may have, beside `do`, `text`, `hint`, `message` and `checkpoint`, which any of them may. */
const KINDS = { go: { must: ['to', 'text'], may: ['near', 'after', 'in', 'stop'] }, talk: { must: ['with', 'lines'], may: [] }, board: { must: ['text'], may: [] }, escape: { must: ['text', 'in'], may: ['cars', 'patience'] } };
const ANY = ['do', 'text', 'hint', 'message', 'checkpoint'], place = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

/** A list of complaints; empty if the mission can be played. */
export function complaints(story, M) {
  const L = [], say = (where, what) => L.push(`${M?.id ?? '?'}, ${where}: ${what}`), known = id => id === 'you' || !!story.actors[id];
  if (!M?.id || !M.title) say('head', 'needs an id and a title'); if (!story.missions.includes(M?.id)) say('head', 'is not in the list of story.json');
  for (const [id, c] of Object.entries(M.cast || {})) { if (!story.actors[id]) say(`cast ${id}`, 'nobody of that name in story.json'); if (!place(c.at)) say(`cast ${id}`, 'needs at: [lat, lon]'); }
  if (M.van && (!M.van.model || !place(M.van.at))) say('van', 'needs a model and at: [lat, lon]');
  if (!M.steps?.length) say('steps', 'there are none'); else if (!M.steps[0].checkpoint) say('step 1', 'must be a checkpoint, for a retry has to begin somewhere');
  (M.steps || []).forEach((s, i) => {
    const at = `step ${i + 1}`, K = KINDS[s.do]; if (!K) return say(at, `no such kind: ${s.do}`);
    for (const k of K.must) if (s[k] === undefined) say(at, `${s.do} needs ${k}`); for (const k of Object.keys(s)) if (![...ANY, ...K.must, ...K.may].includes(k)) say(at, `${s.do} does not know ${k}`);
    for (const id of [s.to, s.with].filter(Boolean)) if (!M.cast?.[id]) say(at, `${id} is not in the cast`);
    if (s.message && !known(s.message.from)) say(at, `a message from nobody: ${s.message.from}`); if ((s.in || s.do === 'board') && !M.van) say(at, 'the mission has no van');
    if (s.do === 'talk' && s.checkpoint) say(at, 'a talk cannot be a checkpoint: put it on the step after');
    const lines = X => (X || []).forEach(l => { if (l.choose) return l.choose.forEach(c => { if (!c.say) say(at, 'an answer without words'); lines(c.then); }); if (!l.say || !known(l.who)) say(at, `a line without words or by nobody: ${JSON.stringify(l)}`); }); lines(s.lines);
  });
  return L;
}
