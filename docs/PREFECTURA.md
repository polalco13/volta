# The police headquarters on Via Laietana

`src/models/prefectura_laietana.js` is the Prefectura Superior de Policia at Via Laietana 43: a block of flats by Jeroni Granell i Mundet from 1878, police headquarters since 1929. It has a front of five bays on Via Laietana, two sides of seven bays on Carrer de Tomàs Mieres and Carrer de Julià Portet, and a blank party wall towards the lower house behind it.

Across Carrer de Julià Portet stands the lectern the city installed in 2019, “El 43 de la Via Laietana. Memòria de la repressió”. It recalls the political repression carried out in this building, above all under the Franco dictatorship. The model shows its real title; the columns of text are only grey lines and the two photographs grey boxes. Nothing can be played here, and the building has no part in the police chases.

**Where the measures come from.** The plan is the footprint in the game's own map. The height of the roof (about 26 m to the cornice, 28.7 m for the part at the back) follows the ICGC's LiDAR. The storeys, windows, balconies and colours were judged by eye from photographs on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Jefatura_Superior_de_Policia_de_Catalunya), which were only looked at. The doors on the three streets are in OpenStreetMap.

**What is simplified or guessed.** The far bays of the side streets, the courtyard, the roof, which shutters are open and the plaque beside the door. OpenStreetMap has the lectern 3 m nearer to the kerb, which is the roadway on the game's map, so it stands a little farther in.

**Changing it.** `FLOOR`, `TALL`, `LOW` and `MEZZ` hold the heights, `FRONTS` what each bay has at street level. Then follow [Models](MODELS.md): `node tools/shoot.mjs prefectura_laietana`, and `node tools/ghosts.mjs prefectura_laietana` if its outline moved.

![The headquarters and the lectern in the game](police-headquarters-look.webp)
