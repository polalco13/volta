import { DurableObject } from 'cloudflare:workers';
import { BYTES, RATE, VERSION, CONVOY, sound, soundConvoy, withoutCars } from '../src/together/wire.js';
import { nameFor } from '../src/together/names.js';
import { unpackLook } from '../src/together/people.js';

/** The most riders in one room, and the most of them from one address: a school or an office shares one. */
export const FULL = 30, SAME_ADDRESS = 16;
const HELLO = 400, ROUND = 60_000, SILENT = 80_000, BURST = 30, PATIENCE = 200;
const digest = async text => new DataView(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

/** One room of one patch of the city. It hears where everybody is and tells all of them, ten times a second and only while somebody moves; in between it sleeps, with the lines still open. Nothing is ever written down: what it must remember while asleep hangs on the lines themselves and goes with them. */
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.news = new Map(); this.timer = null; this.told = 0; this.speed = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'q'));
  }
  /** Everybody with a line, as [line, what is known of them]. Known are slot, address and, once they have said hello, `rider`. */
  lines() { return this.ctx.getWebSockets().map(ws => [ws, ws.deserializeAttachment()]).filter(([, a]) => a); }
  /** Opens a line, or answers 423 if the room is full. */
  async fetch(request) {
    const address = (await digest(this.ctx.id + (request.headers.get('cf-connecting-ip') || ''))).getUint32(0), all = this.lines();
    if (all.length >= FULL) return new Response('full', { status: 423 });
    if (all.filter(([, a]) => a.address === address).length >= SAME_ADDRESS) return new Response('too many from one address', { status: 429 });
    const taken = new Set(all.map(([, a]) => a.slot)); let slot = 0; while (taken.has(slot)) slot++;
    const [page, line] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(line); line.serializeAttachment({ slot, address, since: Date.now() });
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + ROUND);
    return new Response(null, { status: 101, webSocket: page });
  }
  async webSocketMessage(ws, message) {
    const a = ws.deserializeAttachment(); if (!a || !this.calm(ws)) return;
    if (typeof message === 'string') return this.hello(ws, a, message);
    if (a.rider && soundConvoy(new DataView(message))) { const out = new Uint8Array(2 + message.byteLength); out[0] = CONVOY; out[1] = a.slot; out.set(new Uint8Array(message), 2); for (const [other, b] of this.lines()) if (b.rider && b.convoy && other !== ws) try { other.send(out); } catch {} return; }
    if (!a.rider || message.byteLength !== BYTES || !sound(new DataView(message), 0)) return this.end(ws, 1008, 'not understood');
    this.news.set(a.slot, message); this.timer ??= setTimeout(() => this.tell(), Math.max(5, this.told + 1000 / RATE - Date.now()));
  }
  /** A line may send 30 messages at once and 21 a second: ten of its own and, in a chase, five of the police cars; what is above that is left out, and who goes on and on is shown the door. */
  calm(ws) {
    const now = Date.now(), s = this.speed.get(ws) || { left: BURST, at: now, over: 0 }; s.left = Math.min(BURST, s.left + (now - s.at) * .021); s.at = now; this.speed.set(ws, s);
    if (s.left >= 1) { s.left--; s.over = Math.max(0, s.over - .5); return true; } if (++s.over > PATIENCE) this.end(ws, 1008, 'too fast'); return false;
  }
  /** The first words: { v, key, name, look, cars?, convoy? }, and again when somebody changes clothes. The key stays here; others get a number made of it, by which they know a rider in two rooms at once and which nobody else can take. */
  async hello(ws, a, text) {
    let h; try { h = text.length <= HELLO && JSON.parse(text); } catch {} if (!h || h.v !== VERSION || typeof h.key !== 'string' || h.key.length < 16) return this.end(ws, 1008, 'not understood');
    const id = a.rider?.id ?? (await digest(h.key)).getUint32(0), was = a.rider?.name, name = was && String(h.name) === was ? was : nameFor(h.name);
    const rider = { slot: a.slot, id, name, look: unpackLook(h.look) ? h.look : 'AAAA' }, fresh = !a.rider;
    for (const [other, b] of this.lines()) if (fresh && b.rider?.id === id && other !== ws) this.end(other, 4000, 'here again');
    const cars = h.cars === true, convoy = h.convoy === true;
    ws.serializeAttachment({ ...a, rider, cars, convoy }); if (fresh) ws.send(JSON.stringify({ you: a.slot, cars, convoy, now: Date.now(), name, all: this.lines().filter(([o, b]) => o !== ws && b.rider).map(([, b]) => b.rider) }));
    this.shout(JSON.stringify({ in: rider }), ws);
  }
  /** A batch starts with 1 and the count, then a slot and 18 bytes per player. Older pages share one copy with drivers hidden. */
  tell() {
    this.timer = null; this.told = Date.now(); if (!this.news.size) return; const out = new Uint8Array(2 + this.news.size * (1 + BYTES)); out[0] = 1; out[1] = this.news.size; let at = 2;
    for (const [slot, bytes] of this.news) { out[at] = slot; out.set(new Uint8Array(bytes), at + 1); at += 1 + BYTES; } this.news.clear(); this.shout(out);
  }
  shout(what, but) {
    const riders = this.lines().filter(([, a]) => a.rider);
    const batch = typeof what !== 'string';
    if (batch && riders.length < 2) return;
    const legacy = batch ? withoutCars(what, 3) : what;
    for (const [ws, a] of riders) if (ws !== but) try { ws.send(a.cars ? what : legacy); } catch {}
  }
  end(ws, code, why) { this.gone(ws); try { ws.close(code, why); } catch {} }
  /** Tells the others, once. */
  gone(ws) { const a = ws.deserializeAttachment(); this.speed.delete(ws); if (!a) return; ws.serializeAttachment(null); this.news.delete(a.slot); if (a.rider) this.shout(JSON.stringify({ out: a.slot }), ws); }
  webSocketClose(ws, code) { this.gone(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch {} }
  webSocketError(ws) { this.gone(ws); }
  /** Once a minute: lines that no longer answer, or that never said hello, are closed. */
  async alarm() {
    const now = Date.now(); for (const [ws, a] of this.lines()) { const heard = Math.max(a.since, this.speed.get(ws)?.at || 0, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) || 0)); if (now - heard > SILENT || !a.rider && now - a.since > 20_000) this.end(ws, 1001, 'silent'); }
    if (this.lines().length) await this.ctx.storage.setAlarm(now + ROUND); else await this.ctx.storage.deleteAll();
  }
}
