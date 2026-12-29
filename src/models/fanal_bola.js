// The globe on an arm that lights the arcades of Plaça de Sant Joan: seen on a photograph of the Cadastre, its post and its height (4.6 m) estimated.
export const meta = { id: 'fanal_bola', name: 'Globe lamp', kind: 'street', about: 'White above, grey below, and full of moths.' };
export function build(k, detail) {
  const { lathe, rod } = k, far = !!detail, G = 0x6f7678, n = far ? 6 : 16, paint = [lathe([[.09, 0], [.09, .9], [.075, .94], [.05, .98], [.042, 4.45], [0, 4.47]], G, n), far ? rod([0, 4.3, 0], [0, 4.4, -.62], .02, G, .02, 3) : k.tube([[0, 4.05, 0], [0, 4.3, -.12], [0, 4.4, -.4], [0, 4.4, -.6]], .022, G, 12, 7), lathe([[0, 4.2], [.12, 4.23], [.19, 4.32], [.21, 4.41], [.215, 4.43]], G, n, 0, 0, -.72)];
  return { parts: { paint, glow: [lathe([[.21, 4.43], [.19, 4.53], [.12, 4.61], [0, 4.64]], 0xfdeccb, n, 0, 0, -.72)] } };
}
