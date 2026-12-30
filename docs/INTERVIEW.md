# Interviews

A job interview is played as a small film: a script of nodes, people at a table, choices, tasks, three meters, hired or not.

| File | What it does |
|---|---|
| `src/play/interview/scripts/<company>.js` | One interview: people, lines, choices |
| `src/play/interview/rules.js` | The rules: meters, memory, tasks, verdict; the checker; runs without a picture |
| `src/play/interview/engine.js` | `play(companyId)`: the whole film from the door to the big words |
| `room.js`, `sets.js` | The five rooms; street door, reception, bar, terrace |
| `stairs.js` | The way up: a staircase for each kind of house, the lift, the hallway of the ground floor, the company's door with its plate |
| `office.js`, `things.js` | Rooms, receptions and first desks that look like the real office, made from `look`; the things that stand in them |
| `view.js`, `public/data/skyline.json` | The city outside the window: 9,000 real houses as seen from the 22@ (made by `tools/skyline.mjs`) |
| `actors.js`, `acting.js`, `casting.js` | How people stand, sit and walk; what face, eyes and hands do; who plays whom |
| `camera.js`, `ui.js`, `score.js` | Shots and lens, words and choices, sound |
| `after.js`, `progress.js` | Afterwards: greetings in the street, the bag on the handlebars; what is remembered in the browser |
| `src/play/interview/people.js` | `REAL`: the one switch between real and made-up names |
| `tools/interview.mjs`, `tools/interview.html` | Checks, reads, photographs and plays a script |
| `tools/interview-play.mjs` | Plays a script in the browser with keys alone or `--pad`; frames a second, memory after leaving |
| `tools/interview-looks.mjs` | Photographs offices made from looks and puts them on one sheet, `work/interview/looks.jpg` |
| `tools/interview-test.mjs` | Tests of the rules, the checker, the switch and all scripts; no browser |

## Try a script

    node tools/interview.mjs <script>                 mistakes, dead ends, nodes nobody reaches, share of blind players hired (aim: 25 to 45 %)
    node tools/interview.mjs <script> --read --seed 3 one way through as text; --tone honest,bold prefers those answers
    node tools/interview.mjs <script> --serve         prints an address where you can play it (&from=node begins there)
    node tools/interview.mjs <script> --shots a,b     photographs nodes into work/interview/<script>/ (--shots all; also title door reception bar mate contract passed failed desk and the way up, see below; with --dream also roof city)

`<script>` is a name in `src/play/interview/scripts/` or a path. Code 1 means something is wrong.

## The script

```js
export default {
  company: 'example', name: 'Barana', color: '#c8102e',            // id in companies.json; name as shown; colour of its screens and posters
  role: { title, team, url, seen: '2026-12-25' },
  people: { ana: { name, title, voice: { gender: 'f', age, accent, mood }, invented: true } },   // 1 to 3; invented: true keeps the name when REAL is false
  room: 'loft' | 'glass' | 'garden' | 'lab' | 'factory',
  posters: ['Three short', 'sentences for', 'the walls'], boardTitle: 'Who pays when?',
  receptionist: { gender, name },                                   // optional
  goals: [{ text: 'Do not say synergy', flag: '!synergy' }],        // shown at the start, ticked at the end; '!' = must not have happened
  hints: [{ id: 'knows_lift', where: 'poster' | 'demo' | 'desk' | 'bar', text }],   // what somebody prepared finds out before; each opens options with secret: 'knows_lift'
  start: 'hello',                                                   // or a list: another beginning at each try
  pass: { total: 60, floor: 35 },
  nodes: { ... }, ends: { ... }, dream: { ... },
}
```

### A node

| Field | Meaning |
|---|---|
| `who` | a key of `people`, `'you'`, or `'both'` |
| `say` | the words. Up to 320 letters; under 220 is better |
| `says: [{ needs, say }]` | other words for those who said something earlier; the first that fits is used, else `say`. This is how they remember |
| `do` | one or two of `sit stand lean point laugh frown write coffee shake phone nod talk think` |
| `shot` | `wide them you two board close over screen`; without it the camera chooses |
| `then` | next node, or `'end'` |
| `routes: [{ needs, then }]` | sends the talk elsewhere before anything is said |
| `add`, `sets` | meters and flags when this node is heard |
| `options` | 2 to 6 of `{ text, tone, add: { craft, fit, nerve }, sets: 'flag', needs, secret, say, then }`. `text` up to 130 letters. `say`: the full words you speak, if longer than the choice |
| `seconds`, `late`, `lateAdd` | a clock on the choice; where silence leads (default: like the last option, nerve -8; the flag `silent` is set) |
| `task` | instead of options, see below |
| `end: 'hired'` or `'failed'`, `why` | ends the interview there and then, whatever the meters say |

