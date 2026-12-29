# Several people in one Barcelona

Each browser draws its own city, traffic, pedestrians, light and weather. Players share their names, outfits, movements and gestures. The game draws other riders in the street and on both maps.

| file | what |
|---|---|
| `src/together/people.js` | the twelve people, tops, bottoms, shoes and helmets shared by the page, game and room server. All bikes stay Bicing red. |
| `src/together/names.js` | what a name may be: 16 letters, no insults, however they are dressed up; made-up ones |
| `src/together/me.js` | who sits here, kept in the browser as `volta-me`; `me` on the window tells of a change; `?as=m12` plays as somebody |
| `src/together/wardrobe.js` | puts the choice on the rider |
| `src/together/wire.js` | a rider in 18 bytes |
| `src/together/rooms.js` | the lines to the rooms, which patches to be in, trying again |
| `src/together/track.js` | the way of one other rider, smooth again |
| `src/together/index.js` | tells ten times a second where one is; `LDN.together.see()` gives everybody else |
| `src/together/riders.js`, `distant.js`, `motion.js`, `names3d.js` | detailed and distant riders, poses and names |
| `src/together/give-way.js` | how local cars and pedestrians react to other riders |
| `src/cover/chooser.js`, `person.js`, `who.js` | choosing on the cover and in the menu; the person in the picture |
| `deploy/room.js`, `worker.js`, `stamp.mjs` | the server: a Durable Object for each room |

## The net

- **Patches.** The city is cut into squares of 768 m, each with a room of at most 30. A full room opens a second one, up to twelve. Riders join the next patch within 150 m of an edge and leave it at 200 m. This keeps nearby riders in view across an edge, but riders in separate rooms of the same patch may not see each other.
- The version 2 greeting sends the face, helmet and three style and colour pairs in 23 bits, encoded as four Base64 characters. The room validates the code and only resends it when a rider joins or changes their look or name.
- **Packets.** One rider is 18 bytes, ten times a second while something changes, every two seconds while all stands still. The room gathers and sends one packet to all, ten times a second and only if there is news. Thirty riders are 5.6 KB a second for each.
- **Empty rooms.** A player keeps the connection open but sends no position or police updates to a room with no other players. Each room is independent, even at a patch boundary. A new arrival triggers a fresh position on the next update, even from a stationary player. The server also drops movement batches with no other recipient.
- **Behind.** Others are shown about .15 s behind the news, up to .7 s on a bad net. Without news they ride on in the direction they had for 1.6 s, then fade; who stands still fades after 7 s.
- **Heights** are those of the flat town, as everywhere in the game: the receiver's own ground lifts them.
- **Alone.** The game asks for a room only if the page says there are some (`<meta name="rooms">`, put in by `deploy/stamp.mjs`). If nobody answers it asks again ever more seldom, 11 times in ten minutes. Nothing is ever shown about it.

## Car reservation

Protocol v2 keeps the 18-byte packet. Byte 15 uses way 5 for `car`. Only cars encode byte 10 in signed half metres per second. The other ways still use quarter metres per second. Cars send zero for crank. In byte 16, `CAR_FLAGS.brake` (1) means brake lamps, `flash` (2) means a headlamp flash and `slide` (4) means a handbrake slide. Bits 8, 16 and 32 are free. The first `you` greeting includes `now`, the server time in milliseconds since the Unix epoch.

**Rolling updates.** The page asks for `cars: true` in its v2 greeting. The room confirms it in `you` and keeps the choice on the socket, including across sleep. If a page did not ask, the room sends that page drivers as `inside` (way 4), which the old street and maps already hide. If a room did not confirm, the new page sends its own driver as `inside` on that connection only. The slot, time, position and gesture count stay intact. The driver reappears when they switch to a known way. Packets for ways 0–4 are unchanged. Neither the clock nor the new field is required to join.

A car joins the next room within 220 m and leaves it beyond 255 m. Track limits are per way. The car profile allows the full encoded speed. It still shares the bicycle coasting and correction settings until there is driving data to tune them.

