import { walks } from './walks.js'
import { cards } from './labels.js'
const ink = '#142937',
  paper = '#f9edce',
  amber = '#f4ac43'
const pad = (n) => String(n).padStart(2, '0')
export function proof(roll, atlas, canvas) {
  const trip = walks[roll.which]
  // 10.8 by 8.4 inches at 300 dpi. Every cell holds the entire image,
  // including work made with the in-game portrait and anamorphic lenses.
  const g = canvas.getContext('2d')
  g.save()
  g.scale(canvas.width / 3240, canvas.height / 2520)
  g.imageSmoothingQuality = 'high'
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  const text = (s, x, y, font, col, align = 'left', max = 2750, spacing = 0) => {
    g.font = font
    g.fillStyle = col
    g.textAlign = align
    g.letterSpacing = spacing + 'px'
    g.fillText(s, x, y, max)
  }
  rect(0, 0, 3240, 2520, paper)
  const bg = g.createLinearGradient(0, 0, 3160, 2510)
  bg.addColorStop(0, '#eddfbf')
  bg.addColorStop(0.38, '#fbf4df')
  bg.addColorStop(1, '#eddbb4')
  rect(0, 0, 3240, 2520, bg)
  rect(73, 63, 3094, 5, ink)
  rect(73, 78, 3094, 2, ink)
  rect(73, 2461, 3094, 4, ink)
  g.drawImage(atlas, ...cards.lucent, 104, 124, 766, 172)
  text(trip.title, 963, 263, 'italic bold 131px Georgia,serif', ink, 'left', 1491, -3)
  text('PHOTO WALK  /  ' + pad(roll.which + 1), 3128, 178, 'bold 38px Arial', trip.ink, 'right', 630, 6)
  text(trip.subtitle, 3128, 242, '44px Georgia', ink, 'right', 662, 1)
  for (let row = 0; row < 2; row++) {
    const y = 357 + row * 973
    rect(78, y, 3084, 946, '#1b1917')
    for (let j = 0; j < 77; j++) {
      let x = 97 + j * 39.62
      for (let k of [y + 12, y + 915]) {
        g.fillStyle = '#dfcdaf'
        g.beginPath()
        g.roundRect(x, k, 22, 18, 4)
        g.fill()
      }
    }
    for (let col = 0; col < 2; col++) {
      let i = row * 2 + col,
        x = col * 1523 + 123,
        it = roll.frames[i]
      rect(x, y + 43, 1474, 789, '#0f1011')
      if (it) {
        const { image } = it
        const k = Math.min(1474 / image.width, 789 / image.height),
          w = image.width * k,
          h = image.height * k
        g.drawImage(image, x + (1474 - w) * 0.5, y + 43 + (789 - h) * 0.5, w, h)
      } else {
        text(pad(i + 1), x + 737, y + 475, 'bold 153px monospace', '#373d3b', 'center')
      }
      text(pad(i + 1) + '  ▶', x + 10, y + 888, 'bold 37px monospace', amber)
      text(trip.scenes[i].title.toUpperCase(), x + 137, y + 889, 'bold 34px Arial', paper, 'left', 822, 4)
      text(
        it ? it.time + '   •   L 400' : 'UNEXPOSED',
        x + 1466,
        y + 889,
        'bold 35px monospace',
        amber,
        'right',
        441,
        3,
      )
    }
  }
  rect(76, 2311, 3091, 2, ink)
  g.drawImage(atlas, ...cards.prism, 100, 2334, 98, 98)
  text('THE  PHOTOGRAPHIC  SOCIETY', 236, 2396, 'bold 40px Georgia', ink, 'left', 1158, 6)
  text('BELLWETHER     /     MERIDIAN', 1985, 2396, 'bold 34px monospace', trip.ink, 'center', 1005, 4)
  g.translate(2763, 2385)
  g.rotate(-0.032)
  g.strokeStyle = trip.ink
  g.lineWidth = 4
  g.strokeRect(-346, -45, 692, 90)
  g.lineWidth = 2
  g.strokeRect(-337, -36, 674, 72)
  text(
    roll.collected ? 'DEVELOPED   •   04 / 04' : 'PROOF    /    ' + pad(roll.index) + ' OF 04',
    0,
    13,
    'bold 37px monospace',
    trip.ink,
    'center',
    623,
    3,
  )
  g.restore()
}
export async function saveSheet(roll, atlas) {
  const canvas = document.createElement('canvas')
  canvas.width = 3240
  canvas.height = 2520
  proof(roll, atlas, canvas)
  const jpeg = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.968))
  if (!jpeg) throw Error('Sheet not encoded')
  const a = document.createElement('a')
  const url = URL.createObjectURL(jpeg)
  a.href = url
  a.download = 'Lucent-' + roll.key + '-' + Date.now() + '.jpg'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 45000)
}
