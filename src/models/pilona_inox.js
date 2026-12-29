// The slim steel bollard between the monument to the castellers and the walls round it. 1 m tall: estimated.
export const meta = { id: 'pilona_inox', name: 'Steel bollard', kind: 'street', about: 'No cars past this line. Towers of people, any time.' };
export function build(k, detail) { const n = detail ? 6 : 18; return { parts: { metal: [k.lathe([[.052, 0], [.052, .88], [.045, .885], [.045, .9], [.052, .905], [.052, .985], [.046, 1], [0, 1.004]], 0xa8adae, n), ...(detail ? [] : [k.lathe([[.085, 0], [.085, .008], [.05, .012]], 0x8d9294, 18)])] } }; }
