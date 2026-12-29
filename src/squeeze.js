// Pictures that never change take a quarter of their room on the graphics card once they are packed (BC7, 16 dots in 16 bytes). The card packs them itself while the game loads: nothing more to download, nothing to unpack. See docs/MEMORY.md
import * as THREE from 'three';

const PACK = /* glsl */`
precision highp float; precision highp int; precision highp sampler2DArray;
uniform highp sampler2D tOne; uniform highp sampler2DArray tMany; uniform int level, layer; uniform ivec2 size, origin; uniform bool srgb, many; out uvec4 bits;
const float W[16] = float[16](0., 4., 9., 13., 17., 21., 26., 30., 34., 38., 43., 47., 51., 55., 60., 64.);
vec4 dots[16]; int pick[16];
vec4 look(ivec2 p) { p = min(p, size - 1); vec4 c = many ? texelFetch(tMany, ivec3(p, layer), level) : texelFetch(tOne, p, level); if (srgb) c.rgb = mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, c.rgb)); return floor(c * 255. + .5); }
/** The nearest colour that seven bits and one shared last bit can say. */
vec4 near(vec4 e, bool solid) { vec4 a = clamp(floor(e * .5 + .5), 0., 127.) * 2., b = clamp(floor((e - 1.) * .5 + .5), 0., 127.) * 2. + 1.; vec4 p = a - e, q = b - e; return solid || dot(q, q) < dot(p, p) ? b : a; }
float fit(vec4 u, vec4 v) { vec4 d = v - u; float n = dot(d, d), sum = 0.; for (int i = 0; i < 16; i++) { int k = n < .5 ? 0 : clamp(int(dot(dots[i] - u, d) / n * 15. + .5), 0, 15); pick[i] = k; vec4 e = floor((u * (64. - W[k]) + v * W[k] + 32.) / 64.) - dots[i]; sum += dot(e, e); } return sum; }
void main() {
  ivec2 at = (ivec2(gl_FragCoord.xy) + origin) * 4; vec4 mean = vec4(0.), lo = vec4(255.); for (int i = 0; i < 16; i++) { dots[i] = look(at + ivec2(i & 3, i >> 2)); mean += dots[i] / 16.; lo = min(lo, dots[i]); } bool solid = lo.a > 254.5;
  mat4 C = mat4(0.); for (int i = 0; i < 16; i++) { vec4 d = dots[i] - mean; C += outerProduct(d, d); } vec4 way = C[0]; for (int i = 1; i < 4; i++) if (C[i][i] > dot(way, way) / max(length(way), 1e-6)) way = C[i]; if (dot(way, way) < 1e-6) way = vec4(1.); way = normalize(way); for (int i = 0; i < 6; i++) { vec4 w = C * way; if (dot(w, w) < 1e-6) break; way = normalize(w); }
  float a = 1e9, b = -1e9; for (int i = 0; i < 16; i++) { float t = dot(dots[i] - mean, way); a = min(a, t); b = max(b, t); } vec4 u = near(clamp(mean + way * a, 0., 255.), solid), v = near(clamp(mean + way * b, 0., 255.), solid); float off = fit(u, v);
  for (int turn = 0; turn < 2 && off > 0.; turn++) { float p = 0., q = 0., r = 0.; vec4 x = vec4(0.), y = vec4(0.); for (int i = 0; i < 16; i++) { float w = W[pick[i]] / 64.; p += (1. - w) * (1. - w); q += (1. - w) * w; r += w * w; x += (1. - w) * dots[i]; y += w * dots[i]; } float det = p * r - q * q; if (det < 1e-4) break;
    vec4 u1 = near(clamp((x * r - y * q) / det, 0., 255.), solid), v1 = near(clamp((y * p - x * q) / det, 0., 255.), solid); float now = fit(u1, v1); if (now < off) { off = now; u = u1; v = v1; } else break; }
  fit(u, v); if (pick[0] > 7) { vec4 t = u; u = v; v = t; for (int i = 0; i < 16; i++) pick[i] = 15 - pick[i]; }
  uvec4 U = uvec4(u + .5), V = uvec4(v + .5), A = U >> 1u, B = V >> 1u; uint lows = 0u, highs = 0u; for (int i = 1; i < 8; i++) lows |= uint(pick[i]) << uint(i * 4); for (int i = 0; i < 8; i++) highs |= uint(pick[i + 8]) << uint(i * 4);
  bits = uvec4(64u | A.r << 7u | B.r << 14u | A.g << 21u | B.g << 28u, B.g >> 4u | A.b << 3u | B.b << 10u | A.a << 17u | B.a << 24u | (U.r & 1u) << 31u, (V.r & 1u) | uint(pick[0]) << 1u | lows, highs);
}`;

