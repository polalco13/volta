# Parachute jumps

![She hangs under the round canopy](parachute-look.webp)

On foot, walk up to the lift of one of four towers and press **E**: Torre Glòries, Torre Mapfre, Hotel Vela, Torre de Collserola. The map shows them as "Parachute jump". At the top a small steel platform sticks out over the edge. Walk to the end of the board.

| Key | On the platform | Falling | Under the canopy |
|---|---|---|---|
| Space | jump, at the end of the board | open the parachute | |
| A D | turn | turn | pull one line: turn, and lose a little height |
| W S | walk | head down, faster; spread out, slower | faster; brake |
| E | at the lift: down again | | |
| V, mouse | view, look around | the same | the same |

Too low to wait any longer, the parachute opens by itself. Close to the ground she brakes by herself. Every jump ends on her feet; nobody is hurt.

- **Street, square, beach, park**: she lands with a few steps and walks on. The canopy sinks to one side, lies there for some seconds and is gone.
- **Roof**: she can walk about on it. E takes the stairs down. With more than 22 m of air before her, Space jumps again.
- **Water**: a boat brings her ashore, to the nearest street.
- **Edge of the city**: the wind turns her back.

Each tower has rings on the ground. Landing in the middle gives 1000 points, and nothing from 40 m on. The best jump from each tower is saved in `play.saved.jumps`. A landing also completes the walking mission "Jump off a tower".

## Files

| File in `src/jump/` | What it does |
|---|---|
| `index.js` | the only part loaded at the start: four signs on the map, and who is near |
| `places.js` | the towers: lift, platform and rings, in metres from the landmark |
| `jump.js` | the jump from beginning to end, the camera, the small display |
| `flight.js` | how she falls and glides, the opening, the points; sums only |
| `canopy.js` | the canopy of sixteen gores, lines, risers, harness and pack |
| `poses.js` | her body falling and hanging |
| `deck.js` | lift door, platform and rings |
| `roof.js` | a roof as a floor to walk on |
| `sound.js` | wind, bag, cloth, tug and landing, all made in Web Audio |

`src/transit/index.js` starts it with one line. The rest loads within 170 m of a tower; the platform and the rings are made during the first ride up, and everything is thrown away 600 m from the tower.

She flies on a carrier that belongs to the street (`foot.car` with `outside: true`, docs/TRANSIT.md), so her height is a true one and the slopes of the town do not shake her. Roofs, walls, cars and water come from the pigeon's world (`src/pigeon/world.js`). `foot.nearest` tells `src/main.js` how near the camera must see while she is high up.

## Ported and invented

Ported from my own game, Barcelona Open City: the round canopy, the stages of its opening, the swing, the pull on the lines and the sounds. The numbers are new, because there one jumps from a plane and here from 100 to 155 m. That game shows a parachute model of unknown licence; it is not used here. Everything is made in code.

The lifts, platforms and rings do not exist in Barcelona. A real round canopy hardly glides; this one flies about a metre and a half forward for each metre down, or the rings could not be reached.
