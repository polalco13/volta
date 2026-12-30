// Every mission of the story can be played, as far as its file says. node --test tools/play/story.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { complaints, filmComplaints } from '../../src/story/check.js';
const DIR = new URL('../../cities/vilafranca/data/story/', import.meta.url), read = f => JSON.parse(fs.readFileSync(new URL(f + '.json', DIR), 'utf8')), story = read('story');
test('every mission of the list has a file without mistakes', () => { for (const id of story.missions) { const M = read(id); assert.equal(M.id, id); assert.deepEqual(complaints(story, M), []); } });
test('every film can be shown and read', () => { for (const id of story.films) assert.deepEqual(filmComplaints(read(id)), []); });
test('no file is left out of the list', () => { assert.deepEqual(fs.readdirSync(DIR).map(f => f.replace('.json', '')).filter(f => f !== 'story').sort(), [...story.missions, ...story.films].sort()); });
test('mistakes are named', () => {
  const bad = structuredClone(read(story.missions[0])); bad.steps[0].to = 'nobody'; bad.steps[1].lines[0].who = 'ghost'; bad.steps[2].do = 'fly'; delete bad.steps[0].checkpoint;
  assert.equal(complaints(story, bad).length, 4);
});
