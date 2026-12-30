# Banc Barcelona

A bank one can walk into, on the west side of Plaça de Catalunya, with a vault below it and a caper to get into it. Ported from [Barcelona Open City](https://barcelonaopencity.com). Press **E** at the door, or choose **Go inside** on the map (**M**).

![The front on the square, the hall, the dial and the reserves.](bank-heist-look.webp)

**All of it is invented.** The bank, its seal, its staff and its notes do not exist. The front covers the blank ground floor of a real house that has no shop in Volta; it says nothing about who is there.

## How it goes

1. **The hall.** Four tellers, a few customers and Ramon, the guard, who walks his round. A teller will tell you when he looks the other way.
2. **The dial.** Past the green rope it is staff only. If Ramon sees you there for a second and a half he walks you back, and the next time he shows you to the door. Stop the needle on the green three times. A miss costs a click and makes him look round.
3. **The reserves.** The door slides open and the clock runs: 45 seconds to go down, fill the bag and get out. Each press takes one handful. If Ramon sees you now, 12 seconds are left.
4. **The street.** The alarm goes off. Half a minute to get on a bike: your own at the door, or `Z`.
5. **The Guardia Urbana.** The pursuit is the one of [phone snatching](PLAY.md): one motorbike for paper, three for gold. Shake them off and the loot counts. Get caught, get off, take a car or wings, and it goes back.

Nobody is threatened and nobody has a weapon. After a try the vault stays shut for three minutes (45 seconds if nothing was taken). The sums are kept in `saved.play.bank` and shown on the Tricks page; a clean getaway also gives city points.

## Files

| `src/bank/` | What |
|---|---|
| `index.js` | The door: the only part that is loaded at the start |
| `plan.js`, `heist.js` | Where everything is, and the rules, without pictures. `node --test tools/bank/heist.test.mjs` |
| `caper.js` | A visit: what `E` does, the clock, how it ends |
| `front.js`, `hall.js`, `vault.js` | What one sees. `parts.js` is the Kit of Poblenou with round shapes and metal, `finishes.js` paints the surfaces |
| `staff.js` | The people, lent by the crowd of the street, and what the guard sees |
| `hud.js`, `loot.js` | The strip and the dial on the screen, the bag on her back |

The front is built within 130 m of it, the inside when somebody goes in, and it is let go of when they leave. There are no asset files: it is all boxes, cylinders and canvas.
