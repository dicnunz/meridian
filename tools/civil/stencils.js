// Manufacture a single sheet of etched cladding and screen-printed
// identification plates. The four faces of the sheet have independent
// frequency ranges. Cuff and window tiles repeat in physical metres.
import { launchOptions } from '../chromium.js'
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import { lines, lineColours } from '../../src/viaduct.js'
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const data = await page.evaluate(
    ({ lines, colours }) => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 4096
      const g = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
      g.scale(2, 2)
      let state = 57891
      function rnd() {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0
        return state / 4294967296
      }
      const tone = (r, d = 0) => 'rgb(' + [r + d, r, r - d].map((v) => Math.round(v)).join(',') + ')'
      function box(x, y, w, h, c) {
        g.fillStyle = c
        g.fillRect(x, y, w, h)
      }
      function edge(x, y, w, h, d, c) {
        g.strokeStyle = c
        g.lineWidth = d
        g.strokeRect(x, y, w, h)
      }
      function disk(x, y, r, c) {
        g.beginPath()
        g.arc(x, y, r, 0, Math.PI * 2)
        g.fillStyle = c
        g.fill()
      }
      function letters(str, x, y, size, color, ls = 0, align = 'left', style = 'bold', font = 'Arial') {
        g.font = style + ' ' + size + 'px ' + font + ', sans-serif'
        g.textAlign = align
        g.fillStyle = color
        g.letterSpacing = ls + 'px'
        g.fillText(str, x, y)
      }
      function grad(x, y, w, h, stops, vertical = true) {
        const fill = g.createLinearGradient(x, y, x + (vertical ? 0 : w), y + (vertical ? h : 0))
        for (let [k, c] of stops) fill.addColorStop(k, c)
        box(x, y, w, h, fill)
      }
      const scaled = (x, y, fn) => {
        g.save()
        g.translate(x, y)
        fn()
        g.restore()
      }
      const truss = '#26343a',
        enamel = '#e4e2d4',
        dark = '#12252d',
        frost = '#f0f5ed',
        glow = '#ffd5a1'
      const make = (x, y, w, h, u, v, fn) => {
        for (let j = 0; j < v; j++)
          for (let i = 0; i < u; i++) {
            let a = w / u,
              b = h / v
            scaled(x + i * a, y + j * b, () => {
              g.beginPath()
              g.rect(0, 0, a, b)
              g.clip()
              fn(a, b, i, j)
            })
          }
      }
      function bolt(x, y, r) {
        disk(x + 0.18 * r, y + 0.38 * r, r * 1.28, '#fefefe88')
        disk(x, y, r * 1.12, '#151a21bf')
        disk(x - 0.11 * r, y - 0.19 * r, r * 0.83, '#b7bab6')
        box(x - r * 0.55, y - r * 0.1, r * 1.1, r * 0.21, '#485257')
      }
      function vent(x, y, w, h, pitch) {
        box(x - 4, y - 4, w + 8, h + 8, '#e1e4df')
        edge(x - 3, y - 3, w + 6, h + 6, 1, '#444743')
        box(x - 1, y - 1, w + 2, h + 2, '#263036')
        for (let v = y + 1; v < y + h - pitch; v += pitch) {
          grad(x, v, w, pitch, [
            [0, '#0b171a'],
            [0.56, '#2e383a'],
            [0.57, '#737d80'],
            [0.88, '#555c5c'],
            [1, '#b0b3ae'],
          ])
        }
        box(x, y, w * 0.052, h, '#0002')
        box(x, y, w, 2, '#0007')
      }
      function code(x, y, n, k) {
        for (let i = 0; i < n; i++) {
          const w = rnd()
          if (w > 0.53) box(x + i * k, y, 0.775 * k, k * 5, truss)
        }
      }
      box(0, 0, 2048, 2048, dark)
      // Saw kerfs, retaining clips and occasional inspection panels.
      make(0, 0, 1024, 1024, 4, 8, (w, h, i, j) => {
        const pale = 151 + 16 * rnd()
        box(0, 0, w, h, '#51585b')
        box(1.45, 1.2, w - 1.93, h - 1.84, tone(pale, rnd() * 7 - 3))
        edge(3, 3, w - 5.5, h - 5.5, 0.8, '#d8dfeb94')
        box(5, h - 3.2, w - 8.5, 0.72, '#35414c7f')
        grad(3, 2, w - 6, 23, [
          [0, '#18202732'],
          [0.34, '#41506213'],
          [1, '#34404701'],
        ])
        for (let x of [9, 37, 111, 145, w - 37, w - 9]) {
          for (let y of [7.9, h - 7.9]) bolt(x, y, 0.944)
          if (x === 9 || x > w - 32) bolt(x, h * 0.5, 1.19)
        }
        for (let k = 0; k < 44; k++) {
          let x = 4 + rnd() * (w - 12)
          grad(x, 3, rnd() * 3 + 0.31, 9 + 114 * rnd(), [
            [0, '#19212714'],
            [1, '#48505500'],
          ])
        }
        if ((i * 7 + j * 3) % 5 === 0) {
          box(22.5, 17, 117, 79, '#232d329a')
          box(24, 18.35, 114, 77, tone(171))
          edge(26, 20, 110, 73, 0.56, '#e8e8e7')
          vent(35, 30, 89, 27, 4.13)
          letters('PNEUMATIC   /   47B', 62, 76, 4.6, truss, 0.49)
          for (let v of [0, 1]) box(39, 68 + v * 7, 10, 3.7, truss)
          for (let x of [28, 135]) for (let y of [22, 91]) bolt(x, y, 1.19)
        }
        if ((i + 2 * j) % 5 === 2) {
          let f = 22 + 174 * rnd()
          box(f, 80, 36, 12, '#e7b758')
          letters('CAUTION', f + 2, 84, 4, truss, 0.54)
          code(f + 3, 86, 35, 0.793)
        }
        if (i % 3 === 1 && j % 3 === 1) {
          box(36, 0, 24, h, '#252f34')
          box(51, 0, 3, h, '#d4ab6c')
          box(60, 0, 2, h, '#eee8d9')
        }
      })
      make(1024, 0, 1024, 1024, 4, 4, (w, h, i, j) => {
        box(0, 0, w, h, '#101e23')
        grad(1, 1, w - 2, h - 2, [
          [0, '#586569'],
          [0.25, '#8b979c'],
          [0.68, '#7a868a'],
          [1, '#424b54'],
        ])
        box(2, 3, 249, 96, '#38474e')
        grad(6, 7, 244, 86, [
          [0, '#080f13'],
          [0.73, '#19404d'],
          [1, '#0c1b24'],
        ])
        for (let v = 0; v < 5; v++) {
          const x = 7 + v * 48.64
          const lit = rnd() > 0.51
          if (lit) {
            grad(x, 10, 47, 81, [
              [0, '#272b2c'],
              [0.55, '#966e46'],
              [0.828, '#46382f'],
              [1, '#5f5142'],
            ])
            box(x + 3, 28, 41, 2, glow)
            if (rnd() > 0.31) box(x + 3, 47, 18, 27, rnd() > 0.65 ? '#1d2427' : '#71533c')
            for (let n = 0; n < 6; n++) box(x + rnd() * 33, 70, 6, 6 + 18 * rnd(), truss)
          }
          box(x + 2, 13, 41, 9, '#818f963d')
          box(x, 37, 44, 2, '#061219bf')
          box(x, 12, 2.3, 80, '#869298')
          box(x + 2, 12, 3.21, 80, '#0d192291')
        }
        box(3, 92, 249, 4.33, '#acb5b6')
        box(3, 98, 248, 4.6, '#202f35')
        box(3, 103, 250, 7, '#d2c59f')
        box(2, 116, 251, 3.31, '#242f39')
        for (let k = 0; k < 3; k++) {
          let x = 6 + k * 82
          box(x, 125, 80, 121, k === 0 ? '#4a535a' : '#596467')
          if ((i + j * 2 + k) % 4 === 0) vent(x + 9, 136, 64, 94, 6.65)
          else {
            box(x + 1.2, 127, 76, 117, tone(114 + 18 * rnd(), -6))
            edge(x + 3, 128, 73, 112, 0.7, '#bdc7c4')
            for (let a of [5, 74]) for (let b of [132, 236]) bolt(x + a, b, 1.35)
            if (k === 1) {
              letters('L' + (i * 23 + 7 * j + 46), x + 9, 147, 11, '#393a35', 0.81)
              code(x + 9, 151, 26, 1.31)
            }
          }
          box(x + 2, 126, 4, 118, '#232d394d')
        }
        grad(0, 117, 250, 39, [
          [0, '#050c14a6'],
          [1, '#16233400'],
        ])
        box(0, 245, w, 6, '#2f393f')
        box(0, 248, w, 3, '#a7aca9')
        box(251, 0, 5, h, '#29343d')
      })
      // Four lines, each with its own enamel colour and printed code.
      const names = lines.map((s) => s.replace(' Line', '').toUpperCase())
      const codes = ['B', 'H', 'S', 'C']
      const symbol = (x, y, c) => {
        for (let k = 0; k < 4; k++) {
          g.save()
          g.translate(x, y)
          g.rotate(0.48)
          g.lineWidth = 3.3
          g.strokeStyle = c
          g.beginPath()
          g.ellipse(0, 0, 11.5 + 5 * k, 34, 0, 0, Math.PI * 2)
          g.stroke()
          g.restore()
        }
      }
      make(0, 1024, 512, 1024, 1, 4, (w, h, i, j) => {
        const color = colours[j]
        box(0, 0, w, h, truss)
        box(10, 10, w - 20, h - 20, dark)
        edge(16, 16, w - 32, h - 32, 2, '#829298')
        box(23, 21, w - 46, 6, color)
        box(25, 159, w - 50, 2, color)
        box(25, 210, w - 50, 12, color)
        symbol(66, 91, color)
        letters('MERIDIAN   /   RAIL', 119, 67, 23, enamel, 3.66)
        letters(names[j], 117, 135, j === 1 ? 53 : 61, frost, 0.833)
        letters('LINE   0' + (j + 1), 474, 135, 13, color, 0.713, 'right')
        letters('TRACTION  &  GUIDEWAY', 30, 192, 18, color, 1.92)
        letters('1  0  4  9   M', 476, 192, 14, enamel, 0.77, 'right')
        for (let x of [12, w - 12]) for (let y of [14, h - 14]) bolt(x, y, 2.63)
      })
      make(512, 1024, 512, 512, 1, 1, (w, h) => {
        box(0, 0, 512, 512, '#26343b')
        box(16, 18, 482, 490, '#7a827e')
        box(31, 28, 452, 45, '#12232c')
        letters('PLANT    /    HIGH VOLTAGE', 65, 59, 23, enamel, 3.04)
        box(33, 77, 448, 430, '#283135')
        for (let i = 0; i < 23; i++) {
          let y = 84 + 17.5 * i
          grad(39, y, 433, 16.9, [
            [0, '#222f38'],
            [0.19, '#75818a'],
            [0.91, '#52626d'],
            [1, '#adad9f'],
          ])
        }
        for (let x of [53, 162, 271, 380]) {
          box(x - 2, 113, 90, 43, '#121c22')
          box(x + 2, 116, 82, 36, '#304d58')
          box(x + 4, 118, 79, 5, '#89acaf')
          box(x + 42, 118, 3, 35, truss)
        }
        for (let x of [21, 478]) {
          for (let n = 0; n < 15; n++) {
            box(x, 90 + n * 26, 12, 26, '#e29f35')
            g.beginPath()
            g.moveTo(x, 110 + n * 26)
            g.lineTo(x + 12, 99 + n * 26)
            g.lineTo(x + 12, 86 + n * 26)
            g.lineTo(x, 97 + n * 26)
            g.closePath()
            g.fillStyle = truss
            g.fill()
          }
        }
        box(32, 489, 450, 6, '#c89048')
        grad(26, 74, 458, 70, [
          [0, '#000b13c4'],
          [0.37, '#09101b56'],
          [1, '#1c213000'],
        ])
      })
      make(512, 1536, 512, 512, 1, 1, (w, h) => {
        box(0, 0, w, h, '#141c21')
        for (let angle = 0; angle < 9; angle++) {
          g.save()
          g.translate(256, 256)
          g.rotate(((Math.PI * 2) / 9) * angle)
          g.fillStyle = '#6d7375'
          g.beginPath()
          g.moveTo(-4, 10)
          g.lineTo(-45, 80)
          g.quadraticCurveTo(-78, 235, -32, 234)
          g.quadraticCurveTo(63, 234, 68, 185)
          g.lineTo(28, 64)
          g.closePath()
          g.fill()
          g.restore()
        }
        disk(256, 256, 45, '#313439')
        disk(256, 256, 33, '#91969b')
        for (let u = 0; u < 8; u++)
          bolt(256 + 25 * Math.cos(u * Math.PI * 0.25), 256 + 25 * Math.sin(u * Math.PI * 0.25), 3.5)
      })
      make(1024, 1024, 1024, 1024, 8, 16, (w, h, i, j) => {
        const line = j >> 2,
          code = String(i + (j % 4) * 8 + 1).padStart(2, '0')
        const color = colours[line]
        box(0, 0, w, h, '#17242a')
        box(4, 4, 6, 56, color)
        box(12, 5, 2.2, 54, color)
        letters(codes[line] + code, 68, 50, 49, enamel, 1.62, 'center', 'bold', 'Arial')
        for (let x of [4, w - 4]) for (let y of [4, h - 4]) bolt(x, y, 1.19)
      })
      const px = g.getImageData(0, 0, 4096, 2048),
        array = px.data
      for (let i = 0; i < array.length; i += 4) {
        const grain = (rnd() + rnd() + rnd() - 1.5) * 15
        for (let c = 0; c < 3; c++) array[i + c] += grain
      }
      g.putImageData(px, 0, 0)
      const out = document.createElement('canvas')
      out.width = out.height = 2048
      out.getContext('2d').drawImage(canvas, 0, 0, 2048, 2048)
      return out.toDataURL('image/webp', 0.889).split(',')[1]
    },
    { lines, colours: lineColours.map((i) => '#' + i.toString(16).padStart(6, '0')) },
  )
  const file = Buffer.from(data, 'base64')
  writeFileSync(process.argv[2] || 'assets/railworks.webp', file)
  console.log('2048 by 2048', file.length, 'bytes')
} finally {
  await browser.close()
}
