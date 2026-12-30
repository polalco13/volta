# Pharmacies you can walk into

![Inside a pharmacy](pharmacies-look.webp)

Every pharmacy front in the city that is open has a shop behind it. On foot, walk up to its door and press **E**. Walk out through the sliding doors, or press **E** beside them.

- **The counter.** Press **E** and pick what you came for. The honey and lemon drops are free: for five minutes on foot, running takes half the breath, and the breath bar is green for as long as they last. The other answers are only answers. If you fell off the bike in the last ten minutes, he believes you.
- **The scales** at the end of the left island print a ticket.
- A front with its shutter down is closed, and your own bike comes first when it is nearer than the door.

## Where

The shops are those of Volta's own census (`public/data/shopnames.json`, kind `pharmacy`, those with "farmàcia" in the name: about 1,070). `lease()` in `src/facade/chains.js` decides which opening each business gets; it now also notes that door in `unit.front`. The green crosses over the doors were there before.

## Files

| File | What |
|---|---|
| `src/pharmacy/index.js` | Finds the door she stands at, takes her in and out, the staff, the drops, drawing. The only part loaded from the start, with `plan.js` |
| `src/pharmacy/plan.js` | Measures of the shop, what stops her feet, where E does what |
| `src/pharmacy/shop.js`, `goods.js` | The shop, with the box kit of `src/poblenou/kit.js`, and one sheet for almost everything that is printed |
| `src/pharmacy/talk.js` | What is said at the counter and what the scales print |

The shop is built when she goes in and freed when she comes out. The street is drawn behind the glass only while she looks towards it. The people are the crowd's own (`src/poblenou/audience.js`), so the street seen through the glass has none meanwhile.

## What is invented

All of the inside: one layout, 8.4 by 10.2 m, stands behind every front, however narrow the real shop is. The brands on the shelves do not exist and the pharmacist is nobody in particular. The sign over the counter shows the name from the census up to its first comma. Nothing said there is medical advice.
