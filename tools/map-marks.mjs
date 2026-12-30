// Pictures of the landmarks for both maps, taken from the game's own models -> map-marks.webp and map-marks.json in the data of the city that CITY names.
// usage: node tools/map-marks.mjs [sheet.png to look at]
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'; import { serve, DATA } from './serve.mjs'; import { open } from './chrome.mjs'; import { project, BCN } from '../src/city.js';
globalThis.self ??= globalThis; const { SIGHTS } = await import('../src/places.js'), { HOUSES } = await import('../src/modernista.js');
/** Model, bearing it is seen from, and for a few the width in metres round the highest point, or round a point of the model, and how far off its sign may stand. Where there is no room for two pictures the earlier one stays. */
const BARCELONA = [['sagrada_familia', 60], ['torre_glories', 135], ['colom', 45], ['arc_de_triomf', 135], ['hotel_w', 315, 104], ['catedral_barcelona', 315], ['palau_nacional', 315], ['camp_nou', 135], ['tibidabo_temple', 135], ['torre_collserola', 45], ['casa_mila', 135], ['casa_batllo', 45], ['park_guell', 0, 46, [0, 11, 0]], ['hospital_sant_pau', 225], ['arenes_bcn', 135], ['la_monumental', 45], ['torre_calatrava', 135], ['castell_montjuic', 135], ['hotel_arts', 45], ['santa_maria_del_mar', 225], ['torres_venecianes', 135], ['palau_musica', 45], ['casa_terrades', 135], ['casa_vicens', 225], ['estadi_olimpic', 135], ['forum_building', 225], ['disseny_hub', 45], ['universitat_bcn', 315], ['estacio_franca', 315], ['cascada_ciutadella', 135], ['castell_tres_dragons', 225], ['mercat_sant_antoni', 45], ['mercat_born', 45], ['mercat_boqueria', 45], ['mercat_santa_caterina', 135], ['dona_i_ocell', 135], ['gat_botero', 90], ['gamba_mariscal', 180], ['mistos', 180], ['peix_gehry', 45], ['santa_maria_del_pi', 315], ['torre_sant_sebastia', 45]];
/** Vilafranca: the most important first. Without a bearing a building is seen from its front, a little from the side. */
const VILAFRANCA = [['basilica_vilafranca', 225], ['casa_berger'], ['vinseum'], ['casa_vila_vilafranca'], ['estacio_vilafranca'], ['palau_balta'], ['asil_inglada'], ['sant_francesc'], ['trinitat'], ['cal_figarot'], ['casa_miro'], ['casa_guasch'], ['casa_jane'], ['casino_vilafranca'], ['casa_moliner'], ['casa_fontrodona'], ['casa_mestre'], ['casa_serda'], ['casa_festa_major'], ['falcons_vilafranca'], ['monument_castellers', 45], ['mila_fontanals'], ['sant_joan'],
  ['magatzems_berger', , , , 90], ['magatzems_mory'], ['casa_torres'], ['casa_sole'], ['casa_torres_maria'], ['casa_torres_merce'], ['casa_canyas'], ['casa_galtes'], ['casa_pecero'], ['casa_estadella'], ['casa_quer'], ['casa_claramunt'], ['cinema_kubrick'], ['el_grill_vilafranca'], ['mastinell'], ['torres_vilafranca'], ['pinord']];
const MARKS = BCN ? BARCELONA : VILAFRANCA, front = async id => { const t = (await import(`../src/models/${id}.js`)).meta.turn; return Math.round(Math.atan2(Math.sin(t), -Math.cos(t)) * 180 / Math.PI + 385) % 360; };
/** Where a picture stands in metres of the game, and the sign of the maps whose place it takes, if there is one. */
function place({ name, at, x, z, reach }) {
  const o = project(...at), p = [Math.round(o[0] + x), Math.round(o[1] + z)]; let sign = null, best = reach;
  for (const [icon, L] of [['sight', SIGHTS], ['house', HOUSES]]) for (const q of L) { const [a, b] = project(q[1], q[2]), d = Math.hypot(a - p[0], b - p[1]); if (d < best) { best = d; sign = `${icon} ${q[0]}`; } }
  return { name, at: p, sign };
}
const SIDE = 144, WIDE = 1024, out = DATA, s = await serve(), g = await open(`http://127.0.0.1:${s.port}/tools/map-marks.html`), list = [], parts = []; let x = 0, y = 0, tall = 0;
try {
  await g.p.waitForFunction(() => document.title === 'ready', null, { timeout: 30000 });
  for (const [id, bearing, width, focus, reach = 0] of MARKS) {
    await g.p.evaluate(i => MARKS.load(i), id); const [url, about] = await g.p.evaluate(([b, w, f]) => [MARKS.view(b, w, f), MARKS.about(!!w, f)], [bearing ?? await front(id), width, focus]);
    const { data, info } = await sharp(await sharp(Buffer.from(url.split(',')[1], 'base64')).trim({ background: '#00000000', threshold: 8 }).toBuffer()).resize(SIDE, SIDE, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
    if (x + info.width > WIDE) { x = 0; y += tall + 2; tall = 0; } parts.push({ input: data, left: x, top: y }); about.reach = Math.max(about.reach, reach); const spot = place(about); list.push({ id, ...spot, box: [x, y, info.width, info.height] }); x += info.width + 2; tall = Math.max(tall, info.height); console.log(id, info.width, info.height, spot.name, '|', spot.sign);
  }
  if (g.errors.length) throw new Error(g.errors[0]);
  const sheet = sharp({ create: { width: WIDE, height: y + tall, channels: 4, background: '#00000000' } }).composite(parts), png = await sheet.png().toBuffer(); await sharp(png).webp({ quality: 84 }).toFile(path.join(out, 'map-marks.webp')); fs.writeFileSync(path.join(out, 'map-marks.json'), JSON.stringify(list)); if (process.argv[2]) await sharp(png).flatten({ background: '#7f8f7c' }).toFile(process.argv[2]);
} finally { await g.close(); s.close(); }