The engine sets flags too: `lift` or `stairs` (how the player came up; neither on the ground floor), `again` (not the first try), `silent` (let a clock run out).

`needs`: `'flag'`, `'!flag'`, `{ craft: 55 }` (at least), `{ nerve: -40 }` (at most), or a list of these (all). Meters begin at 50 and stay between 0 and 100; steps of 3 to 9 are usual. Hired: the average is `pass.total` or more and no meter is under `pass.floor`.

### Tasks

`task: { kind, ask, seconds?, good, ok, bad }`; each of the three may have `{ add, sets, then }`. Good from 85 % right, ok from 45 %. Indices count from 0.

| `kind` | Fields |
|---|---|
| `order` | `items`, `right: [1, 2, 3, 0]` (first thing first), done at the whiteboard |
| `spot` | `lines` (code or a contract), `right: 8`, `near: [2]` |
| `pick` | `items`, `right: [0, 3]`, `count: 2` (what to cut from the release) |
| `match` | `left`, `right`, `pairs: [2, 0, 1]` (for each left its right). With three answers for three, one right counts as ok |
| `slider` | `min max step start unit`, `best: [50, 62]`, `fair: [42, 70]`, `faces: [{ to: 38, do: 'frown', say: 'Pol looks worried.' }]` while you move it |

### Endings

`ends: { hired: [{ needs, then }], failed: [{ low: 'craft', then: 'kindno', why: 'They liked you, but ...' }] }`: the first that fits. `low` is the lowest meter. Follow with as many nodes as you like; the last one has no `then`. Without `ends`, nodes called `hired` and `failed` are used.

### The dream startup

`dream: { start, nodes, people?, room?, goals?, ends?, pass? }` lies over the script when it is played as the last challenge: its nodes replace or join the others. Harder by itself: total 66, floor 40.

### Voices

`src/play/interview/voices.js` names a line by who says it (`a`, `b`, `desk`, `bar`, `you-f`, `you-m`) and its words; `public/data/voices/int/<company>.json` tells which file that is. The files lie in `data-voices/` beside the game, not in the repository: in the R2 bucket for the public site, in the folder of a private build. A line without a file is a timed subtitle, and the lips follow the letters. Change a word, and the line falls silent until it is made again.

`node tools/interview-voices.mjs <company>` counts, `--make` has the missing lines spoken (ELEVENLABS_API_KEY) into `OUT`. Who speaks: `tools/interview-cast.json`. Library voices only, never a copy of a real person's voice. Stage directions stay unspoken.

`norrsken` instead of a company has the coworkers in Norrsken House speak (`src/norrsken/people-lines.js`). A line that several people may say is made once in the voice of each. The names of these lines are in `public/data/voices/int/norrsken.json`: 92 files, 8,600 letters.

`all --tries 8` takes in the interviews put together from adverts: the first try of every job first, then what only comes up when somebody rings again. `LEAVE` is the number of credits it stops at; run it again and it makes only what is missing. `eleven_v4` speaks the plays (.44 credits a letter), `eleven_v4_turbo` all others (.22).

Voice coverage varies by company and attempt. The Melso and Didit interviews use subtitles for new dialogue and reuse recorded lines where available. Open applications have no recorded dialogue.

