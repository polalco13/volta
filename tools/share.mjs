// public/share.jpg, the picture beside a link to the game: the cover without its menu. node tools/share.mjs <address of a built game>
import { open } from './chrome.mjs';
const g = await open('about:blank', { w: 1200, h: 630 }), p = g.p;
await p.route(/\/assets\/app-.*\.js$/, r => r.fulfill({ contentType: 'text/javascript', body: '' }));
await p.goto(process.argv[2]);
await p.waitForSelector('.load.cv .logo');
await p.addStyleTag({ content: '.launch, .foot, .bar2 { display: none !important } .cv .reel { width: 100%; object-position: 62% 50% } .cv .in { padding: 58px 64px !important }' });
await p.evaluate(async () => {
  const video = document.querySelector('.reel'), poster = new Image();
  video.removeAttribute('src');
  video.load();
  poster.src = video.poster;
  await Promise.all([poster.decode(), document.fonts.ready]);
});
await p.screenshot({ path: 'public/share.jpg', type: 'jpeg', quality: 88 }); await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]); process.exit();
