// The real shops of Vilafranca one can go into and spend money in (src/vila/shops.js). For the menu and the map: name, what it sells, street, at: [lat, lon] of the door; yaw: the way one goes in, in degrees; plate: its front in the game does not say its name, so a small plate does.
// Name, trade and address are real; where they were read, December 2026, stands above each. Everything INSIDE is INVENTED: rooms, goods, prices, the people behind the counter and their words. Whether they are open today was not found out: here they always are.
export const SHOPS = [
  // cataniascudie.com/botigues-propies gives Carrer de la Cort 43; the photograph of the Cadastre shows its signs on both sides of that corner house, Rambla de Sant Francesc 1
  { id: 'cudie', name: 'Cudié', what: 'Catànies and chocolate', street: 'Carrer de la Cort 43, at the Rambla', at: [41.345683, 1.697545], yaw: 44.8 },
  // gelatomaps.com (read there in October 2026) and OpenStreetMap
  { id: 'xixona', name: 'Xixona', what: 'Ice cream', street: 'Plaça de la Vila 4', at: [41.346218, 1.698129], yaw: 220.9 },
  // botiguesdecatalunya.cat and toogoodtogo.com
  { id: 'celis', name: 'Celis', what: 'Bread and pastry', street: 'Rambla de Sant Francesc 7', at: [41.345906, 1.697665], yaw: 47.8 },
  // labiciclera.com: café, workshop and shop
  { id: 'biciclera', name: 'La Biciclera', what: 'Things for the bike', street: 'Carrer del General Cortijo 23', at: [41.342366, 1.700408], yaw: 53.6, plate: true },
  // botiguesdecatalunya.cat and qdq.com; its sign is on the photograph of the Cadastre
  { id: 'hill', name: 'Hill', what: 'Shoes, and something for the head', street: 'Carrer de Sant Joan 7', at: [41.345716, 1.699258], yaw: 56.5 },
  // yably.es (June 2026) and facebook.com/opticadevilafranca; its sign is on the photograph of the Cadastre
  { id: 'roig', name: 'Òptica Roig', what: 'Sunglasses', street: 'Rambla de Sant Francesc 15', at: [41.345643, 1.697975], yaw: 45.2 },
  // the public library sends people there who give books away (bibliotecavirtual.diba.cat, 2024), and OpenStreetMap
  { id: 'linies', name: 'Entre línies', what: 'Second-hand books', street: 'Carrer de la Cort 7', at: [41.346911, 1.698365], yaw: 116.8, plate: true },
];
