export const COLOURS = [
  { name: 'White', swatch: '#f7f5ee', base: [.63, .645, .657], metal: 0, flake: .1, flop: .06 },
  { name: 'Night blue', swatch: '#204476', base: [.006, .021, .068], metal: .55, flake: 1, flop: .5 },
  { name: 'Graphite', swatch: '#494d54', base: [.058, .061, .066], metal: .7, flake: .9, flop: .45 },
  { name: 'Pine green', swatch: '#20604c', base: [.012, .052, .036], metal: .5, flake: .9, flop: .5 },
  { name: 'Ultra Red', swatch: '#cb1827', base: [.41, .009, .017], metal: .49, flake: .82, flop: .53 },
  { name: 'Silver', swatch: '#b5bcc6', base: [.47, .48, .49], metal: .8, flake: .8, flop: .4 },
  { name: 'Tangerine', swatch: '#f0771b', base: [.78, .135, .009], metal: .29, flake: .72, flop: .34 },
];
export const DEFAULT_PAINT = COLOURS.findIndex(c => c.name === 'Ultra Red');