let press = null;
/** The machine: one shader, one sheet of whole numbers it writes to. */
function machine() {
  if (press) return press; const u = { tOne: { value: null }, tMany: { value: null }, level: { value: 0 }, layer: { value: 0 }, size: { value: new THREE.Vector2() }, origin: { value: new THREE.Vector2() }, srgb: { value: false }, many: { value: false } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.RawShaderMaterial({ name: 'squeeze', glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: PACK })); mesh.frustumCulled = false; const scene = new THREE.Scene(); scene.add(mesh);
  const none = new THREE.DataTexture(new Uint8Array(4), 1, 1), some = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); none.needsUpdate = some.needsUpdate = true; return press = { u, scene, none, some, camera: new THREE.Camera(), rt: new THREE.WebGLRenderTarget(1024, 1024, { format: THREE.RGBAIntegerFormat, type: THREE.UnsignedIntType, internalFormat: 'RGBA32UI', depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }) };
}
/** What three.js calls the ways of repeating and smoothing, in the numbers of WebGL. */
const WORDS = { [THREE.RepeatWrapping]: 10497, [THREE.ClampToEdgeWrapping]: 33071, [THREE.MirroredRepeatWrapping]: 33648, [THREE.NearestFilter]: 9728, [THREE.NearestMipmapNearestFilter]: 9984, [THREE.NearestMipmapLinearFilter]: 9986, [THREE.LinearFilter]: 9729, [THREE.LinearMipmapNearestFilter]: 9985, [THREE.LinearMipmapLinearFilter]: 9987 };
const sizeOf = t => t.userData.size || [t.image?.width || 0, t.image?.height || 0];
const BYTES_PER_BLOCK = 16, BYTES_PER_STEP = 1 << 20, READS_PER_STEP = 6;
/** Packs one picture that is on the graphics card already and puts it in the old one's place. Returns the bytes saved, or 0: where the card does not know the format (phones), it does nothing. */
function* squeeze(renderer, texture) {
  const gl = renderer.getContext(), ext = gl.getExtension('EXT_texture_compression_bptc'), P = renderer.properties.get(texture), old = P.__webglTexture; if (!ext || !old) return 0;
  const many = !!texture.isDataArrayTexture || !!texture.isCompressedArrayTexture, kind = many ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, [w, h] = sizeOf(texture), d = many ? texture.image.depth : 1, srgb = texture.colorSpace === THREE.SRGBColorSpace; if (w % 4 || h % 4) { console.warn(`squeeze: ${texture.name || 'a picture'} of ${w} x ${h} dots does not divide by four and stays as it is`); return 0; }
  const mips = texture.generateMipmaps || texture.mipmaps?.length > 1, levels = mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, format = srgb ? ext.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : ext.COMPRESSED_RGBA_BPTC_UNORM_EXT, M = machine(), { u } = M, S = renderer.state;
  const neu = gl.createTexture(), way = gl.createBuffer(); S.bindTexture(kind, neu); const keep = [[gl.TEXTURE_WRAP_S, WORDS[texture.wrapS]], [gl.TEXTURE_WRAP_T, WORDS[texture.wrapT]], [gl.TEXTURE_MIN_FILTER, WORDS[texture.minFilter]], [gl.TEXTURE_MAG_FILTER, WORDS[texture.magFilter]]], fine = gl.getExtension('EXT_texture_filter_anisotropic'); if (fine) keep.push([fine.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(texture.anisotropy, renderer.capabilities.getMaxAnisotropy())]); /* asking the card how the old one was set would wait for everything it still has to do */
  if (many) gl.texStorage3D(kind, levels, format, w, h, d); else gl.texStorage2D(kind, levels, format, w, h); for (const [k, v] of keep) gl.texParameteri(kind, k, v);
  let used = 0, reads = 0;
  for (let l = 0; l < levels; l++) for (let q = 0; q < d; q++) {
    const W = Math.max(1, w >> l), H = Math.max(1, h >> l), X = Math.ceil(W / 4), Y = Math.ceil(H / 4);
    for (let x = 0; x < X; x += M.rt.width) {
      const n = Math.min(M.rt.width, X - x), rowBytes = n * BYTES_PER_BLOCK, rows = Math.min(M.rt.height, Math.floor(BYTES_PER_STEP / rowBytes));
      for (let y = 0; y < Y; y += rows) {
        const m = Math.min(rows, Y - y), bytes = rowBytes * m;
        if (used + bytes > BYTES_PER_STEP || reads === READS_PER_STEP) { yield; used = reads = 0; }
        used += bytes; reads++;
        const was = renderer.getRenderTarget(), auto = renderer.autoClear; u.tOne.value = many ? M.none : texture; u.tMany.value = many ? texture : M.some; u.many.value = many; u.srgb.value = srgb; u.level.value = l; u.layer.value = q; u.size.value.set(W, H); u.origin.value.set(x, y);
        M.rt.viewport.set(0, 0, n, m); M.rt.scissor.set(0, 0, n, m); renderer.autoClear = false; renderer.setRenderTarget(M.rt); renderer.render(M.scene, M.camera);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, way); gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_COPY); gl.readPixels(0, 0, n, m, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); renderer.setRenderTarget(was); renderer.autoClear = auto;
        gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, way); S.bindTexture(kind, neu); const wide = Math.min(n * 4, W - x * 4), high = Math.min(m * 4, H - y * 4); if (many) gl.compressedTexSubImage3D(kind, l, x * 4, y * 4, q, wide, high, 1, format, bytes, 0); else gl.compressedTexSubImage2D(kind, l, x * 4, y * 4, wide, high, format, bytes, 0); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
      }
    }
  }
  gl.deleteBuffer(way); u.tOne.value = u.tMany.value = null; if (P.__webglTexture !== old) { gl.deleteTexture(neu); return 0; } P.__webglTexture = neu; S.unbindTexture(); gl.deleteTexture(old);
  Object.defineProperty(texture, 'needsUpdate', { configurable: true, set(v) { if (!v) return; delete texture.needsUpdate; texture.dispose(); texture.needsUpdate = true; } }); return w * h * d * 3 * (mips ? 4 / 3 : 1); // should it change after all, it begins again as a plain picture
}

