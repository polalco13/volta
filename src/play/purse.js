// Pocket money: €25 a day for whatever she buys by hand. The beach vendors and the shops draw on the same purse. The hire of the bike is another bill.
import { now } from '../transit/clock.js';

const DAILY = 25;
export const cents = v => Math.round(v * 100) / 100;
export const price = v => '€' + (Number.isInteger(v) ? v : v.toFixed(2));

/** Saved under its first name, `beach`, so that nobody gets a second allowance on the day the shops open. */
export function purse(ui) {
  if (ui.purse) return { euros: ui.purse.money }; // a town in which one earns has its own: src/vila/purse.js
  const saved = ui.saved.play, day = now().day;
  if (saved.beach?.day !== day) saved.beach = { day, euros: DAILY };
  return saved.beach;
}
export function pay(ui, euros) {
  if (ui.purse) return ui.purse.money >= euros && (ui.purse.change(-euros), true);
  const p = purse(ui);
  if (p.euros < euros) return false;
  p.euros = cents(p.euros - euros);
  ui.save();
  return true;
}