The game ignores ways without a renderer; `src/drive/others.js` draws the cars. `together.register('car', draw)` returns a function that unregisters it. Each frame, `draw(cars, dt, street)` receives smoothed samples, elapsed seconds and the traffic list. Both lists are reused. Clear any remaining models when the group becomes empty. Append one traffic outline to `street` for each car on the ground.

An outline has `{ x, z, fx, fz, hl, hw, v }` for centre in metres, unit forward vector, half length and half width in metres and speed in m/s. Even offline, `traffic.riders[0]` is the local player. Assign the local car outline there while driving, keep it current and restore `traffic.riders[0] = traffic.bike` on exit. The local client does not yet send or draw cars.

## Arriving together

The first player keeps the ordinary start. At the opening and on a map landing, `src/together/starts.js` checks the current room before announcing the new position. A new arrival prompts stationary players to send their positions again. The flight and the controls keep running. Moving cancels the search. If earlier arrivals have yet to send after 1.6 seconds, each gets a place in the search order.

Bikes look for a gap within 60 m on the nearest street and up to two neighbouring streets. They face the direction of traffic and keep right. The search checks both wheels against parked cars, walls, posts and moving vehicles and leaves at least 3.15 m to other riders. On foot, a crowded map destination or interview exit uses nearby pavement with a clear path back. If no suitable spot exists, the normal destination stays in place. The camera eases into a changed destination during descent.

## The other riders

A host without rooms makes no new asset requests. On a host with rooms the first other rider triggers the renderer import and the shared low-detail meshes and colour sheet. On Low graphics, only the nearest person within 16 m gets a detailed face, outfit and moving bike. Other graphics levels allow the four nearest people. Auto uses the current graphics level. A rider keeps that place until 19 m unless somebody gets at least 75 cm closer. A quarter-second dissolve covers the change while the poses match. Each rider has independent colour, helmet and wind uniforms.

The closest 30 people within 160 m share a skinned mesh in `src/together/distant.js`. Its joint matrices also move the wheels, handlebars and pedals. The main view draws just the low-detail riders and those changing detail. The moving shadow pass draws the whole group with this one mesh. Nothing in the group is marked fixed. Shared pedal cycles cover straight riding. Other poses use the same solvers and recorded gait as the player. The existing packet gives a jump flag and stride phase, so the receiver estimates the time in the air. A trick signal has no subtype and shows a raised hand.

The pause menu drops to about four frames a second once the scene and controls settle, even with other players in view. The room connections stay open.

Names face the camera up to 40 m, fade at the edge and yield to nearer names where they overlap. Teal dots on both maps show the other people in the street and in flight. Going indoors or below ground takes a rider out of view. Cars predict crossings and leave a gap. Walkers step aside. When another browser has a clear lane where this one has a stopped car, only the local picture bends around it. Traffic is still local and riders never push one another.

Rebuild `public/data/companions.json` and `public/data/companions.webp` with `node tools/together/distant.mjs` after changing the public head list or the distant clothing meshes. The baker uses the existing public heads and wear files.

## The server trusts nobody

Pages of other hosts are refused. A line may send 15 messages a second, 30 at once; more is left out, much more ends it. Bytes that `put()` could not have written end it too. At most 16 lines from one address in a room, 150 new ones a minute. Names go through the same filter again. Others learn a number made from the page's secret key, never the key. Nothing is written down or logged; what a sleeping room must remember hangs on the lines and goes with them.

## Names