const LARGE = 6e5, LEAVE = /plates|skin|head|hero|hands|pigeon/i; // dots; whose pictures are left as they are: small letters suffer, and faces are looked at more closely than anything
/** The pictures of the game that are to be packed, one after the other, while nobody waits for anything. */
export class Press {
  constructor(renderer) { this.r = renderer; this.list = []; this.known = new WeakSet(); this.job = null; this.pictures = this.saved = 0; }
  /** For pictures that nobody writes to again. */
  add(...L) { for (const t of L) if (t && !this.known.has(t)) { this.known.add(t); this.list.push(t); } }
  /** Finds the large coloured pictures of all materials that were drawn once and have not changed since. */
  scan(root) { root.traverse(o => { for (const m of [].concat(o.material || [])) if (!LEAVE.test(m.name + o.name)) for (const k in m) { const t = m[k]; if (t?.isTexture && t.colorSpace === THREE.SRGBColorSpace && t.version === 1 && /Canvas|ImageBitmap|HTMLImage/.test(t.image?.constructor?.name) && !t.isVideoTexture && sizeOf(t)[0] * sizeOf(t)[1] >= LARGE) this.add(t); } }); }
  get busy() { return !!this.job || this.list.length > 0; }
  /** Packs up to one MiB per step. Says whether there is more to do. */
  step() {
    if (!this.ready) { if (this.ready === undefined && this.list.length) { this.ready = false; const M = machine(), was = this.r.getRenderTarget(); this.r.setRenderTarget(M.rt); this.r.compileAsync(M.scene, M.camera).then(() => this.ready = true); this.r.setRenderTarget(was); } return this.list.length > 0; }
    this.job ??= this.list.length ? squeeze(this.r, this.list.shift()) : null; if (!this.job) return false; const q = this.job.next(); if (q.done) { this.job = null; if (q.value) { this.pictures++; this.saved += q.value; } } return true;
  }
}
