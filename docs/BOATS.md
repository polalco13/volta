# Hire boats

A motorboat and a jet ski that the player can drive, at two moorings: the pontoon below the Palau de Mar in Marina Port Vell, and the north-west quay of Port Olímpic. Both are on the map (“Llanxes del Port Vell”, “Llanxes del Port Olímpic”).

![The motorboat and the jet ski under way.](drive-boats-look.webp)

| Key | What |
|---|---|
| E | on foot beside a boat: get in; aboard, slow and beside a quay: step ashore |
| W S | throttle; brake, at a stop astern |
| A D | steer |
| Shift | faster |
| V | at the helm, or from behind |
| R | back to the mooring at once, for whoever is stuck |

A boat stays where she left it. When she is 260 m away it goes back to its mooring.

The bike, the pigeon and the car have to wait until she is ashore.

## Where one can go
From Port Vell through the harbour and round the breakwater to the open sea, along the beaches to the Fòrum, and into Port Olímpic. Three limits:

- **What is solid.** Quays, pontoons, breakwaters, moored boats, berthed ships, the harbour boats and the sailing boats stop a hull softly. It slides along them, and nobody is hurt.
- **The swimmers’ water.** Boats keep 42 m outside the yellow buoys and 50 m from the sand.
- **The edge of what is drawn.** 28 m before it the boat is held back.

At neither of the last two is there a wall: the boat is pushed back the more the further it goes. One can step ashore on any quay, pontoon or mole up to 2.1 m above the water, not on a beach.

## Files

| File | What |
|---|---|
| `src/boats/index.js` | All that is loaded at the start: looks whether a mooring is within 240 m, then loads the rest; clears it away at 420 m |
| `moorings.js` | Where the four boats lie |
| `fleet.js` | The boats, getting in and out, what stands on the quay |
| `dynamics.js` | Thrust, drag, sliding, planing, leaning, blows. No three.js |
| `sea.js` | What is water, what is solid, the two soft limits. No three.js |
| `helm.js` | How she stands at the wheel and sits on the jet ski; the camera |
| `wake.js` | Foam behind the boat and spray: two draw calls, only for the boat that is driven |
| `sound.js` | The engine: three oscillators, a filter that opens with the throttle, and noise for the water |
| `jetski.js` | The jet ski, built in code |

The motorboat is the port’s own `boat_rib` in its close version. The water stays flat: the boat bobs, the sea does not.

## What is invented
The hire firm, its boards, ladders and bollards, and the jet ski, which has no maker. Nobody hires out boats at these two places. Top speeds are 31 knots for the motorboat (39 with Shift) and 43 for the jet ski (52); the real limit inside a harbour is a few knots.

Ported from the author’s own game, [Barcelona Open City](https://barcelonaopencity.com). No files were copied: the jet ski, the foam and the sound are made in code.
