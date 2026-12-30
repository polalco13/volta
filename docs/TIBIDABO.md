# Rides on the Tibidabo

![The basket of the Talaia over the city at golden hour](tibidabo-rides-look.webp)

Three rides of the amusement park carry the player: the big wheel (Giradabo), the red aeroplane (L'Avió) and the Talaia. Open the map with M, search for `Tibidabo` and choose **Tibidabo · Rides**, or ride up.

| Ride | Gate | What it does |
|---|---|---|
| Giradabo | west of the wheel | one round in 150 seconds, sixteen tubs |
| L'Avió | foot of the stairs outside its building, up over the roof | three rounds of 24 seconds, propellers running |
| Talaia | next to the ticket hut, on the side of the restaurant | 30 seconds up to 550 m above the sea, 45 seconds there, and down |

E at a gate walks her up the steps and into her seat; E again on the way there makes her hurry. Aboard, the mouse or A D look round, Shift runs the ride three times as fast, V shows it from outside. E asks to get off: the ride goes to its platform and she walks down again. Without E a ride stops at the platform for ten seconds and goes round once more. The plane and the basket come in and wait while somebody stands near their gate.

## Files

| File | |
|---|---|
| `src/models/tibidabo_parc.js` | shapes, joints and lights; `WHEEL`, `PLANE` and `TALAIA` hold every measure the rides need: speed, way to the seat, seat. `idle(t)` runs them when nobody is there |
| `src/tibidabo/gate.js` | the light part, loaded with the game: loads the rest when the park stands there in detail (200 m) |
| `src/tibidabo/rides.js` | movement of the rides, the walk up and down, the seat, the camera |

`world.update()` asks a mark for its state (`state()`), and the rides answer with the angles for the model's `animate()`. The player sits on a carrier, as in a bus (docs/TRANSIT.md). The carrier counts heights over the land below, and `camera.userData.seat` gives the camera the same land, so the view does not follow the slope under the ride. `camera.userData.near` keeps the near plane close however high the seat is.

## Invented

The stairs, stands, fences, signs and the ticket hut; the exact speeds; the number and colours of the tubs; the cabin of the plane inside. The Talaia stands 18 m north of where the model had it, and turned: its old place overlapped a building of the map, and the moving arm would have gone through the restaurant and the merry-go-round. The merry-go-round turns but has no seat for the player. The roller coaster is not there.
