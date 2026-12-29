# Volta

**Volta turns Barcelona’s public data into an open-world game.** Ride a red Bicing bike down La Rambla, catch the metro on its real timetable, or press `Tab` and fly home as a pigeon.

**[Play in your browser](https://tourbarcelona.live/)** · [How it works](#how-it-works) · [Run locally](#run-locally)

<p>
  <a href="https://tourbarcelona.live/">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/landmarks-still.webp">
      <img src="docs/readme/landmarks.webp" alt="Play Volta: fly past the Sagrada Família, see Casa Batlló and Torre Glòries, then jump a bike in front of the Arc de Triomf." width="100%">
    </picture>
  </a>
</p>

Explore the models: [Sagrada Família](src/models/sagrada_familia.js) · [Casa Batlló](src/models/casa_batllo.js) · [Torre Glòries](src/models/torre_glories.js) · [Arc de Triomf](src/models/arc_de_triomf.js)

## La Rambla to the Sagrada Família

![The view over the handlebars on La Rambla, an L4 train at Urquinaona and the sunlit ceiling inside the Sagrada Família.](docs/readme/ride.webp)

On your first ride, press `Esc` and choose **Ride → Start somewhere else → La Rambla**.

1. **Ride to Urquinaona.** Press `M` to find the station. Pedal with `W`, steer with `A` and `D`, and ring the bell with `B`.
2. **Go underground.** Press `Z` to walk. Take the L4 towards Trinitat Nova for one stop. At Passeig de Gràcia, change to the L2 towards Badalona Pompeu Fabra. Get off at Sagrada Família. On a platform, `T` brings the next train sooner.
3. **See both sides of the stained glass.** Walk up to the Nativity façade and press `E` to [go inside](docs/INSIDE.md). Back outside, press `Tab` and hold `W` to climb past the spires. `Shift` folds your wings for the dive.

Prefer a detour? Ride along [Port Vell](docs/PORT.md), walk the [nine sandy beaches](docs/BEACHES.md), deliver a [violin to the Liceu](src/jobs.js), accept a race at a red light, or ring a company’s doorbell for a [fictional job interview](docs/INTERVIEW.md) based on a real job ad.

<details>
<summary><strong>Controls and more ways to play</strong></summary>

| Action | Keys |
|---|---|
| Move, steer, brake | `W` `A` `S` `D` or arrow keys |
| Hop, wheelie, grind, bar spin | `Space` `K` `L` `J` |
| Switch between bike and walking, fly as a pigeon, call the car | `Z` `Tab` `N` |
| Use a door, dock a bike, hail a bus, sit down | `E` |
| Open the map, then search | `M` then `/` |
| Change view, change time of day, take a photo | `V` `T` `P` |
| On foot, steal a car; in it, boost and slow motion | `E` `Shift` `C` |

A gamepad works too. Click anywhere on the city map to set a goal: the small map then shows the next turn and the time left. See **Esc → Controls** or the [full key guide](docs/KEYS.md). Try [four bike hire schemes](docs/HIRE.md), [tricks and errands](docs/PLAY.md), [six street races](docs/RACES.md) or [a ride with other players](docs/TOGETHER.md).

</details>

**Phones and tablets** get a page that says Volta is only available on desktop, with the link to copy: a phone runs out of memory before the city is built ([why](docs/MEMORY.md#phones)).

## How it works

Python and JavaScript turn public records into city blocks. [Three.js](https://threejs.org/) draws them as you move. Here’s the block around the Sagrada Família, from the street map to the pigeon’s view:

![The 5 × 5 grid around the player on Barcelona’s street map. The centre cell shows building footprints, trees and the basilica in red. The game renders the same block in 3D.](docs/readme/sagrada.webp)

1. **Start with a street map.** The [map tools](docs/MAP.md) combine OpenStreetMap roads, Spanish Cadastre building footprints and city records for trees, shops and bike docks. They measure everything in metres from [Plaça de Catalunya](src/city.js).
2. **Build only what’s nearby.** A [build script](tools/cells.mjs) cuts Barcelona into **593 cells**, each 512 metres across. The browser builds a [moving window](docs/WINDOW.md) of 5 × 5 cells around you, shown in gold. Beyond it, [simpler shapes](docs/HORIZON.md) keep the skyline visible. The [renderer](src/cells.js) swaps in detailed buildings as each cell becomes ready.
3. **Give each street a face.** [Façade rules](docs/FACADES.md) use a building’s age, shape and neighbourhood to place balconies, shutters and shopfronts. Where records are missing, Volta estimates the style. **127 landmarks** have their own models. The [Sagrada Família](src/models/sagrada_familia.js), shown in red, loads its finest details in eleven pieces as you approach.

### Three tricks you can see in the game

- **The simulation is flat.** Traffic and collisions work on level streets. When Three.js draws the scene, [shaders add the hills](docs/LAND.md) from an elevation grid. Try [Barcelona with the hills switched off](https://tourbarcelona.live/?flat).
- **The sun and the metro share a clock.** Golden hour starts 40 minutes before that day’s sunset in Barcelona. Change the time and [the same clock](src/transit/clock.js) moves trains and buses to their scheduled positions. The [network](docs/TRANSIT.md) has **216 stations**. It uses published timetables, not live vehicle locations.
- **A rider fits in 18 bytes.** Each browser simulates its own traffic and weather. In multiplayer, [a movement update](src/together/wire.js) packs position, speed, steering and even the angle of the pedals into 18 bytes. Nearby players receive up to ten updates per second.

## Run locally

Use **Node.js 22.12 or newer**. The [city data](public/data/) is in the repo. No map downloads or API keys are needed to get started.

```bash
git clone https://github.com/jcllobet/volta.git
cd volta
npm ci
npm run dev
```

Open [localhost:5199](http://localhost:5199/). The local game runs solo by default. [Multiplayer setup](docs/TOGETHER.md) is optional.

### Vilafranca del Penedès

This fork has a second city: the whole of [Vilafranca del Penedès](docs/CITIES.md), its basilica, a human tower on Plaça de la Vila, and vineyards row by row up to the hills.

```sh
npm run dev:vilafranca
```

[How it was made, and what in it is measured, estimated or invented](docs/CITIES.md).

## Contribute

**Know a street we got wrong?** [Open an issue](https://github.com/jcllobet/volta/issues/new) with the nearest intersection, what you expected and a screenshot. Press `P` for the in-game camera.

- **Change one building.** Start with a [façade style](docs/FACADES.md) or see how the [Arc de Triomf](src/models/arc_de_triomf.js) is built in code.
- **Change how it feels to ride.** The [trick system](src/play/tricks.js) handles everything from a wheelie to a grind along a kerb.
- **Extend Barcelona.** Cross the edge of the playable city. Volta gives you instructions for that exact square. [Build the next 1,024 × 1,024 metres](docs/EXPAND.md) in one pull request.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Run `npm test` for a quick check or choose the [checks for your change](CONTRIBUTING.md#checks).

<details>
<summary><strong>Build and publish a public copy</strong></summary>

**Never publish the default build.** Set `PUBLIC=1` to keep the named portraits for Remotely, Melso and Didit listed in `tools/open.mjs` and replace all other real interviewers with fictional characters. Set `SITE_URL` to your public URL so link previews point to the right image.

```bash
SITE_URL=https://example.com PUBLIC=1 npm run build
node tools/open-check.mjs dist
```

Publish `dist/` as a static site only after the check passes. The check covers the built site, not the repository or its history.

After a merge to `main`, upstream maintainers [deploy the site and the `volta` Worker](AGENTS.md#deploy-after-merging) to https://tourbarcelona.live. The domain's routes to the Worker are set in Cloudflare, not in `deploy/wrangler.json`. The Worker serves new files from Workers Static Assets and older files from the `barcelona-by-bike` R2 bucket. The Worker also runs the [visitor counter](docs/COUNTER.md).

</details>

<details>
<summary><strong>Data limits and updates</strong></summary>

Many station depths are estimates. The bundled service calendars end on 17 January 2027 for AMB, 20 July 2027 for TMB and 31 December 2027 for FGC. See [how to refresh the timetables](docs/TIMETABLE.md).

The [hire model](docs/HIRE.md) uses the Cooltra, Lime and Bolt licences through 31 December 2026. If Cooltra’s live feed is unavailable, Volta places its bikes by the same rules as the other shared bikes.

Volta is independent of Bicing, its operator, TMB, FGC, AMB, the Ajuntament de Barcelona and the companies shown in the game. Names and logos belong to their owners. No real fares or charges apply.

</details>

## Credits and licences

Volta started as a a fork of Altan Tutar’s [Boris Bikes: a ride through London](https://github.com/terminum-labs/boris-bikes), inspired by Anmol Tukrel’s *Bike Around NYC*.

The game’s own code is [MIT](LICENSE). Data and third-party assets have separate terms. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See **Credits** in the game, [public/licences.txt](public/licences.txt) and [docs/licences](docs/licences/).

<details>
<summary><strong>Data, models, motion, sound and type</strong></summary>

| What | Source and licence |
|---|---|
| Buildings | Dirección General del Catastro |
| Terrain, woods and landmark measurements | [ICGC](https://www.icgc.cat), CC BY 4.0 |
| Shops, trees, house numbers, signs, Bicing stations, terraces, bicycle racks and protected buildings | Ajuntament de Barcelona, [Open Data BCN](https://opendata-ajuntament.barcelona.cat/), CC BY 4.0 |
| Metro and buses | Font: TMB, dades actualitzades el 23/11/2026; AMB; FGC, CC BY 4.0 |
| Third-party 3D models in `public/data/m/` | CC BY 4.0 or CC0. See [src/credits/](src/credits/) |
| People | Rosie and the street and beach crowds: [Google GNM Body 4.0](https://google.github.io/GNM/), [Apache 2.0](public/gnm-licence.txt). Street and beach meshes: MakeHuman, CC0. Rosie, interviews and Santa’s face: [Microsoft Rocketbox avatar library](https://github.com/microsoft/Microsoft-Rocketbox), MIT |
| Motion | [ACCAD Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), The Ohio State University, CC BY 3.0; [100STYLE](https://www.ianxmason.com/100style/) by Ian Mason, Sebastian Starke and Taku Komura, CC BY 4.0; [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu), made with funding from NSF EIA-0196217, free to use. See [motion credits](docs/MOTION.md) |
| Skies and surfaces | Poly Haven and ambientCG, CC0 |
| Fonts | Local Helvetica Neue, Helvetica or Arial. Cabin, Archivo Narrow and Great Vibes: SIL OFL 1.1 |
| Moon | NASA, public domain |
| Voices | ElevenLabs |

</details>
