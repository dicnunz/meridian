// Three independent charts fit in one linearly filtered RGBA8 texture.
// A complete, wet, shadowed terrain pass must link on the WebGL 2 floor
// of 16 fragment texture units. Keep the ravine in the top left, so the
// moving 385 x 385 contact field updates in one texture sub-image.
import { DataTexture, LinearFilter } from 'three'
const N = 385,
  W = N + 768,
  H = 768,
  F = H - 320
export const paper = `vec2(${W}.,${H}.)`
export const juniper = `vec2(${N / 2},${N / 2})`
export const alderOffset = `vec2(${N}.,0.)`
export const farmOffset = `vec2(0.,${F}.)`
function sheet(bytes, w, h) {
  const texture = new DataTexture(bytes, w, h)
  texture.magFilter = texture.minFilter = LinearFilter
  return texture
}
export function groundCharts(survey, canyon, renderer) {
  const pixels = new Uint8Array(W * H * 4)
  const { bytes, width, height } = survey
  if (width !== 1024 || height !== H || canyon.length !== 4 * N * N)
    throw Error('Incompatible trail or gorge survey')
  for (let j = 0; j < H; j++) {
    const start = j * width * 4
    pixels.set(bytes.subarray(start + 1024, start + width * 4), (j * W + N) * 4)
    if (j < 320) pixels.set(bytes.subarray(start, start + 1024), (F + j) * W * 4)
  }
  const track = sheet(pixels, W, H)
  const reserve = sheet(canyon.slice(), N, N)
  const data = reserve.image.data
  function insert() {
    for (let j = 0; j < N; j++) pixels.set(data.subarray(j * N * 4, (j + 1) * N * 4), j * W * 4)
  }
  insert()
  track.needsUpdate = true
  // Keep the backing store in sync for context restoration. Avoid
  // uploading the immutable trail plan every time a porch streams in.
  track.userData.printContact = (alpha) => {
    for (let i = 0; i < N * N; i++) data[4 * i + 3] = alpha[i]
    insert()
    renderer.copyTextureToTexture(reserve, track)
  }
  return track
}