`rude()` looks at what was typed, before signs are taken away. A word on the lists also counts with figures or signs for letters, starred or missing vowels, repeated letters, letters of other alphabets that look alike, or spelled out in pieces. The lists are written 13 letters on. A new word belongs into `WHOLE` if it may stand inside harmless ones (then it counts only by itself), else into `WITHIN`; a real name it catches goes into `SPARED`. After a change try it on all names of Spain, [marcboquet/spanish-names](https://github.com/marcboquet/spanish-names): of 99,162 it catches 17, each of which is the word itself.

## Checks

```
node --test tools/together/*.test.mjs                          # names, smoothing, the room server, the game's side against it
node tools/together/street.mjs dist-public                     # one browser and 29 simulated riders, pictures and frame costs
node tools/together/robots.mjs 300 --patches 10                # riders without a page; --host for a server that runs already
node tools/together/local.mjs dist-public 8787 [address]       # a built copy with rooms, on this computer
```
These checks run the room server locally with `npx wrangler dev --local`. The street check stamps the supplied build for rooms, writes two pictures to `work/together/street/` and checks that leaving the room removes all riders. It measures the same scene without, with, with and without the other riders for 24 frames each. Each sample includes calls, triangles, CPU submission time and elapsed time through the GPU readback. The pose update is timed separately. Use an otherwise idle GPU for timing comparisons.

### Local multiplayer load, 2026-12-28

At `c4c84b9d`, the local Worker and simulated riders ran on the same Apple M5 Pro with Node 26.14.0. Each rider used one connection, stayed in one patch and sent movement ten times a second. To repeat a row, run `node tools/together/robots.mjs RIDERS --patches PATCHES --secs SECONDS` without `--host`.

| Riders | Patches | Seconds | Connected at end | Packets/s | KB/s | Update age in ms (median / p95 / p99.9) | Worker CPU |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 300 | 10 | 15 | 300 | 9.6 | 5.44 | 55 / 81 / 121 | 49% |
| 600 | 20 | 15 | 600 | 8.9 | 5.03 | 88 / 162 / 240 | 88% |
| 1,000 | 40 | 15 | 1,000 | 6.8 | 2.74 | 168 / 243 / 310 | 114% |
| 361 | 1 | 10 | 360 | 9.6 | 5.47 | 44 / 97 / 135 | 54% |

Rates are averages per attempted rider. Update age measures the time from sending a position to another rider receiving it. CPU is the sum for local `workerd` processes, with 100% equal to one core.

All riders in the multi-patch runs stayed connected, but updates arrived less often as load rose. In the single patch, 12 rooms of 30 filled up. The 361st rider could not join. The room tests also confirmed that rider 31 starts a separate room and that one IP address can occupy at most 16 places per room.

These short runs measure local message delivery, not capacity on Cloudflare or frame rates on players’ devices. A player near a patch boundary can use more than one connection.

## The people

Choose a face, helmet, top, bottoms and shoes on the cover or under You. Each garment has eight colours. Random keeps a typed name. Old saves keep the jacket colour and drop any bike colour. The film keeps Rosie in her original clothes.

Add people to the end of `PEOPLE` in `src/together/people.js`. Choose a public head without a likeness, check both sides, and set its default clothes. The indices are part of the room protocol.

Run these from the worktree root to regenerate the pictures.

```sh
node tools/hero-bake.mjs
node tools/hero/arm-bake.mjs
node tools/together/faces.mjs
node tools/together/cover.mjs draw bike,walk
node tools/together/cover.mjs pack
```

The first command bakes meshes for both cuts at play and distance detail. Film detail for the cover goes in `work/hero/data/wear` except for Rosie's original outfit, which also ships with the film. The first-person arm only loads with a T-shirt.

The cover draws the background, heads, helmets and garments separately in the two film poses. On the bike picture they are drawn without the bike, of which only the shadow stays; the bike of each hire scheme is one more layer. Each cached layer in `work/together/layers` has a JSON receipt. Remove the corresponding receipt before redrawing a changed piece. Packing writes `public/cover/who/` and `src/cover/who.js`; `pack bike` leaves the walking picture as it is. The two halves of each WebP hold the image and the dye mask. Mask alpha holds depth and one bit for exposed skin. The browser only requests the chosen layers and compares depths at each pixel. Shoes are outside the walking picture. The default Rosie on a Bicing uses the original cover directly.
