import sharp from 'sharp';

const blue = '#122853', white = '#f8fafc', red = '#ee152d';
const windows = [
  'M54 1830 Q370 845 1580 1000 L1220 1530 Q1155 1620 810 1765 L480 1900 L53 1900 Z',
  'M1040 2115 Q1345 1830 1660 1160 Q1680 1128 1750 1128 L2420 1138 Q2480 1140 2480 1210 L2460 2030 Q2460 2090 2405 2090 L1085 2140 Q1025 2142 1040 2115 Z',
  'M2670 1210 Q2670 1168 2720 1170 L3550 1190 Q3615 1192 3615 1250 L3615 1800 Q3615 1860 3540 1864 L2730 1908 Q2670 1912 2670 1860 Z',
  'M3820 1250 Q3820 1190 3890 1204 L4210 1260 Q4290 1270 4260 1340 L4070 1750 Q4055 1810 3990 1814 L3885 1820 Q3820 1828 3820 1764 Z',
  'M330 2070 L697 2010 Q755 2000 732 2090 L705 2200 Q697 2248 635 2250 L420 2220 Z',
];

function side(mirror) {
  const text = (x, y, w, h, word, color) => `<text transform="translate(${x + (mirror ? w : 0)} ${y}) scale(${mirror ? -1 : 1} 1)" font-family="Arial,sans-serif" font-size="${h}" font-weight="bold" fill="${color}">${word}</text>`;
  const door = 'M735 2080 Q1400 1020 1670 1030 L2555 1060 L2545 2480 Q2540 2560 2445 2560 L1350 2580 Q930 2530 735 2080 Z M2610 1105 L3710 1130 L3720 2460 Q3720 2540 3650 2540 L2670 2550 Q2600 2550 2600 2480 Z';
  const seams = `${door} M3790 1050 L3800 1900 L4000 2560 M4410 945 Q4700 1180 4690 1680 L4810 2210 M4555 1940 L4515 1370 Q4510 1280 4590 1250 L5100 1220 M1540 2650 L1530 2780 M1000 2480 L5550 2480`;
  return `<rect width="6600" height="3300" fill="${white}"/>
    <path d="M0 400 H2070 Q1600 1190 790 1850 L735 2070 L1080 2515 L0 2515 Z M2550 1975 L6500 1600 V2650 L2680 2550 Z" fill="${blue}"/>
    <path d="M2530 1975 L2620 1967 L2805 2554 L2705 2554 Z M4780 440 L4920 430 L5150 1520 L5040 1495 Z" fill="${red}"/>
    <path d="M4870 360 H6600 V1510 H5230 Q5110 1510 5090 1410 Z" fill="${blue}"/>
    ${text(2840, 2225, 1510, 167, 'mossos d’esquadra', white)}
    ${[0, 1, 2, 3].map(i => `<rect x="${2850 + i * 292}" y="2300" width="155" height="155" fill="${red}"/>`).join('')}
    ${text(1560, 2330, 715, 76, 'Generalitat de Catalunya', '#18222c')}
    ${text(1560, 2420, 715, 64, 'Departament d’Interior', '#18222c')}
    <g transform="translate(${mirror ? 2310 : 1380} 2245)"><rect width="144" height="193" rx="25" fill="#be1320"/>${[1, 2, 3, 4].map(i => `<path d="M${i * 31 - 7} 11 v171" stroke="white" stroke-width="10"/>`).join('')}</g>
    <g fill="none"><path d="${door}" stroke="#283744" stroke-width="12" opacity=".8"/>
    <path d="${seams}" stroke="#142536" stroke-width="5" opacity=".57"/>
    <path transform="translate(13 10)" d="${seams}" stroke="#b4bfc6" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 45"/>
    <path d="M3650 2030 L4720 1960" stroke="#09101a" stroke-width="46"/>
    <path d="M3650 2020 L4720 1950" stroke="#aeb8bf" stroke-width="16"/>
    <path d="M2770 2590 L4300 2620 M2730 1010 L4140 1040" stroke="#78828c" stroke-width="16"/>
    <circle cx="4460" cy="1590" r="97" stroke="#727b80" stroke-width="7"/>
    <circle cx="4460" cy="1590" r="83" fill="#9da4ac" stroke="#475159" stroke-width="7"/></g>
    <rect x="3060" y="1065" width="144" height="69" rx="11" fill="${red}"/>
    ${windows.map(d => `<path d="${d}" stroke="#65727e" stroke-width="90"/><path d="${d}" stroke="#090e14" stroke-width="69"/>`).join('')}
    <g stroke="#171f2d" stroke-width="19"><path d="M2300 1150 L2290 2095 M3330 1198 V1880 M2680 1688 H3610"/></g>`;
}

export async function livery() {
  const mask = windows.map(d => `<path d="${d}" fill="black"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 6600 6600"><defs><mask id="glass"><rect width="6600" height="3300" fill="white"/>${mask}</mask></defs><g mask="url(#glass)">${side(false)}</g><g transform="translate(0 3300)" mask="url(#glass)">${side(true)}</g></svg>`;
  return sharp(Buffer.from(svg)).png({ palette: true, colours: 160, dither: 0 }).toBuffer();
}

export async function markings() {
  const label = `<rect width="1024" height="512" fill="${blue}"/><text x="512" y="390" font-family="Arial,sans-serif" font-style="italic" font-weight="bold" font-size="224" text-anchor="middle" fill="white">EC-NSI</text>`;
  const stripes = Array.from({ length: 4 }, (_, i) => `<path d="M${286 + i * 118} 50 h59 v116 h-59z" fill="#dd1a28"/>`).join('');
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" viewBox="0 0 1024 512">${label}<path d="M286 50 h412 v116 h-412z" fill="#ffcb15"/>${stripes}</svg>`)).png({ palette: true }).toBuffer();
}
