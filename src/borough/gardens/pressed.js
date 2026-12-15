import { collections, herbarium } from './taxonomy.js'
import { wings } from './lepidoptera.js'
const { max, floor } = Math
const slot = (i) => 'meridian-east-meadow-v1-' + i
let resident
export const folioNo = (i) => String(i + 1).padStart(2, '0')
export function blankRegister() {
  return Array(herbarium.length).fill(null)
}
export function readRegister(read) {
  const book = blankRegister()
  for (let i = 0; i < book.length; i++) {
    try {
      const q = JSON.parse(read(slot(i)))
      if (
        !q ||
        typeof q.photo !== 'string' ||
        q.photo.length > 231000 ||
        !/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(q.photo)
      )
        continue
      const air = !!q.air,
        flight = !!q.flight || air
      book[i] = { photo: q.photo, air, flight }
    } catch {}
  }
  return book
}
export function register() {
  return (resident ??= readRegister((k) => localStorage.getItem(k)))
}
export function catalogue(book, index, photo, air, write) {
  const old = book[index]
  const flight = !!old?.flight || air
  const item = (book[index] = { photo, air, flight })
  let written = false
  try {
    write(slot(index), JSON.stringify(item))
    written = true
  } catch {}
  return { item, written, fresh: !old, newFlight: air && !old?.flight, ...tally(book) }
}
export function tally(book) {
  let total = 0,
    visits = 0
  const streak = [false, false, false, false]
  for (let [i, q] of book.entries()) {
    if (!q) continue
    total++
    if (q.flight) {
      visits++
      streak[floor(i / 3)] = true
    }
  }
  const count = streak.filter(Boolean).length
  return { total, visits, streak, count, finished: total === 12, master: total === 12 && visits === 12 }
}
function panel(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
export function crop(g, source, x, y, w, h) {
  const a = source.naturalWidth || source.width
  const b = source.naturalHeight || source.height
  if (a < 1 || b < 1) return
  const z = max(w / a, h / b)
  const sx = w / z,
    sy = h / z
  g.drawImage(source, (a - sx) * 0.5, (b - sy) * 0.5, sx, sy, x, y, w, h)
}
let recent = null
export function latestPrint() {
  return recent
}
export function develop(source, book, index, air) {
  // Keep only one full-resolution frame, plus one small sleeve per
  // specimen. Gallery prints have their own five-frame carousel.
  const large = panel(source.width, source.height)
  large.getContext('2d').drawImage(source, 0, 0)
  const small = panel(480, 336)
  const ctx = small.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  crop(ctx, large, 0, 0, 480, 336)
  let photo = small.toDataURL('image/jpeg', 0.872)
  if (photo.length > 160000) photo = small.toDataURL('image/jpeg', 0.721)
  const status = catalogue(book, index, photo, air, (k, v) => localStorage.setItem(k, v))
  recent = { large, index, air, photo }
  return status
}
export async function proofSheet(book) {
  const w = 2024,
    h = 3010
  const canvas = panel(w, h),
    g = canvas.getContext('2d')
  g.imageSmoothingQuality = 'high'
  const dark = '#15332c',
    paper = '#f5edd6',
    muted = '#756c56',
    copper = '#a35833'
  const rect = (x, y, u, v, colour) => {
    g.fillStyle = colour
    g.fillRect(x, y, u, v)
  }
  const words = (s, x, y, size, colour = dark, face = 'Georgia,serif', align = 'left', width = w) => {
    g.fillStyle = colour
    g.font = size + 'px ' + face
    g.textAlign = align
    g.fillText(s, x, y, width)
  }
  const label = (s, x, y, size, colour = muted, align = 'left', maxW = w) =>
    words(s, x, y, size, colour, 'Arial,sans-serif', align, maxW)
  rect(0, 0, w, h, paper)
  for (let i = 0; i < 2; i++) {
    const m = i ? 49 : 43
    g.strokeStyle = dark
    g.lineWidth = i ? 1 : 3
    g.strokeRect(m, m, w - 2 * m, h - 2 * m)
  }
  const { total, visits, master } = tally(book)
  const gold = '#d39f50'
  label('MERIDIAN    /    EAST   MEADOW', 103, 138, 31, copper)
  words('A glasshouse album', 100, 267, 117)
  label('NATURAL  HISTORY    /    Nº  04', w - 102, 136, 28, muted, 'right')
  label(total + ' of 12 plants      ·      ' + visits + ' in flight', w - 101, 247, 36, dark, 'right')
  rect(102, 319, w - 204, 3, dark)
  const pictures = await Promise.all(
    book.map(async (q) => {
      if (!q) return
      const image = new Image()
      image.src = q.photo
      try {
        await image.decode()
        return image
      } catch {}
    }),
  )
  for (let [id, [name, realm, accent]] of collections.entries()) {
    const y = 402 + id * 614
    words(['I.', 'II.', 'III.', 'IV.'][id] + '   ' + name, 104, y, 54, accent)
    label(realm.toUpperCase() + '    /    ' + wings[id].toUpperCase(), w - 106, y - 6, 24, accent, 'right')
    for (let j = 0; j < 3; j++) {
      const i = id * 3 + j
      const [common, latin] = herbarium[i]
      const x = 103 + 615 * j
      const q = book[i]
      const width = 585
      const photo = pictures[i]
      if (photo) {
        rect(x, y + 37, width, 383, dark)
        crop(g, photo, x + 3, y + 40, width - 6, 377)
      } else {
        rect(x, y + 37, width, 383, '#dfd9c4')
        words(folioNo(i), x + 292, y + 257, 108, '#a6a28c', 'Georgia', 'center')
      }
      rect(x, y + 448, 46, 48, accent)
      label(folioNo(i), x + 23, y + 481, 25, paper, 'center')
      words(common, x + 67, y + 485, 43, dark, 'Georgia', 'left', width - 140)
      g.font = 'italic 33px Georgia,serif'
      g.fillStyle = muted
      g.fillText(latin, x + 68, y + 529, width - 78)
      if (q?.flight) {
        words('✦', x + width - 1, y + 487, 50, copper, 'Arial', 'right')
      }
    }
    rect(103, y + 571, w - 206, 1, '#a49a84')
  }
  label(
    master ? 'TWELVE FLIGHT RECORDS   /   COMPLETE' : '✦   IN FLIGHT AT LEAST ONCE',
    104,
    h - 106,
    25,
    copper,
  )
  words('Bellwether   ·   The Glass Quarter', w - 102, h - 105, 39, dark, 'Georgia', 'right')
  return canvas
}
export function saveCanvas(canvas, filename) {
  return new Promise((resolve) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(false)
          const a = document.createElement('a')
          const url = URL.createObjectURL(blob)
          a.href = url
          a.download = 'Meridian - ' + filename + '.jpg'
          document.body.append(a)
          a.click()
          a.remove()
          setTimeout(() => URL.revokeObjectURL(url), 60000)
          resolve(true)
        },
        'image/jpeg',
        0.971,
      )
    } catch {
      resolve(false)
    }
  })
}
