// The gates of the rides at the Tibidabo amusement park: the light part. The rest (rides.js) comes when the park stands there in detail, some 200 m away.
export function tibidabo(foot, world) {
  const park = world.marks.find(m => m.id === 'tibidabo_parc'); let rides = null, asked = false;
  if (!park) return;
  // asked for its state each time the park is drawn; until the rides are loaded it turns by itself (idle() in the model)
  park.state = () => {
    if (!rides && !asked && park.near?.visible) { asked = true; import('./rides.js').then(m => { rides = new m.Rides(foot, park); }).catch(e => { console.error('Tibidabo', e); }); }
    return rides?.state();
  };
  foot.before.add(() => rides?.step());
  foot.more.push({ landing: p => rides?.landing(p) || '', hint: () => rides?.hint() || '', key: k => rides?.key(k) || false });
}
