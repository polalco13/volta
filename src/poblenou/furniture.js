const iron = 0x293034, ash = 0xd8ae7b, oak = 0xb27849, white = 0xf3ece0;

export function chair(k, x, z, yaw, fabric = 0x364748, desk = true) {
  k.at(x, z, yaw, () => {
    k.shade(0, 0, 1, .95);
    if (desk) {
      k.box(0, .23, 0, .07, .35, .07, iron, 'drum');
      for (let i = 0; i < 5; i++) k.at(0, 0, i * Math.PI * .4, () => {
        k.box(0, .09, .125, .035, .04, .26, iron);
        k.box(0, .046, .245, .055, .074, .076, iron, 'drum');
      });
    }
    for (const side of [-1, 1]) {
      if (desk) {
        k.box(side * .25, .53, 0, .025, .24, .04, iron);
        k.box(side * .25, .65, 0, .06, .04, .24, iron, 'pad');
      } else for (const end of [-1, 1]) k.box(side * .18, .2, end * .17, .032, .4, .032, iron);
      k.box(side * .16, .55, .204, .035, .3, .035, iron);
    }
    k.box(0, .426, 0, .474, .084, .45, fabric, 'pad');
    k.box(0, .783, .21, .46, desk ? .45 : .29, .074, fabric, 'pad');
    k.block(0, .03, .4, .39, .87);
    k.seat(0, 0, .46, 'chair');
  });
}

export function couch(k, x, z, yaw, width, fabric, accent) {
  k.at(x, z, yaw, () => {
    const n = Math.max(1, Math.round(width / .89)), bay = (width - .32) / n;
    k.shade(0, 0, width * 1.65, 1.7);
    k.box(0, .21, 0, width, .29, .88, fabric, 'pad');
    for (const side of [-1, 1]) {
      k.box(side * (width/2 - .09), .45, 0, .18, .45, .89, fabric, 'pad');
      for (const end of [-1, 1]) k.box(side * (width/2 - .16), .07, end * .31, .06, .14, .06, oak);
    }
    for (let i = 0; i < n; i++) {
      const a = (i - (n-1)/2) * bay;
      k.box(a, .372, -.09, bay - .012, .16, .72, fabric, 'pad');
      k.box(a, .641, .314, bay - .014, .58, .25, fabric, 'pad');
      k.seat(a, -.04, .445, 'sofa');
    }
    if (width > 1.45) k.box(.41 * width - .17, .635, .108, .39, .405, .158, accent, 'pad', .14, .22);
    k.block(0, 0, width, .84, .92);
  });
}

export function plant(k, x, z, height = 1.6) {
  const r = Math.min(.38, height * .14);
  k.shade(x, z, r * 4.8, r * 4.8);
  k.box(x, r, z, 2*r, 2*r, 2*r, 0xb4613e, 'drum');
  k.box(x, r*2, z, 2.12*r, .064, 2.12*r, 0xd58359, 'drum');
  k.box(x, r*2+.032, z, 1.87*r, .03, 1.87*r, 0x48342c, 'drum');
  k.box(x, height*.45, z, .065, height*.86, .065, 0x78553b, 'drum');
  for (let i=0; i<17; i++) k.at(x, z, i * 2.4, () => {
    const w = height * (.08 + .11 * (1-i/17));
    k.box(w, height*(.46 + .027*i), 0, w*2.7, w*.5, w, [0x356645, 0x528453, 0x719f51][i%3], 'leaf', 0, .25 + (i%5)*.16);
  });
  k.block(x, z, r*1.9, r*1.9, height);
}

function monitor(k, accent, style) {
  if (style===1 || style===3) {
    const metal = style===1 ? 0xaaaeb1 : 0x454d52;
    k.box(0,.801,.19,.391,.019,.26,metal,'pad');
    k.box(0,.812,.15,.348,.005,.111,iron);
    k.box(0,.812,.256,.113,.005,.058,0x93989b);
    k.at(0,.039,Math.PI/2,()=>{
      k.box(0,.931,0,.018,.266,.39,metal,'box',0,.17);
      k.box(.011,.931,0,.006,.234,.358,style===1?0x344c65:0xc2ccce,'box',0,.17);
      for (let i=0;i<5;i++) k.box(.025-i*.005,.869+i*.03,0,.005,.011,.11+i*.031,i%2?accent:white,'light',0,.17);
    });
    return;
  }
  k.box(0, .8, 0, .26, .025, .18, iron);
  k.box(0, .965, -.01, .04, .34, .045, iron);
  k.box(0, 1.116, 0, .61, .361, .037, iron, 'pad');
  k.box(0, 1.12, .02, .573, .321, .006, style===2?0xd9e3ea:0x203545, 'light');
  for (let i=0; i<6; i++) {
    const w = [.39,.16,.29,.26,.38,.2][i];
    if (style===2) k.box(-.192+i*.075,1+w*.29,.025,.054,w*.58,.005,i%2?0x306991:0x4ca993,'light');
    else if (style!==4) k.box(-.225+w/2, 1.23-i*.04, .025, w, .011, .005, i%3 ? 0x95c6d3 : accent, 'light');
  }
  k.box(0, .8, .34, .39, .024, .128, iron, 'pad');
  k.box(.27, .808, .346, .066, .033, .1, iron, 'pad');
}

