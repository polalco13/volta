function rendererType(gl) {
  try {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)?.trim();
    if (/swiftshader|llvmpipe|softpipe|swrast|software|microsoft basic render driver|\bwarp\b|lavapipe/i.test(renderer)) return 'software';
    if (!info || !renderer || /^(?:(?:webkit|mozilla) webgl|webgl(?: 2)?|unknown|masked|generic renderer)$/i.test(renderer)) return 'unknown';
    return 'hardware';
  } catch {
    return 'unknown';
  }
}

const address = 'chrome://settings/system';

export function graphicsGuide(cover, gl) {
  const type = gl && rendererType(gl);
  const warning = type !== 'hardware';
  let title = 'Graphics acceleration in Chrome';
  let reason = 'Let your graphics card draw the city for smoother play.';
  if (!gl) {
    title = 'Volta needs WebGL 2';
    reason = 'Your browser couldn’t start WebGL 2. Turning on graphics acceleration may help.';
  } else if (type === 'unknown') {
    title = 'Check graphics acceleration';
    reason = 'Volta couldn’t tell if your browser is using your graphics card. You can check the setting or play anyway.';
  } else if (type === 'software') {
    title = 'Your browser isn’t using your graphics card';
    reason = 'Volta may run very slowly without graphics acceleration.';
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'graphics';
  dialog.setAttribute('aria-labelledby', 'graphics-title');
  dialog.setAttribute('aria-describedby', 'graphics-reason');
  dialog.innerHTML = `
    <h2 id="graphics-title">${title}</h2>
    <p id="graphics-reason">${reason}</p>
    <ol>
      <li>In a new Chrome tab, paste this in the address bar and press Enter.
        <div><code>${address}</code><button type="button" class="copy">Copy</button></div></li>
      <li>Turn on <strong>Use graphics acceleration when available</strong>.
        <img loading="lazy" src="./cover/chrome-off.webp" width="550" height="48" alt="Chrome System settings with the off switch highlighted on the right."></li>
      <li>Save your work, then click <strong>Relaunch</strong>. Return here and try again.
        <img loading="lazy" src="./cover/chrome-relaunch.webp" width="550" height="48" alt="With the switch on, Relaunch appears to its left."></li>
    </ol>
    <p>If it’s already on, restart your browser and check for graphics driver updates.</p>
    <footer>
      ${warning ? '<button type="button" class="retry">Try again</button>' : ''}
      ${gl ? `<button type="button" class="continue">${warning ? 'Play anyway' : 'Back to Volta'}</button>` : ''}
    </footer>`;
  cover.append(dialog);
  const copy = dialog.querySelector('.copy');
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(address);
      copy.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(dialog.querySelector('code'));
      copy.textContent = 'Copy manually';
    }
  };
  if (warning) dialog.querySelector('.retry').onclick = () => location.reload();
  if (gl) {
    dialog.querySelector('.continue').onclick = () => dialog.close();
    const tip = document.createElement('button');
    tip.className = 'graphics-tip';
    tip.innerHTML = '<span>For smoother play, use graphics acceleration. </span><u>Chrome guide</u>';
    tip.onclick = () => {
      copy.textContent = 'Copy';
      dialog.showModal();
    };
    cover.querySelector('.landmark')?.before(tip);
  } else {
    dialog.closedBy = 'none';
    dialog.oncancel = event => event.preventDefault();
  }
  if (warning) dialog.showModal();
  return dialog;
}

export function guideClosed(dialog) {
  if (dialog.open) return new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));
}
