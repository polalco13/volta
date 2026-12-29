const unknown = ['#c5c8c9', 'No record'];
const buildings = [unknown, ['#efaf47', 'Homes'], ['#53c7cc', 'Homes with shops'], ['#4b79d0', 'Offices'], ['#984786', 'Retail'], ['#bd6b47', 'Industry'], ['#2b956c', 'Public services'], ['#a7b649', 'Agriculture']];
const trees = [['#257c58', 'Plane'], ['#f5893b', 'Hackberry'], ['#9562ca', 'Pagoda tree'], ['#128cb3', 'Tipuana'], ['#d04570', 'Chinaberry'], ['#4831bc', 'Jacaranda'], ['#96b83b', 'Other species']];
const hours = [['#494475', 'Under 3 h'], ['#707db0', '3–6 h'], ['#f0ca80', '6–9 h'], ['#ffab3f', '9–12 h'], ['#ffdf40', '12 h or more']];
const sound = [['#d4ccea', 'Below 50 dB'], ['#b2a1dd', '50–55'], ['#8c71c7', '55–60'], ['#704299', '60–65'], ['#b32c88', '65–70'], ['#601353', '70 dB or more']];
const flood = [['#073d78', 'River · 10 years'], ['#167ebe', 'River · 100 years'], ['#75b8ed', 'River · 500 years'], ['#066d70', 'Sea · 100 years'], ['#16cdbe', 'Sea · 500 years']];
const walk = [['#11396a', 'Up to 5 min'], ['#117aa3', '5–10 min'], ['#48bca5', '10–15 min'], ['#facb65', '15–20 min'], ['#d48153', 'Over 20 min']];
const operators = ['metro', 'fgc', 'rodalies'];
const names = { metro: 'Metro', fgc: 'FGC', rodalies: 'Renfe / Rodalies' };
const day = '30 July 2024';

export const topics = {
  use: ['Building use', 'Main recorded use', 'Catastro · Aug 2026 · Open Data BCN shop census 2024'],
  heat: ['Feels like', 'Outdoor heat', `${day} · Open-Meteo · Estimated, not live`],
  sun: ['Sunlight', 'Direct sunlight', `${day} · Volta buildings & ICGC terrain`],
  noise: ['Noise', 'Outdoor noise', 'Barcelona strategic noise map · 2022 · Open Data BCN'],
  walk: ['Walk to rail', 'Walk to a station', 'TMB · FGC · © OpenStreetMap contributors · 2026'],
  flood: ['Flooding', 'Flood zones', 'SNCZI · © Ministerio para la Transición Ecológica y el Reto Demográfico'],
  trees: ['Street trees', 'Street trees', 'Open Data BCN · Street tree inventory · 2026'],
};

export function bytes(encoded) {
  return Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
}

async function read(base, file) {
  const response = await fetch(`${base}atlas/${file}.json`);
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  const data = await response.json();
  for (const key of ['values', 'hours', 'station']) {
    if (!data[key]) continue;
    const stream = new Blob([bytes(data[key])]).stream().pipeThrough(new DecompressionStream('deflate'));
    const buffer = await new Response(stream).arrayBuffer();
    data[key] = key === 'values' && data.stations ? new Uint16Array(buffer) : new Uint8Array(buffer);
    if (data.nx && data[key].length !== data.nx * data.nz) throw new Error(`Incomplete ${file} layer`);
  }
  return data;
}

export function treeClass(name) {
  const genus = name.split(' ')[0];
  return ({ Platanus: 0, Celtis: 1, Styphnolobium: 2, Tipuana: 3, Melia: 4, Jacaranda: 5 })[genus] ?? trees.length - 1;
}

