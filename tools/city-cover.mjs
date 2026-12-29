// The pictures of the first screen for a city that is not Barcelona: CITY=vilafranca node tools/city-cover.mjs [bike walk pigeon] -> cities/<name>/cover/
// The riders are those of public/cover, cut out with the layers that are there already (docs/HIRE.md), and set before a view of this city out of the running game. The car's picture is drawn live, and the pigeon's has no bird.
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
import { open } from './chrome.mjs'; import { serve, ROOT } from './serve.mjs'; import { CITY } from '../src/city.js'; import { OWN } from './city-page.mjs';
/** Where the camera stands for each picture: lat, lon, metres above the ground, compass bearing, tilt in radians, lens, light. */
const VIEWS = { vilafranca: {
  bike: [41.34707, 1.69648, .7, 101, .2, 58, 'golden'], walk: [41.35830, 1.68560, 34, 146, -.16, 40, 'golden'],
  pigeon: [41.34580, 1.69560, 46, 48, -.2, 52, 'golden'] } }[CITY];
if (!VIEWS) { console.log('no views for ' + CITY); process.exit(1); }
const W = 1920, H = 1080, PUBLIC = path.join(ROOT, 'public/cover'), OUT = path.join(OWN, 'cover'), want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(VIEWS); fs.mkdirSync(path.join(OUT, 'who'), { recursive: true });
const s = await serve(), home = `http://127.0.0.1:${s.port}/`;
/** Rosie on her bike, or on foot, alone on a clear ground: the layers of src/cover/person.js without the wall behind them. */
async function rider(way) {
  const { p, close } = await open('about:blank', { w: 400, h: 300 }); await p.route('**/src/cover/person.js', async r => { const t = await (await r.fetch()).text(); await r.fulfill({ contentType: 'text/javascript', body: t.replace('const asPictured = ', 'const asPictured = () => false, was = ') }); });
  await p.route(`**/cover/who/${way}-empty.webp`, async r => { const { width, height } = await sharp(path.join(PUBLIC, `who/${way}-empty.webp`)).metadata(); await r.fulfill({ contentType: 'image/png', body: await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer() }); });
  await p.goto(home + 'open-source.html'); const u = await p.evaluate(async way => { const { dressCover } = await import('/src/cover/person.js'), { PEOPLE } = await import('/src/together/people.js'), { CLOTHES } = await import('/src/together/people.js'), m = { person: PEOPLE[0].id, helmet: 0 }; for (const [k] of CLOTHES) m[k] = [PEOPLE[0][k][0], 0]; const c = document.createElement('canvas'); await dressCover(c, way, m, 'bicing'); return c.toDataURL(); }, way); await close(); return Buffer.from(u.split(',')[1], 'base64');
}
const { p, close, errors } = await open('about:blank', { w: W, h: H }); p.setDefaultTimeout(90000); await p.goto(home + 'index.html'); await p.waitForFunction(() => window.LDN); await p.addStyleTag({ content: '#ui, .gps, .off, body > :not(canvas):not(#app) { visibility: hidden !important }' });
const shade = k => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2=".62" y2=".22">${Array.from({ length: 9 }, (_, i) => `<stop offset="${i / 8}" stop-color="#1c3270" stop-opacity="${(k * (.5 + .5 * Math.cos(Math.PI * i / 8))).toFixed(3)}"/>`).join('')}</linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`), save = (b, f) => sharp(b).webp({ quality: 86, effort: 6, smartSubsample: true }).toFile(path.join(OUT, f));
for (const way of want) {
  const [lat, lon, y, yaw, pitch, fov, light] = VIEWS[way]; await p.evaluate(async ([a, l]) => { LDN.A.when(l); LDN.fly = null; LDN.shot(...a); await LDN.there(); LDN.shot(...a); }, [[lat, lon, y, yaw, pitch, fov], light]); await p.waitForTimeout(3500);
  const back = await sharp(await p.screenshot({ type: 'png' })).composite([{ input: shade(.4), blend: 'multiply' }]).png().toBuffer();
  if (way === 'bike' || way === 'walk') {
    const box = { bike: [812, 130, 676, 900], walk: [1060, 280, 440, 800] }[way], who = await rider(way), foot = way === 'bike' ? [{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><filter id="b"><feGaussianBlur stdDeviation="22 7"/></filter><ellipse cx="1330" cy="1006" rx="250" ry="20" fill="#0c0a12" opacity=".5" filter="url(#b)"/></svg>`) }] : [], wall = await sharp(back).composite(foot).png().toBuffer();
    await save(await sharp(wall).composite([{ input: who }]).png().toBuffer(), way + '.webp'); await sharp(wall).extract({ left: box[0], top: box[1], width: box[2], height: box[3] }).webp({ quality: 88 }).toFile(path.join(OUT, `who/${way}-empty.webp`));
  } else await save(back, way + '.webp');
  console.log(way, Math.round(fs.statSync(path.join(OUT, way + '.webp')).size / 1024) + ' KB');
}
if (errors.length) console.log([...new Set(errors)].slice(0, 4)); await Promise.race([close(), new Promise(r => setTimeout(r, 2000))]); s.close(); process.exit(0);