Melso’s [tax adviser listing](https://es.linkedin.com/jobs/view/asesor-fiscal-at-melso-yc-w27-4505984457) gives Barcelona but no street. Its game door near Plaça de Catalunya is approximate. Didit’s [Barcelona site](https://didit.me/docs/ISO27001-Didit.pdf) is on the first floor at Nàpols 227. Its [Product Engineer](https://didit.jobs.personio.com/job/2923935) and [Growth Lead](https://didit.jobs.personio.com/job/2923941) roles both offer Barcelona. The cases, dialogue and decisions are fictional.

Prosper’s office is on the fourth floor of [Cloudworks Sagrada Família](https://wearecloudworks.com/en/coworking/private-offices-sagrada-familia/), Carrer de Sardenya 229. Its [AI Engineer](https://jobs.ashbyhq.com/prosper-ai/29fbeb7b-5673-498f-8333-02a7e0ce61d1) and [AI Product Manager](https://jobs.ashbyhq.com/prosper-ai/d1f79995-3883-4e3f-8a85-fde5db2dc09e) roles are both in Barcelona. The interviewers, clinics, patients and cases are fictional. This is not Prosper’s real interview. New dialogue is subtitled; existing recordings are reused where available.

The public build has other words where a founder is spoken of, so the tool voices both texts. Only files the public build may ask for go into the public bucket.

## An office that looks like the real one

`buildRoom(kind, o)` and `buildSet('reception' | 'desk', o)` take `o.look`. With anything in it besides `base` (and `note`) they build the office from it; without, the five rooms stay as they are. Every field may be missing: the rest comes from `BASE` in `office.js`, unknown words are ignored.

| Field | Words |
|---|---|
| `base` | `loft glass garden lab factory`: the nearest of the five rooms |
| `wall: { kind, color }`, `accent` | `white brick whitebrick concrete wood stone colour`; `accent`: the colour of one painted wall |
| `floor: { kind, color }` | `parquet darkwood hydraulic concrete carpet tiles terrazzo` |
| `ceiling`, `window`, `view` | `white beams vaults pipes panels`; `small tall arched gallery skylight none`; `street courtyard city sea` |
| `table: { top, legs, shape }`, `chairs: { kind, color }` | `rect round trestle`; `office shell wood stool armchair` |
| `lamps`, `lamp_color`, `plants` | `globe bell tube ring spots linear`; 0 to 3 |
| `sign` | up to 24 letters; neon, cut or painted, whatever suits the wall |
| `props` | up to 5 keys of `PROP` in `things.js`, or `rug curtain mezzanine` |

Beside it `o.logo` (address of a picture: a square one stands next to the name, a wide one alone) and `o.level` (how far below the street lies).

A new thing is one entry of `PROP`: `w` along the wall, `d` away from it, `h`, `at` (slots it may stand in, best first) and `f(F, L, o)`, which builds it facing +z with its back at z = 0. `arrange()` gives each a slot; what finds no place is left out.

    node tools/interview-looks.mjs flat,tower --shots wide,two    eight looks to try with; --file x.json for your own; prints building time and triangles

## The way up

After the bell the film cuts into the house: `up()` in `engine.js` plays `P.film` of `stairs.js`, shot by shot; Space goes to the next one. The script may say `level` (0 = ground floor; else 4), `floor` (what the plate says, "3r 2a", "Àtic 1a"), `house` (`eixample`, `modern`, `factory`, `tower`) and `logo` (address of a picture).

| Level | What is shown | Shots |
|---|---|---|
| 0 | hallway, letter boxes, glass door | `hall boxes door light` |
| 1 to 5 | the stair of the house | `below`, `turn` (level 1) or `landing` (`landing2` from level 4), `above door light` |
| 6 and more, and every `tower` | lift with a mirror and a display that counts | `mirror count out door light` |

    node tools/interview.mjs example --house factory --level 3 --floor "3r 2a" --logo amenitiz.webp --shots up-below,up-landing-1.5 --to work/interview/stairs

`up-<shot>-<seconds>` is that shot after so many seconds. A shot is `{ F, from, pace, secs, light, shot, look, start }`: `F` are steps for `Actor.climb()`, one foot on each. A foot that is down does not move; `interview-test.mjs` checks that and that no toe goes through a step. The lamps are always the same ones, moved to where the shot is (`P.lit`).

## In the game

`LDN.A.interview(companyId, { dream })` (in `src/main.js`) puts the city to sleep, uses its renderer and resolves to `{ hired, craft, fit, nerve, total, points, why }`, or `{ hired: false, left: true }` when the player walked out (Esc, B, or "Leave" on a phone). Elsewhere: `setStage({ renderer, host, pause, resume, volume, you, face })`, then `play(companyId)`.

- Events on `src/play/bus.js`: `interview { company, on }`, `hired { company, role, dream, points, people, gift }`, `rejected { company, why }`. Walking out sends neither of the last two and does not count as a try.
- `dreamOpen()` in `progress.js` is true after three interviews passed; `chooseDream([{ id, name }])` in `engine.js` lets the player pick the company.
- `face` is `face()` of `src/people/face.js`. Who plays whom is found by `casting.js`: a person of `src/people/head/looks.js` of the right sex, about the right age and in the clothes of the trade, always the same one for the same company and never two alike in one room. `person: 'nuria'` in a script fixes it; `stand: 'marc'` names who stands in for a founder where names are made up. On leaving the stage calls `face.forget(id)` if there is one: without it every person stays in memory.
- The notice about founders is shown before the first interview (`NOTICE` in `people.js`; the credits should say it too).

## Good to know

- One place is shown at a time, all with the same number of lights: another number would make every shader compile again at a cut.
- Bodies need an attribute called `normal`, or three.js shades every triangle flat.
- `explore()` follows all ways at once. When there are too many it draws a fair sample; dropping the rarest instead overstated the hired by 4 to 6 points.
