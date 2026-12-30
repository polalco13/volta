async function index(folder) {
  const response = await fetch(`./data/radio/${folder}/index.json`);
  if (!response.ok) throw new Error(`Radio: ${folder} index returned ${response.status}`);
  return response.json();
}

export async function catalog() {
  const [music, talk] = await Promise.all([index('music'), index('talk')]);
  talk.itnig = { file: 'itnig.mp3', title: 'La Tertulia · Bernat y Jordi', seconds: 300 };
  const ads = Object.keys(talk).filter(id => id.startsWith('ad-')).map(id => ({ ...talk[id], ad: true }));
  const station = (fm, name, theme, ...order) => ({
    fm, name, theme,
    tracks: order.map(id => id === 'ad' ? { ad: true } : music[id] || talk[id]),
  });
  const stations = [
    station(88.5, 'Ràdio Brisa', 'Disco & boogie', 'roller-fever', 'dj-brisa', 'born-to-boogie'),
    station(91.3, 'Ràdio Ciutat', 'Local news',
      'ciutat-gracia', 'ciutat-boira', 'ad', 'ciutat-rondes', 'ciutat-tren', 'ad', 'ciutat-ebre', 'ciutat-mercat'),
    station(93.8, 'Palau Clàssic', 'Classical piano', 'dj-palau', 'bach4', 'bach5', 'bach6'),
    station(96.2, 'Nit Elèctrica', 'Synth pop', 'night-driving', 'dj-nit', 'dancing', 'ad'),
    station(98.4, 'Itnig Podcast', 'Startups · ES', 'itnig'),
    station(100.8, 'Gol 90', 'Barça vs Madrid',
      'gol-inici', 'gol-contra', 'gol-empat', 'ad', 'gol-fora-de-joc', 'gol-penal', 'gol-final'),
    station(104.7, 'Moll Vell', 'Jazz & bossa', '1-jazz', 'dj-moll', 'oriental-bossa', 'ad'),
    station(107.1, 'Garatge', 'Punk & grunge', 'punk', 'dj-garatge', 'grunge', 'ad'),
  ];
  return { stations, ads };
}