export function table(k, rect, type = 'work', accent = 0xe9a635, seating = chair) {
  const [x,z,w,d] = rect, width = Math.max(w,d), depth = Math.min(w,d);
  const work = type === 'work' || type === 'desk' || type === 'hotdesk', meeting = type === 'meeting';
  const sides = type === 'counter' || type === 'desk' ? [-1] : [-1,1];
  k.at(x+w/2, z+d/2, w < d ? Math.PI/2 : 0, () => {
    k.shade(0, 0, width*1.5, depth*2.1);
    k.box(0, .74, 0, width, .08, depth, meeting ? oak : ash, 'furniture');
    for (const side of [-1,1]) for (const end of [-1,1]) k.box(side*(width/2-.13), .357, end*(depth/2-.115), .062, .715, .062, iron);
    k.block(0, 0, width, depth, .78);
    const count = Math.max(1, Math.round(width / (work ? 1.36 : 1.05)));
    for (let i=0; i<count; i++) for (const side of sides) {
      const a = width*((i+.5)/count-.5), yaw = side > 0 ? 0 : Math.PI;
      seating(k, a, side * (depth/2 + .33), yaw, work ? iron : accent, work);
      const style = type==='hotdesk' ? (Math.round(x*11+z*13)+i*3+side)%6 : 0;
      if (work && style!==5) k.at(a, type === 'desk' ? .19 : side*.12, yaw, () => monitor(k,accent,style));
      if (width > 1.8 && side > 0) {
        k.box(a-.43, .838, depth*.27, .088, .112, .088, i%2 ? white : accent, 'drum');
        k.box(a-.43, .895, depth*.27, .067, .002, .067, 0x532c15, 'drum');
      }
    }
    if (meeting) k.box(0, .79, 0, .34, .016, .25, white, 'pad', .2);
  });
}

export function counter(k, x, z, width, depth, accent, text) {
  k.shade(x, z, width*1.52, depth*2);
  k.box(x, .515, z, width, 1.03, depth, oak, 'furniture');
  k.box(x, 1.066, z, width+.06, .072, depth+.06, accent);
  k.box(x, .08, z, width+.02, .09, depth+.02, accent);
  for (let a = .045; a < width; a += .095) k.box(x-width/2+a, .58, z+depth/2, .049, .91, .04, ash);
  if (text) k.sign(text, x, .61, z+depth/2+.03, Math.min(1.7,width*.82), .35);
  k.block(x, z, width, depth, 1.1);
}

export function espresso(k, x, z) {
  k.box(x, 1.35, z, .77, .485, .44, iron, 'pad');
  k.box(x, 1.368, z+.21, .71, .3, .08, 0xb6b8b2);
  for (const i of [-1,0,1]) {
    k.box(x+i*.21, 1.32, z+.28, .04, .04, .18, iron);
    for (let j=0; j<4; j++) k.box(x+i*.21, 1.61+j*.045, z, .09, .076, .09, white, 'drum');
  }
}

export function podcast(k, x, z) {
  k.at(x, z, 0, () => {
    k.box(0, .41, 0, 1.21, .058, 1.21, 0x444243, 'drum');
    k.box(0, .19, 0, .22, .39, .22, iron, 'drum');
    k.block(0, 0, 1, 1, .46);
    for (const side of [-1,1]) for (const end of [-1,1]) {
      couch(k, side*1.5, end*.89, -side*Math.PI/2 - side*end*.35, 1.06, 0x54746c, ash);
      k.box(side*1.02, .59, end*.89, .027, 1.18, .027, iron, 'drum');
      k.box(side*.99, 1.12, end*.89, .28, .11, .11, iron, 'pad');
    }
    k.box(0, 2.78, 0, 1.55, .24, 1.55, iron, 'drum');
    k.box(0, 2.652, 0, 1.4, .02, 1.4, 0xfff6e2, 'light');
  });
}

export function games(k, [x,z,w,d], ping) {
  k.at(x+w/2, z+d/2, 0, () => {
    const a = Math.min(w-.17, ping ? 1.52 : .82), b = Math.min(d-.16, ping ? 2.74 : 1.5);
    k.block(0, 0, a, b, 1);
    k.box(0, .73, 0, a, .065, b, ping ? 0x28726f : 0x528348, 'furniture');
    for (const side of [-1,1]) {
      for (const end of [-1,1]) k.box(side*(a/2-.11), .35, end*(b/2-.11), .065, .7, .065, iron);
      k.box(side*a/2, ping ? .765 : .8, 0, .035, ping ? .01 : .17, b, ping ? white : ash);
    }
    if (ping) {
      k.box(0, .85, 0, a+.18, .17, .015, iron);
      k.box(0, .94, 0, a+.18, .02, .02, white);
      k.box(0, .766, 0, .02, .01, b, white);
      k.box(.37, .783, .62, .18, .03, .19, 0xb33430, 'drum');
      k.box(.37, .783, .78, .05, .033, .14, ash);
    } else for (let i=0; i<6; i++) {
      k.box(0, .87, -.56+i*.22, a+.37, .02, .02, iron);
      for (const j of [-1,0,1]) k.box(j*.21, .86, -.56+i*.22, .06, .17, .06, i%2 ? 0xb33629 : 0x344c8a);
    }
  });
}
