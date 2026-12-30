# Swimming in the sea

Walk down any of the [nine beaches](BEACHES.md) and keep going. The rider wades in, slower as it gets deeper, and swims where the water reaches her chest, about 17 m out. Swim back in and she stands up and walks out, wet.

![Wading in, front crawl, diving among sea bream, and back on the sand in wet clothes](swimming-look.webp)

| Key | In the sea |
|---|---|
| W A S D | wade and swim; click into the picture to steer with the mouse |
| Shift | faster |
| C, held | dive |
| Space, held | come up |
| V | her own eyes, or from behind |
| R | back to the beach |

The blue bar is her breath: 30 seconds. When it runs out she comes up by herself and has it back after four. Nothing can happen to her. At the yellow buoys, about 160 m out, she bends round towards the beach. Bike, pigeon and car wait until she is ashore. Only the beaches lead into the water. Quays, breakwaters and the harbour stay closed.

## How it works

`src/beach/index.js` loads `src/beach/swim/` when a walker first comes within 22 m of the water. The bottom, the fish and the sound are made when she is on the wet sand, 14 m from the water, so that all is ready before she dives, and thrown away when she is 60 m from the water again.

| File | |
|---|---|
| `index.js` | Wading, swimming, breath, camera, wet clothes. The sea is a carrier of `src/play/foot.js`, like the rowing boat of the Ciutadella |
| `sea.js` | How far out a place lies, how deep it is, and where the bathing water ends |
| `pose.js` | Front crawl, treading water, and a breaststroke under water |
| `water.js` | Bottom, fish, dust, bubbles, spray and rings |
| `view.js` | The picture under water: one more pass in `src/light/finish.js`, only while the camera is in the sea |
| `sound.js` | Strokes, splashes, drips, bubbles, and the muffled town |

The height of the waves, the wakes and the depth of the first metres come from [waves.js](../src/beach/waves.js) and [surf.js](../src/beach/surf.js).

## What is made up

The bottom beyond 16 m, its weed and its slope (about 3 m of water at 50 m from the beach, 7 m at the buoys) are not surveyed. The water is clearer than it is off Barcelona. The fish are a plain sea bream drawn in code. All shapes, textures and sounds are made in code; there are no asset files.
