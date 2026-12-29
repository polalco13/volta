# Damage, theft and the police

How cars break, how one gets hold of somebody else's, and what the Guàrdia Urbana does about it. Driving itself is in [DRIVE](DRIVE.md), races are in [RACES](RACES.md).

![A police car alongside at heat 3, a roadblock with a strip of spikes, a race at 176 km/h, a crashed car, two police cars under the sign of a bakery, and an escape](chase-look.webp)

## Damage

Every body that can be hit has a `damage` (`src/drive/damage.js`): eight **dents**, one for each place round the car, and one number for its **wear**, 0 to 1. `Obstacles.settle` hurts both sides of every blow.

A fresh car driven by the player takes three hard hits without losing performance. Light scrapes do not count. Contacts within the same crash count once, at the strongest impact. Dents affect the bodywork, not the wheels.

| Wear | What happens |
|---|---|
| Above 0 | Acceleration, top speed and grip fall. Uneven damage can pull the steering to one side |
| .45 | Steam and smoke from under the bonnet |
| .8 | Black smoke and sparks |
| 1 | The car catches fire, stops and forces the driver out. Nobody can drive the wreck |

After a wreck, take another car with `E` or use **Tesla Summon** (`N` or the car button). A different Tesla approaches in a clear lane from about 25 metres away. Walk up and press `E` to get in.

`frail` says how much of a blow goes to the motor: 1 in the street, .7 in a chase, .15 in a race. A police car has two: .22 for its own accidents and `tender` for when the player strikes it.

**How it looks** (`dents.js`). The shader pushes the bodywork in, folds it, scrapes the paint off and crazes the glass. All of it follows from the eight dents, so a car looks the same near by, far off and on the screens of others. The player's own car takes them as uniforms, copies take them as attributes of each instance. `Battered` draws the dented vehicles of the traffic; undented ones stay in their ordinary fleet.

**Parked cars** each have a box of their own (`Parking.stood`). One that is hit at more than .9 m/s becomes a vehicle without a driver (`Obstacles.unpark`). It does not come back as long as the game runs.

## Theft

`src/drive/steal.js`. On foot, `E` beside a car.

- **With a driver**, at less than 12 km/h: the driver is pulled out and calls the police.
- **Parked**: an elbow through the window, then 2.8 s of wires. Its alarm sounds, but nobody calls anybody.

`CARS` says which vehicles can be driven, and how each drives. While one sits in a stolen car, `drive.car` is its vehicle, and `drive.body` and `drive.looks` are those of the car one drives. The player's own car stays where it is (`drive.mine`, `drive.out`).

## The chase

`src/drive/chase/`. It begins when a driver has been pulled out of a car, a police car has been rammed, or a driver passes a visible [race patrol](RACES.md) above 120 km/h.

| State | |
|---|---|
| `called` | The owner is on the phone, 5 to 8 s |
| `hunt` | They see the car, or did a moment ago. Out of sight, the evade bar fills. Slow with a police car near, the busted bar fills |
| `search` | They have lost it and look round the last place. If the cooldown runs out, it is over |
| `escaped`, `busted` | The result |

Heat rises with time and with each police car wrecked. `LEVELS` sets the number of cars, sight range, search time and roadblock interval. At heat 1 cars follow. At 2 they brake in front, at 3 they attack from the side, and at 4 they work in pairs. A rolling wall flashes its brakes before slowing. At 5 the police can cut you off. A helicopter has 25 seconds of fuel. Overhead cover breaks its view.

**Air support.** The game prepares the [Mossos d’Esquadra H135 T3 Helionix](https://mossos.gencat.cat/ca/detalls/Article/unitat-central-helicopters) at heat 4 and sends it at heat 5. The main rotor and the enclosed tail rotor turn separately. The searchlight follows the car only while the crew can see it. Run `node tools/drive/h135/build.mjs` to rebuild `public/data/m/h135.glb` from the airframe and paint in `tools/drive/h135/`.

**Calling backup.** Break the marked caller’s sight for three seconds to delay the next group by ten seconds. During cooldown, offscreen units give a directional pulse instead of an exact map position.

**Gaps.** Aim for the striped light barriers between cars. Upright teeth mark the ends of the spike strip. Dispatch calls the hazardous side and warns of side attacks. Officers speak Catalan and Spanish with English captions. The radio programme dips during speech. Captions still work if the sound is off or a clip is unavailable. Near a trap, each lit notch predicts one car in the fall zone. At one-third busted, arcs show the space around your car.

| File | What |
|---|---|
| `index.js` | The states, the heat, who sees whom, bounty and fines |
| `unit.js` | One police car. Far off it follows the streets with the `Pilot` of the races, on a way of the mode `siren`, which ignores one-way signs. With the car in view it rams it, pushes its tail round, drives in front of it or boxes it in. Its motor follows the car it hunts: .9 times as strong at heat 1, 1.4 times at heat 5 |
| `block.js` | Roadblocks from heat 2, spike strips from heat 3. They are only put up out of sight, or more than 235 m away |
| `traps.js` | Scaffolds, sewer pipes and a very large ensaïmada that come down on whoever drives behind. Each looks for a clear place along its street once that is built |
| `places.js` | Where traps and hideouts are |
| `radio.js`, `police-lines.js`, `police-clips.js` | Police calls, translations and playback. `node tools/voices.mjs --police` records missing clips with ElevenLabs. The game loads the recordings from `data/voices/` and needs no API key. |
| `backup.js`, `tactics.js`, `wall.js` | Backup calls, heat tactics and rolling walls |
| `awareness.js`, `compass.js`, `helicopter.js` | Trap count, nearby obstacles, search pulses and air support |
| `board.js` | What is on the screen |

**Hideouts** cool the chase three times as fast, and mend the car once nobody is after it. **Changing cars** out of sight helps too: they look for the old one.

After an arrest the stolen car is gone, a fine comes off the race winnings, and one stands before the nearest police station.

## Boost, slow motion and the light

`src/drive/boost.js`. `Shift` boosts for 4 s and fills up again at speed. `C` slows time to a third, for 5 s, and gives more grip. During a race or chase, focus also quickens steering and shows the tyre paths for the next half second. Straighten the wheels and get back on the power to recover grip after a slide. Above 110 km/h, nearby kerbs and posts streak at the edges of the view. `Boost.pace` is how fast the world goes; `src/main.js` multiplies each step by it. The colours of a race or a chase are `MOOD` in `src/light/finish.js`: all four numbers must be 0 the rest of the time.

## Other players

A car's 18 bytes also say which vehicle it is, its paint, its dents and whether it is a wreck (`src/drive/convoy.js`), in bytes that a car did not use before. Older pages do not mind.

The police cars after a player are told five times a second in a message of their own (`putConvoy` in `src/together/wire.js`). A page sends it only if the room said `convoy` in its greeting, and a room passes it on only to pages that said so too. **`deploy/room.js` must be deployed before others see any police.** One drives through other players' cars and their police, as before.