function walking(data, filter) {
  const modes = filter === 'all' ? operators : [filter];
  const pick = i => {
    let nearest;
    for (const mode of modes) {
      const a = data[mode];
      if (a.station[i] && (!nearest || a.values[i] < data[nearest].values[i])) nearest = mode;
    }
    return nearest;
  };
  const category = i => {
    const op = pick(i);
    return op ? Math.max(0, Math.min(4, Math.ceil(data[op].values[i] * 5 / 405) - 1)) : -1;
  };
  const describe = i => {
    const op = pick(i);
    if (!op) return 'No connected street nearby';
    const a = data[op], m = a.values[i] * 5;
    return `${a.stations[a.station[i] - 1]} · ${names[op]} · ~${m} m (${Math.max(1, Math.ceil(m / 81))} min)`;
  };
  return { legend: walk, category, describe, gates: modes.flatMap(k => data[k].gates), note: 'Red dots mark entrances. Walks follow streets at 4.9 km/h, with estimated links at both ends.' };
}

function theme(key, option, a, data) {
  const values = a.values;
  switch (key) {
    case 'use': return { legend: buildings, note: 'Tap a building. The register gives its main use, not every tenant.' };
    case 'trees': return { legend: trees, inventory: a, note: 'Tap a crown for its Catalan and scientific names. Only registered street trees are shown.' };
    case 'walk': return walking(data, option);
    case 'noise': return {
      legend: sound, category: i => values[i] ? Math.max(0, Math.min(5, Math.floor((values[i] - 45) / 5))) : -1,
      describe: i => values[i] ? `${values[i]} dB · ${option === 'day' ? 'day' : 'night'} average` : 'No outdoor noise sample',
      note: 'Modelled outdoor averages, not live readings. Pale roofs have no indoor measurement.',
    };
    case 'flood': return {
      legend: flood, category: i => values[i] ? 31 - Math.clz32(values[i] & -values[i]) : -1,
      describe: i => flood.filter((_, n) => values[i] & 1 << n).map(q => q[1]).join(' · ') || 'No mapped extent here. Risk is unknown.',
      note: 'Return periods, not forecasts. 100 years means a 1% annual chance. Excludes street flooding from rain. Blank does not mean safe.',
    };
    case 'sun': return {
      legend: hours, category: i => Math.min(4, Math.floor(values[i] / 6)),
      describe: i => `${values[i] / 2} h of potential direct sun`,
      note: 'Clear sky, 4 m samples on streets and roofs, every 30 minutes. Includes building and terrain shadows, not trees.',
    };
    case 'heat': {
      const t = (Number(option) - 8) / 2, [shade, sun] = a.heat[t];
      const color = value => value < 25 ? '#7ec3bd' : value < 30 ? '#fadd9d' : value < 34 ? '#feb973' : value < 37 ? '#f88655' : value < 40 ? '#dc503b' : '#b91d3c';
      return {
        legend: [[color(shade) === color(sun) ? '#f5d6a0' : color(shade), `Shade · ${shade.toFixed(1)} °C`], [color(sun), `Sun · ${sun.toFixed(1)} °C`]],
        category: i => (a.hours[i] >> t) & 1,
        describe: i => a.hours[i] & 1 << t ? `~${sun.toFixed(1)} °C in sun` : `~${shade.toFixed(1)} °C in shade`,
        note: 'Apparent temperature from one weather grid point and local building shadows. No tree shade or street-level wind model.',
      };
    }
  }
}

/** Loads only the selected topic. Each open map shares its sun samples with the heat layer. */
export function atlasLayers(base) {
  const cache = new Map();
  return async (key, option) => {
    const files = key === 'walk' ? option === 'all' ? operators : [option] : [key === 'noise' ? option : key === 'heat' ? 'sun' : key];
    const data = {};
    await Promise.all(files.map(async file => {
      if (!cache.has(file)) cache.set(file, read(base, file).catch(error => { cache.delete(file); throw error; }));
      data[file] = await cache.get(file);
    }));
    const grid = data[files[0]], layer = theme(key, option, grid, data);
    const index = (x, z) => {
      const i = Math.floor((x - grid.x0) / grid.step), j = Math.floor((z - grid.z0) / grid.step);
      return i < 0 || j < 0 || i >= grid.nx || j >= grid.nz ? -1 : j * grid.nx + i;
    };
    return { key, ...layer, grid, index };
  };
}
