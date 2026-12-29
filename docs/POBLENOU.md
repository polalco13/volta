# Itnig and Factorial · Poblenou interiors

Run `npm run dev` from the repository root. In [Volta](http://localhost:5199/), open the map (**M**) and search for **Itnig Spaces** or **Itnig Podcast**. Spaces takes you to the glass door under **22@** at Pujades and Àlaba. Podcast takes you to the open garage beside Syra Coffee. Choose **Go inside** to enter or **Start here** to approach on foot. Press **E** or tap the prompt to enter, sit, stand, use a marked door or return to the street. The minimap shows street exits in green and interior connections in orange.

| Street entrance | Playable spaces |
| --- | --- |
| Itnig Spaces · Pujades 94 | P0 reception, P1 via the stairs, recording studio by the rear kitchen. Join the live show at reception or in the studio. |
| Itnig · The Garden | Separate event hall on Pujades. Check in for the show at the bar. |
| Itnig · Pujades 69 | Coworking space |
| Itnig Café · Pujades 100 | Enter under the Syra Coffee awning. Turn left to walk through the yellow-framed opening into the garage. |
| Itnig Podcast · Garage | Walk under the raised yellow shutter on Pujades. The café is on your right. |
| Factorial · Illacuna | C lobby, C1–C4 including the C2 terrace, and a representative A office floor. Use the lift to the right of reception. |

The garage and café share a floor. You can walk between them and leave by either entrance. Other transitions load one furnished space and release the previous one. Stairs and lifts use **E**, not continuous travel. The street doors, floor heights, studio placement, café–Flexroom passage and shared A/C lift are gameplay choices, not verified routes through the buildings. The separate Factorial interview bell still serves interviews.

Open [the reference atlas](http://localhost:5199/tools/poblenou/atlas.html) or [Factorial C, floor 2](http://localhost:5199/tools/poblenou/atlas.html#c2). Choose a space, switch **Game layout** off to hide proposed furniture, or select a point to read its coordinates. The photos and original plans are references, not game assets.

## Live pitch on the Itnig Podcast

Walk through the open garage at Pujades 100. You hear Bernat Farrero and Jordi Romero on **La Tertulia**. Press **E** by a free yellow chair to follow the recording at full volume with English captions. Stand to stop listening. Follow the centre aisle to the microphone and press **E** to pitch yourself.

At P0 reception, press **E** to join the show at the microphone. The rear recording studio and The Garden bar also offer check-in. These are game shortcuts to Pujades 100, not adjoining rooms or a claim that the real buildings connect. The sign beside the shutter takes you back to the space you came from.

Pitch Molla, a fictional service that sells leftover bread. Berta Madueño asks four questions in English. Select an answer by number or tap it. Bernat Farrero and Jordi Romero take turns responding in Spanish, with English subtitles. Each answer scores 0–2 points. The total determines whether you get another try (0–2), a second meeting (3–5) or two introductions (6–8). Choose **Pitch again** to restart, **Back to…** to return to the previous room, or **Leave the mic** to explore the Flexroom. **Esc** also ends the pitch.

`public/data/voices/itnig/tertulia.mp3` contains six supplied exchanges from [La Tertulia, 12 March 2026](https://itnig.net/podcast/c-mo-factorial-construye-sus-agentes-cloudflare-y-las--41fde51527/). The edit preserves the order of the conversations. `src/poblenou/tertulia.js` times speech and translated captions against that edit.

The three portraits use supplied photos. The interactive pitch in `src/poblenou/pitch.js` is fictional. Its 19 question, reply and closing clips use stock ElevenLabs voices: Sarah for Berta, Daniel for Bernat and Chris for Jordi. The recording stops before the pitch. No cloned voices are used.

## Which corner is P0 / P1?

**Best match: Pujades 94–96 / Àlaba 61, the south corner of the crossing.** [JLL identifies both addresses](https://inmuebles.jll.es/alquiler-oficinas/oficinas-en-alquiler-barcelona-08005-21646). [Itnig sells day passes for Pujades 94](https://www.tickettailor.com/events/itnigcoworking/786691) and [lists the podcast room there](https://itnig.net/en/salaseventos/). [EjePrime reported Glovo’s move to 94](https://www.ejeprime.com/oficinas/glovo-se-suma-a-la-fiebre-techie-por-el-22-nuevas-oficinas-en-la-calle-pujades) and [confirmed the move in December 2018](https://www.ejeprime.com/oficinas/glovo-sella-el-alquiler-de-su-nueva-sede-de-5100-metros-cuadrados-en-el-22). That identifies the former Glovo **site**, not the exact portion of each floor Glovo occupied.

The supplied drawing puts Pujades on the left and Àlaba at the top. The diagonal door faces north. In a north-up view, rotate the drawing about 45° clockwise. The long window wall runs southwest down Pujades. P0 and P1 cover this frontage and only part of the building depth. Do not fill the blank area along Àlaba.

- **P0:** the front desk backs onto offices 2 and 1. Focus and meeting rooms sit on the Àlaba side. Two lounges face Pujades beside the 12 desk groups. The phone booth and second meeting room precede the rear kitchen. The terrace occupies the Pujades end of the kitchen; the podcast room is at the other end.
- **P1:** the corner lounge and office 3 sit above the entrance end. There are 12 desk groups, another meeting room, and a rear wing with stairs, games and dining. The drawing does not establish exact stair landings on P0 or floor heights. The chair symbols illustrate the desk layout, not capacity.

The fit uses plot `33539`, building parts `56929` and `56930` in `public/data/cells`. The outer edges measure 35.54 m along Pujades, 19.99 m across the chamfer and 15.17 m along Àlaba. The enclosing rectangle is about 49.5 × 29.5 m, **not** the rentable area. The drawing is schematic. Both floors use the same corner and rear edge. The door midpoint projects to roughly `(1997.6, -1031.7)`, not the Pujades 94 postal point `(1976.8, -1021.5)` or the `Impact Hub` shop label. The playable door uses this midpoint.

[Street View](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=41.396422,2.193746&heading=143&pitch=6&fov=83) shows the glazed base and ribbed metal bands. [Itnig Spaces photos](https://www.google.com/maps/search/?api=1&query=Itnig+Spaces+Pujades+94+Barcelona) and the atlas reception and day-pass photos show the window lettering, chipboard desk, timber wall, ribbed screen and mesh mezzanine. The street and P0 share the glazing and reception model. Upper window spacing, mezzanine height, stair landings, check-in screens and the outlook from inside are reconstructions. The office layout follows the supplied drawing rather than a survey.

## Other Itnig spaces

- **Pujades 94:** [The Garden and Podcast Room](https://itnig.net/en/salaseventos/). The Garden plan shows a terrace, L-shaped bar and curved tiers. It has a street entrance, but the supplied P0 does not label it. Keep the 140 m² venue separate. P0 does label a podcast room. The [studio film](https://itnig.net/videos/podcast-room.mp4) gives the set dressing, not proof that the full 71 m² listing fits inside that symbol.
- **Pujades 69:** [Itnig’s event listing](https://itnig.net/en/events/ev_8458584/) and [desk photographs](https://coworkingspain.es/espacios/coworking/barcelona/itnig-coworking-pujades-69) identify a different workspace. The concrete columns, glazed plywood rooms and orange walls are visible; the envelope and furniture positions are estimates. Do not transplant the supplied plans here.
- **Pujades 100 · Itnig Café:** Building `56934` has a 19.89 m corner frontage. [Street View, July 2024](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=41.396572,2.193998&heading=107&pitch=6&fov=80) and [Itnig’s original Coffice photo](https://itnig.net/_astro/pujades100.BJlGGDno_2kcgQi.webp) show three shallow arches, the glazed shopfront, awning and horizontal louvres. [Café photos](https://www.google.com/maps/search/?api=1&query=Itnig+Cafe+Pujades+100+Barcelona&query_place_id=ChIJpShTALmjpBIRr0RMPI0u4XA) and the [Syra Coffee report](https://www.cafedeespecialidad.cafe/itnig-syra-cafe-de-especialidad/) show the curved fluted metal counter, timber top, pastry case, pendant lights and signs. The opening widths, awning lettering, room depth and furniture positions are estimates. The street and playable room use the same shopfront and furnishings.
- **Pujades 100 · Flexroom:** The [plans and photographs](https://itnig.net/en/salaseventos/) show a widening hall, skylights, exposed trusses, a tree and timber meeting rooms. The supplied July 2024 Street View image shows a raised yellow shutter, concrete piers, counters and stools on the Pujades side of the café corner. The game places the live show in this open garage. The passage through the glazed partition, seating and stage positions are game layouts, not surveyed dimensions. Pujades 69 remains the separate coworking space across the street.

## Factorial · Illacuna

[Factorial lists Llacuna 56, C](https://factorial.com/contact). [Colonial’s lease announcement](https://www.colonial-sfl.com/sites/default/files/uploaded-files/2025-03/PR_Factorial.pdf) specifies all of C and two floors of A. The [Illacuna brochure](https://images1.showcase.com/d2/3Zbya06YVzr3Ch6nin0zW99jn0P7HH9rRr3nYzSCHhw/document.pdf#page=18), printed pages 34–35, shows the five different C plates. Ground has a recessed side; floor 1 spans the space under the terrace; floor 2 has the terrace; floors 3–4 look down on it. The cut corner faces the Pujades–Llacuna crossing. The terrace sits on the low part `59238` beside `59237`. The in-game Factorial company pin is the street number for the complex, not the C doorway.

[Factorial Careers](https://careers.factorial.com/#offices) shows the planted terrace. [The New Barcelona Post](https://thenewbarcelonapost.com/factorial-capta-150-millones-dolares-escala-2500-millones-valoracion) shows desk groups, red acoustic elements and the exterior sign. [Cador](https://cador.es/en/news-and-success-stories/factorial-chooses-grupo-cador-for-its-new-headquarters-in-barcelona.html) confirms focus and event spaces. No source locates each team or room. The repeated desks and focus rooms are suggestions. For A, use only the generic plate on printed page 23: the [early press account](https://www.viaempresa.cat/es/empresa/factorial-oficinas-8000-m2-illacuna_2210391_102.html) and the landlord differ on floor count. There is no verified floor number for the A layout or indoor connection to C.

## Using the geometry

[`src/poblenou/plan.js`](../src/poblenou/plan.js) exports `plans`, `sites` and `toWorld(plan, x, z)`. Local metres run right and down the drawing. A `frame` is `[originX, originZ, clockwiseDegrees]`. Unplaced studies return `null` from `toWorld`. The optional `shell` is the enclosing city footprint; `outline` is the space drawn. `fixed` follows a supplied or published diagram, including movable objects shown there. `study` is inferred. The atlas and game share these plans. [`rooms.js`](../src/poblenou/rooms.js) fits furniture and walking clearances to them. [`doors.js`](../src/poblenou/doors.js) defines the street and interior thresholds.

Rectangles use `[x, z, width, depth]`, lines use endpoint pairs, polygons use point lists and markers use `[x, z]`. `area` is the published figure in m², not a polygon calculation. Venue diagrams can include outdoor space. The building IDs refer to the current Volta cells. Address points follow `tools/addresses.py`, using [street names](https://opendata-ajuntament.barcelona.cat/data/en/dataset/carrerer) and [postal addresses](https://opendata-ajuntament.barcelona.cat/data/en/dataset/taula-direle) from Ajuntament de Barcelona, CC BY 4.0, converted to Volta coordinates.
