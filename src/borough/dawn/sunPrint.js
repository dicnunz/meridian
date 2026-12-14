import { bezel, shadeAngle, times } from './hours.js'
const { PI, sin, cos } = Math
const tau = 2 * PI
export const sunArt = 18
const coal = '#172324',
  olive = '#18423c',
  copper = '#dca955',
  pale = '#f9e7b5',
  red = '#cd5f32',
  white = '#fffae2',
  silver = '#8cbfb7'
// A double dial. The outer ring follows station time. The small fan
// is calibrated to the nonlinear sweep of the local projected shadow.
export function printDial(ctx) {
  const { g, circle, sheet, local, rect, type, poly } = ctx
  sheet(
    sunArt,
    coal,
    () => {
      local(512, 512, 1, 1, () => {
        const v = (a, r) => [sin(a) * r, cos(a) * r]
        const radii = (rs, c, width) => {
          for (let r of rs) circle(0, 0, r, c, width)
        }
        const mark = (a, r, h, w, c) => poly([v(a, r), v(a, r + h)], c, w)
        const caption = (a, r, str, size, col, font = 'Georgia,serif', weight = 500, max = 132, t = 0) => {
          local(...v(a, r), 1, 1, () => type(str, 0, 0.328 * size, size, col, font, weight, max, t), -a)
        }
        circle(0, 0, 501, olive)
        radii([500, 489, 363, 344, 321, 193, 187, 155, 63], copper, 3)
        radii([479, 369, 329, 305, 244, 241, 201, 136, 52], pale, 1.35)
        circle(0, 0, 307, coal)
        for (let i = 0; i < 144; i++) {
          let a = bezel(i / 6)
          mark(a, 472, i % 6 ? (i % 3 ? -14 : -24) : -36, i % 6 ? 2 : 4.75, i % 6 ? pale : copper)
          if (i % 6 === 0) {
            const h = i / 6
            caption(a, 407, String(h).padStart(2, '0'), h % 3 === 0 ? 56 : 42, h % 3 === 0 ? pale : white)
            circle(...v(a, 352), h % 3 === 0 ? 5 : 3, copper)
          }
        }
        for (let { at } of times) {
          const a = bezel(at)
          poly([v(a + 0.021, 478), v(a, 457), v(a - 0.021, 478)], red)
        }
        for (let i = 0; i < 60; i++) {
          const a = (i * tau) / 60
          poly(
            [v(a - 0.048, 70), v(a, i % 5 === 0 ? 171 : i % 2 ? 122 : 143), v(a + 0.048, 70)],
            i % 5 ? olive : copper,
          )
          poly(
            [v(a - 0.048, 70), v(a, i % 5 === 0 ? 171 : i % 2 ? 122 : 143), v(a, 92)],
            i % 5 ? silver : pale,
          )
        }
        circle(0, 0, 64, copper)
        radii([183, 174, 163, 112, 89], copper, 1.26)
        circle(0, 0, 282, copper, 2.7, 0.45, PI - 0.45)
        circle(0, 0, 228, copper, 1.7, 0.45, PI - 0.45)
        for (let i = 0; i <= 48; i++) {
          const h = 6.5 + i / 4
          const a = shadeAngle(h)
          mark(a, 281, i % 4 ? -10 : -23, i % 4 ? 1.5 : 3, copper)
          if (i % 4 === 0 && (i % 8 === 0 || Math.abs(i - 24) < 10) && i > 0 && i < 48)
            caption(a, 244, String(6 + i / 4) + '½', Math.abs(i - 24) > 7 ? 18 : 22, pale)
        }
        circle(0, 0, 288, silver, 2, PI + 0.208, tau - 0.208)
        circle(0, 0, 206, copper, 1.23, PI + 0.208, tau - 0.208)
        const curved = (str, a, r, gap, size, c) => {
          for (let j = 0; j < str.length; j++)
            caption(a + (j - (str.length - 1) * 0.5) * gap, r, str[j], size, c, 'Arial', 600)
        }
        curved('DAWN SOCIETY', PI, 253, 0.129, 29, pale)
        curved('SOLAR TIME', 0, 301, 0.092, 19, copper)
        for (let s of [-1, 1]) {
          const a = s * 1.551
          local(...v(a, 253), 1, 1, () => {
            for (let i = 0; i < 8; i++) mark((i * PI) / 4, 0, i % 2 ? 23 : 34, i % 2 ? 2.1 : 2.6, copper)
            circle(0, 0, 15, olive)
            circle(0, 0, 15, pale, 3)
          })
          for (let i = 0; i < 4; i++) circle(...v(s * (1.956 + 0.137 * i), 248), i % 2 ? 4 : 2.41, silver)
        }
      })
    },
    2,
    4,
  )
}
