import { BufferGeometry, BufferAttribute } from 'three'
import { meshBytes } from '../../archive.js'
import { S } from '../patina.js'
// The eight entry moulds were made from tabletop sculptures. Each
// retains its own proportions. The new patina belongs to the place.
export const bronze = [
  [
    86,
    'courser',
    5.42,
    0.26,
    [0.51, 0.329, 0.131, 0.29],
    'Daybreak',
    'A hoof above the horizon',
    'Rising horse',
  ],
  [23, 'pearl', 5.34, 1.376, [0.161, 0.314, 0.28, 0.12], 'Sounding', 'The last ocean in our ears', 'Whale'],
  [155, 'wings', 4.94, 0.281, [0.27, 0.276, 0.208, 0.16], 'Kite', 'The sea was a sky too', 'Manta ray'],
  [
    59,
    'keeper',
    3.213,
    0.358,
    [0.213, 0.121, 0.077, 0.11],
    'Night Watch',
    'At the warm end of the sill',
    'Cat',
  ],
  [
    24,
    'thunder',
    3.951,
    -0.54,
    [0.287, 0.132, 0.083, 0.24],
    'Thunder',
    'We turned the hills to pasture',
    'Bull',
  ],
  [
    149,
    'august',
    3.827,
    0.172,
    [0.39, 0.247, 0.139, 0.34],
    'August',
    'Nothing lost for remembering',
    'Elephant',
  ],
  [156, 'mane', 3.586, -0.28, [0.542, 0.361, 0.119, 0.56], 'Trade Wind', 'The road came with us', 'Horse'],
  [
    73,
    'king',
    4.736,
    0.05,
    [0.678, 0.381, 0.121, 0.781],
    'The Keeper',
    'Of this gate and the next',
    'Lion',
  ],
].map(([id, key, size, yaw, pigment, title, line, animal], i) => ({
  id,
  key,
  size,
  yaw,
  pigment,
  title,
  line,
  animal,
  i,
}))
export function readBronze(blob) {
  const a = new Uint16Array(blob.buffer, blob.byteOffset, blob.length / 2)
  let offset = 0
  const result = bronze.map(({ key }) => {
    const levels = []
    for (let j = 0; j < 3; j++) {
      const g = new BufferGeometry()
      const n = a[offset++],
        m = a[offset++]
      if (!n || !m || offset + n * 4 + m * 3 > a.length) throw Error('Bad casting ' + key)
      const p = new Float32Array(3 * n),
        t = new Float32Array(2 * n),
        c = new Float32Array(4 * n)
      const f = new Uint16Array(4 * n)
      for (let i = 0; i < n; i++) {
        p[i * 3] = a[offset++] / 65535 - 0.5
        p[i * 3 + 1] = a[offset++] / 65535
        p[i * 3 + 2] = a[offset++] / 65535 - 0.5
        t[i * 2] = p[i * 3] * 0.61 + p[i * 3 + 2] * 0.45
        t[i * 2 + 1] = a[offset++] / 255
        c[i * 4 + 3] = S.casting
        f[i * 4 + 2] = 4096
      }
      g.setAttribute('position', new BufferAttribute(p, 3))
      g.setAttribute('tint', new BufferAttribute(c, 4))
      g.setAttribute('uv', new BufferAttribute(t, 2))
      g.setAttribute('facet', new BufferAttribute(f, 4))
      g.setIndex(new BufferAttribute(a.subarray(offset, offset + 3 * m), 1))
      offset += 3 * m
      g.computeVertexNormals()
      const norm = g.attributes.normal.array
      g.setAttribute(
        'roundNormal',
        new BufferAttribute(
          Int8Array.from(norm, (t) => Math.round(t * 127)),
          3,
          true,
        ),
      )
      g.deleteAttribute('normal')
      g.computeBoundingBox()
      levels.push(g)
    }
    return levels
  })
  if (offset !== a.length) throw Error('Unexpected casting data')
  return result
}
export function bronzeWorks(plan, material,repeat) {
  const models = readBronze(meshBytes(castingData))
  for (let { key, i } of bronze) {
    const [near, middle, far] = models[i]
    repeat(
      plan.pieces[key],
      [
        [near, 52.91, 24.32, 21.16, 6.1],
        [middle, 172.11, 82.32, 94.82, 31.5],
        [far, 646, 298, 174.3, 64.73],
      ],
      material,
      'park-' + key,
    )
  }
}
export function inscription({ sheet, outline, circle, poly, type }) {
  const pale = '#f3dba7',
    warm = '#ce9b5c',
    metal = '#233630',
    light = '#f4c770'
  for (let { i, title, line, animal } of bronze) {
    sheet(48 + i, metal, () => {
      outline(13, 13, 486, 230, 9, warm, 3)
      outline(20, 20, 472, 216, 7, warm, 1)
      for (let x of [33, 479])
        for (let y of [33, 223]) {
          circle(x, y, 4.3, pale)
          poly(
            [
              [x - 3, y - 2],
              [x + 3, y + 2],
            ],
            metal,
            1.36,
          )
        }
      type('THE FIRST CROSSING', 256, 62, 18, light, 'Arial', 600, 399, 4)
      type(title, 256, 130, 64, pale, 'Georgia,serif', 500, 412, 0.118)
      type(line, 256, 168, 22, pale, 'Georgia,serif', 400, 421, 0.49)
      type(
        (i + 1).toString().padStart(2, '0') + '   /   ' + animal.toUpperCase(),
        256,
        211,
        16,
        light,
        'Arial',
        600,
        296,
        3.8,
      )
      for (let s of [-1, 1])
        poly(
          [
            [256 + s * 141, 205],
            [256 + s * 185, 205],
          ],
          warm,
          1.64,
        )
    })
  }
}
