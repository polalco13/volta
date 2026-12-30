# The penthouse

A flat of two floors with a terrace and a pool on top of the tower at Passeig de Gràcia 111. Find **Penthouse with a pool** on the map, walk up to the bronze door that looks at the Jardinets de Gràcia and press **E**. The lift takes you up; the same key takes you down again.

![The terrace with the pool, the living room, the tower from the air and the flat at night](penthouse-look.webp)

- **Below**: living room under a ceiling of 6.9 m, dining table for eight, kitchen, fire, and the way out to the terrace beside the dining table. **Above**, by the floating stairs: bedroom and bathroom. **Outside**: sofa under the pergola, table for six, two chairs that look at the sea, sunbeds behind the pool.
- Press **E** beside a sofa, chair or sunbed to sit, and again to stand up.
- The city behind the glass and over the rail is the living one: change the hour or the rain and look again.

## How it works

She does not leave the city. The flat is a second scene (`Stage`, `src/inside/stage.js`) that stands in the same metres, 60.7 m above the ground of the tower. `render()` in `src/penthouse/index.js` draws the street with the same camera first and the flat over it with the same depth, as Norrsken House does from its first floor up. Sun, sky and rain are those of the street. `below.overlook` tells `src/main.js` to keep traffic and people going.

| File | What |
| --- | --- |
| `place.js` | Where it stands: frame, sizes, street door. Everything else is in metres of the flat. |
| `roof.js` | How the city sees it. Comes and goes with the cell of the tower. This, `place.js` and `index.js` are all that is loaded before you are near. |
| `shell.js` | Slabs, glass fronts, terrace, pool and street door, for both views. |
| `rooms.js`, `garden.js`, `plants.js` | What stands inside and outside, with the seats. |
| `floors.js` | What she walks on and into. Change it together with the three above. |
| `finishes.js`, `paint.js` | All materials, painted on canvases. `ROOM` gives each spot inside its share of the sky through the three glass fronts, and lamp light at dusk. |
| `build.js` | Gathers the small shapes into one mesh for each material. |
| `index.js`, `leaves.js`, `map.js` | The visit: lift, seats, light, picture; the lift doors; the plan on the small map. |

The rooms are built when you come within 45 m of the door and thrown away 260 m from it. There are no files to download but the code.

## What is true and what is not

The outline of the tower and its height of 58.7 m are those of the city’s map. The flat is invented. It covers the machine room that stuck out of the old roof (building 121187, hidden in `roof.js`; its walls in the street stay solid) and stands on a plinth of 2 m, so that the pool clears the walls on that roof. Nobody can swim in the pool.
