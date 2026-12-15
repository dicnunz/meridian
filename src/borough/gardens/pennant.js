// The club pediment and the three bronze remotes share a printed
// sheet. Paint the lettering once. Keep the mouldings three-dimensional.
import { remap } from '../../bell/iron.js'
import { S } from '../patina.js'
export function boatWindows({ sheet, g, type, rect, circle, poly, outline, local }) {
  const blue = '#112e42',
    shell = '#fff0cb',
    gilt = '#e3ad62',
    vermilion = '#cc4328'
  const wave = (x, y, colour) => {
    g.beginPath()
    for (let j = 0; j < 83; j++) g.lineTo(x + j, y + 3 * Math.sin((j * Math.PI) / 14))
    g.strokeStyle = colour
    g.lineWidth = 2.8
    g.stroke()
  }
  sheet(62, blue, () => {
    for (let e of [-1, 1]) {
      const x = 256 + 204 * e
      circle(x, 64, 31, shell, 2)
      circle(x, 64, 26, gilt, 1)
      local(x, 65, e, 1, () => {
        poly(
          [
            [-12, 6],
            [-1, -21],
            [-1, 5],
          ],
          shell,
        )
        poly(
          [
            [2, -14],
            [16, 4],
            [2, 4],
          ],
          vermilion,
        )
        poly(
          [
            [-16, 8],
            [18, 6],
            [12, 12],
            [-12, 14],
          ],
          gilt,
        )
      })
      for (let y of [34, 96]) rect(256 + e * 121 - 41, y, 82, 1.8, gilt)
    }
    type('M E R I D I A N', 256, 41, 19, gilt, 'Georgia,serif', 700, 149, 1)
    type('Rowing Club', 256, 86, 48, shell, 'Georgia,serif', 500, 323, 1)
    type('P U B L I C   B O A T H O U S E', 256, 111, 13, gilt, 'Arial', 600, 278, 1)
    rect(0, 128, 512, 128, '#e5d8b9')
    rect(0, 131, 512, 4, vermilion)
    rect(0, 249, 512, 4, vermilion)
    for (let e of [-1, 1])
      local(256 + 197 * e, 183, 1, 1, () => {
        wave(-41, 25, blue)
        wave(-41, 32, blue)
        poly(
          [
            [-28, 7],
            [0, -36],
            [0, 5],
          ],
          vermilion,
        )
        poly(
          [
            [5, -23],
            [30, 4],
            [5, 4],
          ],
          blue,
        )
        poly(
          [
            [-29, 12],
            [32, 8],
            [23, 17],
            [-24, 18],
          ],
          blue,
        )
      })
    type('REGATTA', 256, 199, 54, blue, 'Georgia,serif', 700, 259, 5)
    type('TAKE THE HELM', 256, 230, 19, vermilion, 'Arial', 700, 226, 2)
  })
}
export function boatMark(b, index, x, y, z, w, h) {
  const f = w * 0.5,
    d = h * 0.5
  b.quad(
    [x - f, y - d, z],
    [x + f, y - d, z],
    [x + f, y + d, z],
    [x - f, y + d, z],
    0xffffff,
    S.cityLight,
    w,
    h,
  )
  const l = 1029 / 2048,
    r = 1531 / 2048,
    v = (132 - 128 * index) / 4096,
    u = (252 - 128 * index) / 4096
  remap(b, l, v, r, v, r, u, l, u)
}
