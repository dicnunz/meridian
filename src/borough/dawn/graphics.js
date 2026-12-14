const leaf = '#113d39',
  coal = '#112021',
  jade = '#6fb6a6',
  brass = '#e9b871',
  gold = '#ffdc99',
  paper = '#f9edd8',
  rust = '#c45b37'
const { PI, sin, cos } = Math
const tau = 2 * PI
export const dawnPlates = {
  entry: 0,
  return: 1,
  emblem: 2,
  passage: 3,
  lift: 4,
  height: 5,
  landings: 6,
  cab: 7,
  scope: 8,
  hours: 9,
  liftway: 10,
  scopeway: 11,
  floor: 12,
  visitor: 14,
  gate: 15,
}
export function directory(ctx) {
  const { g, rect, circle, outline, poly, type, local, sheet } = ctx
  const caps = (str, x, y, size, c, w = 442, t = 4) => type(str, x, y, size, c, 'Arial', 700, w, t)
  const serif = (str, x, y, size, c, w = 452, t = 0) =>
    type(str, x, y, size, c, 'Georgia, serif', 500, w, t)
  function ray(x, y, r, col) {
    local(x, y, r / 42, r / 42, () => {
      for (let i = 0; i < 21; i++) {
        const a = PI + (PI * i) / 20,
          r = i === 10 ? 48 : 34 + 7 * (i % 2)
        poly(
          [
            [22 * cos(a), 22 * sin(a)],
            [r * cos(a), r * sin(a)],
          ],
          col,
          i === 10 ? 2.6 : 1.68,
        )
      }
      circle(0, 0, 17.6, col, 2.54, PI, tau)
      rect(-45, 1, 90, 3.21, col)
      for (let i = 0; i < 3; i++) rect(-38 + i * 8, 9 + i * 6.5, 76 - i * 16, 2.17, col)
    })
  }
  function face(b, border = brass) {
    outline(13, 13, 486, 230, 16, border, 3)
    outline(21, 21, 470, 214, 11, border, 1.12)
    for (let x of [30, 482]) for (let y of [30, 226]) circle(x, y, 3, border)
  }
  for (let i = 0; i < 2; i++)
    sheet(i, leaf, () => {
      face(leaf)
      local(0, -1, 0.99, 1, () => {
        ray(258, 71, 35, brass)
        serif(i ? 'Street Level' : 'Dawn Garden', 259, 158, i ? 75 : 70, paper, 419, 0.4)
        caps(i ? 'EXPRESS   /   G' : 'OBSERVATORY   /   39', 258, 204, 21, brass, 384, 5.8)
      })
    })
  sheet(2, coal, () => {
    local(0, 0, 2, 1, () => {
      circle(128, 128, 109, brass, 2)
      circle(128, 128, 100, brass, 1)
      for (let i = 0; i < 60; i++) {
        let a = (i * tau) / 60
        const p = (r) => [128 + r * cos(a), 128 + r * sin(a)]
        poly([p(i % 5 ? 94 : 89), p(98)], brass, i % 5 ? 1.3 : 2.9)
      }
      ray(128, 137, 59, gold)
      caps('D A W N', 128, 191, 15, paper, 89, 1.2)
    })
  })
  sheet(3, coal, () => {
    face(coal)
    local(0, 6, 1, 0.943, () => {
      caps('BELLWETHER', 258, 73, 25, brass, 289, 8)
      serif('DAWN', 258, 164, 103, paper, 416, 15)
      caps('HOUSE    ·    39', 257, 212, 29, jade, 372, 6.7)
    })
  })
  sheet(4, leaf, () => {
    face(leaf)
    ray(78, 79, 32, brass)
    type('Sky lift', 137, 94, 61, paper, 'Georgia, serif', 500, 321, 1, 'left')
    rect(49, 119, 412, 2, brass)
    caps('G', 75, 161, 27, paper, 32, 1)
    caps('39', 77, 204, 27, paper, 47, 1)
    for (let [t, y] of [
      ['Calder Street', 161],
      ['Dawn Garden', 204],
    ])
      type(t, 131, y, 26, brass, 'Arial', 600, 314, 1.7, 'left')
  })
  sheet(5, coal, () => {
    outline(13, 14, 486, 228, 12, jade, 4)
    caps('D A W N   /   E X P R E S S', 258, 63, 25, jade, 415, 1)
    for (let x of [177, 329]) rect(x, 83, 2, 123, jade)
    for (let [x, n] of [
      [96, 'LEVEL'],
      [253, 'RISE'],
      [414, 'M / S'],
    ])
      caps(n, x, 114, 23, brass, 112, 3.14)
    for (let i = 0; i < 33; i++) rect(32 + i * 13.7, 218, i % 4 ? 3.1 : 4.7, i % 4 ? 5 : 10, jade)
  })
  sheet(6, leaf, () => {
    face(leaf)
    local(0, 0, 2, 1, () => {
      ray(128, 78, 33, brass)
      serif('39', 128, 174, 94, paper, 167)
      caps('DAWN GARDEN', 128, 209, 15, brass, 174, 2.7)
    })
  })
  sheet(7, '#b78854', () => {
    face(brass, coal)
    caps('BELLWETHER', 257, 66, 25, coal, 399, 7.52)
    serif('Lift & Cable Works', 257, 120, 48, coal, 429)
    rect(47, 139, 419, 1.68, coal)
    caps('PANORAMIC CAR  04', 257, 176, 21, coal, 402, 4.87)
    caps('12 PERSONS    /    900 KG', 257, 211, 17, coal, 365, 3.84)
  })
  sheet(8, leaf, () => {
    face(leaf)
    ray(255, 71, 32, brass)
    serif('Field Glass', 256, 153, 79, paper, 421)
    caps('TURN TO FOCUS', 259, 204, 23, brass, 394, 5.8)
  })
  sheet(9, coal, () => {
    face(coal)
    caps('DAWN OBSERVATORY', 258, 74, 23, brass, 388, 4.9)
    serif('Sun Reader', 256, 158, 74, paper, 428)
    caps('TURN THE WHEEL', 256, 210, 20, jade, 393, 4.8)
  })
  for (let k of [10, 11])
    sheet(k, leaf, () => {
      face(leaf)
      ray(78, 84, 32, gold)
      serif(k === 10 ? 'Lift' : 'Viewpoint', 286, 114, k === 10 ? 93 : 72, paper, 319)
      rect(52, 147, 404, 2, brass)
      caps(k === 10 ? 'RETURN TO STREET' : 'PANORAMA  /  39', 253, 206, 23, brass, 386, 4.7)
    })
  sheet(
    12,
    '#203938',
    () => {
      local(0, 0, 2, 1, () => {
        for (let j = 0; j < 24; j++) {
          let a = (j * tau) / 24
          const v = (r, t = a) => [256 + cos(t) * r, 256 + sin(t) * r]
          poly([v(111, a - 0.128), v(233), v(111, a + 0.128)], j % 2 ? '#b2854d' : '#60877d')
          poly([v(111, a - 0.128), v(233), v(111)], j % 2 ? '#c9a16a' : '#729987')
        }
        for (let r of [115, 109, 239, 244, 88]) circle(256, 256, r, brass, 2)
        ray(256, 274, 72, gold)
      })
    },
    2,
    2,
  )
  // Plates 16 and 17 belong to the lower half of the medallion.
  sheet(14, paper, () => {
    face(paper, leaf)
    ray(92, 104, 44, rust)
    type('The Triangle', 162, 84, 45, leaf, 'Georgia, serif', 500, 281, 0, 'left')
    type('Dawn Society', 163, 127, 26, leaf, 'Arial', 600, 274, 2.2, 'left')
    rect(51, 157, 407, 2, leaf)
    caps('VISITORS WELCOME', 258, 209, 26, leaf, 407, 5.1)
  })
  sheet(15, leaf, () => {
    face(leaf)
    caps('DAWN HOUSE', 254, 81, 25, brass, 332, 7.4)
    serif('Observation Lift', 256, 157, 60, paper, 437)
    caps('THROUGH  THE  PASSAGE', 253, 209, 19, jade, 412, 4.4)
  })

  sheet(20, leaf, () => {
    face(leaf)
    caps('DAWN GARDEN', 258, 72, 23, brass, 403, 6.14)
    serif('Nine Springs', 257, 157, 75, paper, 441)
    caps('TURN FOR MUSIC', 256, 209, 21, brass, 386, 5.71)
  })
  sheet(21, coal, () => {
    face(coal)
    for (let i = 0; i < 3; i++)
      poly(
        Array.from({ length: 80 }, (_, j) => [44 + 5.31 * j, 63 + i * 8.5 + 5 * sin(j * 0.407 + i * 0.19)]),
        i === 1 ? paper : jade,
        3,
      )
    serif('Koi', 256, 162, 82, paper, 393, 3.5)
    caps('PRESS FOR FEED', 256, 209, 22, brass, 388, 6.3)
  })
}
