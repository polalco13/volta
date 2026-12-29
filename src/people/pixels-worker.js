// Runs beside the game: unpacks the pictures of a person into plain numbers. With layers, the red of each part of a tall picture becomes one channel.
async function pixels(file, side, layers) {
  const bm = await createImageBitmap(new Blob([file], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const canvas = new OffscreenCanvas(side, side), ctx = canvas.getContext('2d', { willReadFrequently: true });
  const packed = layers > 1 && new Uint8Array(side * side * 4);
  for (let k = 0; k < layers; k++) {
    ctx.drawImage(bm, 0, k * bm.height / layers, bm.width, bm.height / layers, 0, 0, side, side);
    const data = ctx.getImageData(0, 0, side, side).data;
    if (!packed) { bm.close(); return data; }
    for (let i = 0; i < data.length; i += 4) packed[i + k] = data[i];
  }
  bm.close();
  return packed;
}
onmessage = async ({ data: { id, file, side, layers } }) => {
  try { const data = await pixels(file, side, layers); postMessage({ id, data }, [data.buffer]); }
  catch (error) { postMessage({ id, error: String(error?.message || error) }); }
};
