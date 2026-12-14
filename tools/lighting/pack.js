// The two layers are stored vertically in standard browser WebP.
// Use a dedicated no-mipmap sampler at runtime to keep charts independent.
import { readFileSync, writeFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { sheetWidth, sheetHeight, chambers } from '../../src/transportUV.js'
export function pack(
  directory,
  filename,
  regions = chambers,
  W = sheetWidth,
  H = sheetHeight,
  quality = 91,
) {
  const output = Buffer.alloc(6 * W * H),
    occupied = new Uint8Array(W * H)
  for (const [name, { x, y, w, h }] of Object.entries(regions)) {
    const raw = readFileSync(resolve(directory, name + '.rgb'))
    assert.equal(raw.length, w * h * 6)
    assert(x >= 0 && x + w <= W && y >= 0 && y + h <= H)
    for (let row = 0; row < h; row++) {
      let i = x + W * (y + row)
      for (let n = 0; n < w; n++) assert.equal(occupied[i + n]++, 0)
      for (let layer = 0; layer < 2; layer++) {
        const dest = 3 * (i + layer * W * H),
          a = 3 * (row + layer * h) * w
        raw.copy(output, dest, a, a + 3 * w)
      }
    }
  }
  const rawFile = resolve(directory, 'sheet.rgb')
  writeFileSync(rawFile, output)
  const result = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'rawvideo',
      '-pixel_format',
      'rgb24',
      '-video_size',
      W + 'x' + 2 * H,
      '-i',
      rawFile,
      '-frames:v',
      '1',
      '-vcodec',
      'libwebp',
      '-quality',
      String(quality),
      '-compression_level',
      '5',
      filename,
    ],
    { timeout: 120000 },
  )
  if (result.status !== 0) throw Error(String(result.stderr))
  console.log(filename, statSync(filename).size, 'bytes')
}
if (process.argv[1]?.endsWith('/lighting/pack.js'))
  pack(process.argv[2] || 'qa/photons', process.argv[3] || 'assets/indirect.webp')
