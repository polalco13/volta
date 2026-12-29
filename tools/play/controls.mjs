import { STARTS, SIGHTS } from '../../src/places.js';
import { JOBS } from '../../src/jobs.js';

export async function controls(page) {
  const rows = [];
  const check = async (label, condition) => {
    const passed = await page.evaluate(condition);
    rows.push([label, passed ? '' : 'failed']);
  };
  const press = key => page.keyboard.press(key);
  await page.evaluate(([, lat, lon, yaw]) => {
    LDN.A.traffic(0);
    LDN.go(lat, lon, yaw);
  }, STARTS[1]);
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => LDN.bike.v > 1.5);
  const yaw = await page.evaluate(() => LDN.bike.yaw);
  await page.keyboard.down('KeyD');
  await page.waitForFunction(start => LDN.bike.yaw > start + .03, yaw);
  await page.keyboard.up('KeyD');
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyS');
  await page.waitForFunction(() => LDN.bike.v < .3);
  await page.keyboard.up('KeyS');
  await check('Pedal, steer and brake', () => LDN.mode === 'ride');

  await press('KeyM');
  await page.waitForFunction(() => LDN.gps.big.on && !LDN.gps.big.to && LDN.gps.big.hits.length > 0);
  const zoom = await page.evaluate(() => LDN.gps.big.k);
  await page.click('.gps-in');
  await page.waitForFunction(k => !LDN.gps.big.to && LDN.gps.big.k > k, zoom);
  const spot = await page.evaluate(() => {
    for (let x = 420; x < innerWidth - 260; x += 23) {
      for (let y = 160; y < innerHeight - 120; y += 23) {
        if (document.elementFromPoint(x, y)?.tagName === 'CANVAS' && !LDN.gps.big.hit(x, y)) return [x, y];
      }
    }
  });
  if (!spot) throw new Error('No empty spot on the map for a goal');
  await page.mouse.click(...spot);
  await page.waitForFunction(() => !!LDN.gps.goal);
  await press('KeyG');
  await page.click('.gps-back');
  await check('Set and clear a map goal', () => !LDN.gps.goal && !LDN.gps.big.on && LDN.mode === 'ride');

  await press('KeyP');
  await page.click('.finder .snap');
  await page.waitForSelector('.flash.go', { state: 'attached' });
  await check('Take a photo', () => BOT.shown('.toast'));
  await press('Escape');
  await page.click('.conditions button[aria-label="Menu and settings (Esc)"]');
  await page.locator('.row input[aria-label="Sound volume"]').fill('0.3');
  await check('Change the volume', () => LDN.ui.saved.vol === .3);
  await page.click('.card nav button:text-is("Album")');
  await page.locator('.album button').first().click();
  await page.waitForFunction(() => LDN.ui.viewer?.ready > 5);
  await page.click('.card .back');
  await check('Return from the model viewer', () => !!document.querySelector('.album'));
  await page.click('.card nav button:text-is("Errands")');
  await page.locator('.jobs button').first().click();
  await page.waitForFunction(() => LDN.mode === 'ride' && LDN.game.job?.tour);
  await press('KeyX');
  await check('Start and cancel a tour', () => !LDN.game.job && !BOT.shown('.goal'));

  await page.evaluate(async () => {
    LDN.fly = null;
    await LDN.there();
    const { x, z } = LDN.bike.pos;
    const distance = d => Math.hypot(d.x - x, d.z - z);
    for (const dock of [...LDN.game.stations].sort((a, b) => distance(a) - distance(b))) {
      const slot = dock.slots?.find(q => q.b?.gone);
      if (slot && BOT.street(slot.p.x, slot.p.z, 10)) return;
    }
    throw new Error('No free docking point near a street');
  });
  await page.waitForFunction(() => !!LDN.dock);
  await press('KeyE');
  await page.waitForFunction(() => LDN.mode === 'docked' && BOT.shown('.receipt') && LDN.game.docked.in && !LDN.play.rest, null, { timeout: 20000 });
  await press('KeyE');
  await page.waitForFunction(() => LDN.mode === 'ride');
  await check('Dock and hire again', () => !BOT.shown('.receipt'));
  return rows;
}

export async function touch(page) {
  return [['Touch devices see the desktop notice', await page.evaluate(() => /only available on desktop/.test(document.body.innerText) && !window.LDN) ? '' : 'missing notice']];
}

export async function saves(page) {
  const progress = { sight: SIGHTS[0][0], job: JOBS[0].id };
  await page.evaluate(({ sight, job }) => {
    const saved = LDN.ui.saved;
    saved.found.push(sight);
    saved.docks.push('Test');
    saved.album.test = 1;
    saved.medals[job] = 3;
    saved.bells.push(0);
    LDN.ui.save();
  }, progress);
  await page.click('.pick button[aria-label="Night"]');
  await page.click('.pick button[aria-label="Rain"]');
  const reload = async () => {
    await page.reload();
    await page.waitForFunction(() => !!window.LDN, null, { timeout: 40000 });
  };
  await reload();
  const results = await page.evaluate(({ sight, job }) => {
    const saved = LDN.ui.saved;
    return [
      ['Sights and docks', saved.found.includes(sight) && saved.docks.includes('Test')],
      ['Album and medals', saved.album.test && saved.medals[job] === 3],
      ['Bells', LDN.game.bells[0].gone],
      ['Time and weather', saved.clock === 'night' && LDN.sky.key === 'night' && saved.rain === 1 && LDN.sky.wet === 1],
    ];
  }, progress);
  await page.evaluate(sight => localStorage.setItem('barcelona-by-bike', JSON.stringify({ found: [sight], docks: ['Old'], metres: 500, time: 'golden', rain: 0, quality: 'auto', vol: .5, city: 1 })), progress.sight);
  await reload();
  results.push(['First-version saves', await page.evaluate(sight => LDN.ui.saved.found.includes(sight) && !!LDN.ui.saved.album, progress.sight)]);
  return results.map(([name, ok]) => [name, ok ? '' : 'lost after reload']);
}
