const CSS = `.load.cv.hold { pointer-events: auto; -webkit-text-size-adjust: 100% } .hold .in { overflow: auto; padding: 24px max(24px, env(safe-area-inset-right)) calc(24px + env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left)) }
.hold h2 { font-size: 24px; line-height: 1.25; font-weight: 700; margin: auto 0 0 } .hold h2 + p { margin: 6px 0 0; font-size: 17px; line-height: 1.4; max-width: 30em }
.hold button { flex: none; box-sizing: border-box; font: 700 18px/1 var(--font-sans); width: 100%; max-width: 420px; min-height: 54px; margin: 20px 0 0; border: 0; border-radius: 6px; background: #fff; color: #141b2e } .hold button:active { background: #dfe3ee }
.hold output { font-size: 17px; font-weight: 600; margin-top: 12px; word-break: break-all; -webkit-user-select: text; user-select: text } .hold output:empty { display: none }
@media (orientation: portrait) { .hold .reel { height: 72%; mask-image: linear-gradient(#000 65%, transparent) } .hold .in { text-align: center } }`;
const HTML = `<h2>Volta is only available on desktop</h2><p>Copy the link and open it on a laptop or a desktop computer to play.</p><button type="button" data-copy>Copy the link</button><output></output>`;
/** Turns the cover into this page on any device whose main pointer is a finger, phone or tablet, then stops the start-up it sits in, so the game itself is never fetched there. Phones run out of memory before the city stands (docs/MEMORY.md#phones). vite.config.js puts it in the start-up of the build; src/main.js says the same when the game runs from its source. */
export const HOLD = `if (matchMedia('(pointer: coarse)').matches) {
    document.head.append(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(CSS)} }));
    const m = document.querySelector('.load.cv'), link = location.origin + location.pathname; m.classList.add('hold'); for (const o of m.querySelectorAll('.launch, .foot, .bar2, .setup')) o.remove(); m.querySelector('.in').insertAdjacentHTML('beforeend', ${JSON.stringify(HTML)}); const b = m.querySelector('[data-copy]');
    b.onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(link); } catch { const t = Object.assign(document.createElement('textarea'), { value: link, readOnly: true }); m.append(t); t.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } t.remove(); }
      b.textContent = ok ? 'Copied' : 'Copy the link'; m.querySelector('output').textContent = ok ? '' : link; if (ok) setTimeout(() => { b.textContent = 'Copy the link'; }, 2500); };
    return; }`;
