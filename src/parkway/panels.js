// Signwriter's elevations in metres. Layout is shared at every
// resolution. A numeral on a roadside stake uses exactly the same
// lettering and proportions as the corresponding distance table.
import { measureKm } from './guideposts.js'
const enamel = 0x135846,
  sea = 0x104e42,
  blue = 0x12425a,
  navy = 0x122d3b,
  ink = 0x112125,
  white = 0xefeeda,
  ochre = 0xf6ba38,
  umber = 0x69402e,
  black = 0x131c21
const accent = [0xffb632, 0x78c8b2, 0x79c1e4, 0xf58458]

export function paintPanel(p) {
  const layers = (p.layers = [])
  const n = p.notice
  const rect = (ink, x, y, w, h, radius = 0) => layers.push({ x, y, w, h, radius, ink })
  const letter = (word, x, y, w, h, ink = white, align = 0, flip = false) => {
    if (!word) throw Error('Missing text for ' + p.style)
    layers.push({ word: String(word), ink, x, y, w, h, align, flip })
  }
  const header = (course, dir, x, y, s = 1) => {
    const w = 1.47 * s
    rect(accent[course.key], x, y, w, 0.779 * s, 0.109 * s)
    letter(course.code, x, y, 1.119 * s, 0.507 * s, navy)
    letter(dir.toUpperCase(), x + 2.01 * s, y, 2.145 * s, 0.384 * s)
  }
  const mileage = (name, km, y) => {
    letter(name, -0.504, y, 3.56, 0.465, white, 1)
    letter(String(km), 1.81, y, 0.867, 0.498, white, -1)
  }
  const toRoad = (t, y, size = 1) => {
    header(t.course, t.dir, -0.926 * size, y, size)
  }
  const clear = (c) => {
    p.colour = c
    p.noEdge = true
  }
  p.colour = enamel
  p.edge = white
  switch (p.style) {
    case 'tableFork': {
      p.colour = blue
      rect(white, 0, 0.764, 4, 0.609, 0.04)
      letter(n.name, 0, 0.764, 3.461, 0.365, navy)
      for (let [k, q] of [n.right, n.left].entries()) {
        const y = 0.039 - k * 0.742
        rect(accent[q.course.key], -1.512, y, 0.814, 0.542, 0.061)
        letter(q.course.code, -1.512, y, 0.625, 0.293, navy)
        letter(q.via, 0.031, y, 2.093, 0.369)
        letter(k ? '#then' : '#side', 1.549, y, 0.547, 0.518, white)
      }
      rect(white, 0, -0.34, 3.826, 0.016)
      break
    }
    case 'rightTurn':
    case 'leftTurn': {
      const left = p.style === 'leftTurn'
      const s = left ? -1 : 1
      const k = -s * 0.397
      rect(accent[n.course.key], k - 0.644, 0.304, 0.951, 0.532, 0.062)
      letter(n.course.code, k - 0.644, 0.306, 0.705, 0.346, navy)
      letter(n.dir.toUpperCase(), k + 0.575, 0.31, 1.254, 0.244)
      letter(n.via, k, -0.326, 2.413, 0.413)
      letter('#side', s * 1.26, 0, 0.711, 0.68, white, 0, left)
      break
    }
    case 'giveWay':
      clear(white)
      letter('#giveWay', 0, 0.116, 1.055, 0.916, 0xbf3022)
      letter('#giveWay', 0, 0.149, 0.767, 0.672, white)
      letter('YIELD', 0, -0.444, 0.802, 0.187, ink)
      break
    case 'noEntry':
      clear(white)
      rect(0xc31a1d, 0, 0.145, 0.942, 0.941, 0.468)
      rect(white, 0, 0.145, 0.695, 0.179, 0.014)
      letter('NO ENTRY', 0, -0.472, 0.929, 0.135, ink)
      break
    case 'through':
      p.colour = blue
      header(n.course, n.dir, -1.121, 0.783, 0.939)
      letter(n.onward, 0, -0.03, 5.88, 0.639)
      letter('#down', -1.549, -0.904, 0.616, 0.563)
      letter('#down', 2.181, -0.904, 0.616, 0.563)
      break
    case 'leave': {
      const d = n.turn
      if (d) toRoad(d, 0.937, 0.976)
      else {
        letter('#local', -1.405, 0.94, 0.682, 0.69)
        letter('DISTRICT', 0.451, 0.941, 2.929, 0.393)
      }
      letter(d ? d.via : n.name, 0, 0.092, 5.561, 0.743)
      exitBand(0.825, n.distance)
      break
    }
    case 'tab':
      p.colour = sea
      letter('EXIT ' + n.label, 0, 0, 2.251, 0.399)
      break
    case 'nose':
      letter('EXIT', -0.378, 0.455, 0.893, 0.294)
      letter(n.label, -0.379, -0.176, 0.947, 0.686)
      letter('#take', 0.519, -0.091, 0.712, 0.83)
      break
    case 'advance': {
      const turn = n.turn
      rect(white, -1.501, 0.811, 2.109, 0.693, 0.047)
      letter('EXIT ' + n.label.replace(/A$/, ''), -1.501, 0.811, 1.82, 0.378, sea)
      if (turn) header(turn.course, turn.dir, 0.333, 0.812, 0.685)
      else letter('DISTRICT', 1.227, 0.814, 2.166, 0.336)
      letter(turn ? turn.course.name : n.name, 0, -0.053, 5.112, 0.711)
      letter(n.distance === 1000 ? '1 km' : n.distance + ' m', 0, -0.897, 2.59, 0.515)
      letter('#take', 2.144, -0.871, 0.611, 0.675)
      break
    }
    case 'table':
      p.colour = blue
      header(n.course, n.dir, -1.727, 1.126, 0.791)
      letter('km', 1.913, 1.106, 0.66, 0.339)
      rect(white, 0, 0.638, 4.804, 0.038)
      for (let j = 0; j < 3; j++) mileage(n.miles[j].name, measureKm(n.miles[j].m), 0.266 - j * 0.665)
      break
    case 'span':
      p.colour = umber
      letter('#' + n.style, -1.541, 0.061, 1.514, 1.46)
      letter(n.name, 0.832, 0.269, 3.113, 0.621)
      letter('SPAN  ' + n.span + ' m', 0.841, -0.521, 2.933, 0.34)
      break
    case 'gate':
      p.colour = blue
      header(n.course, n.dir, -1.433, 0.584, 0.879)
      letter('#up', 1.885, 0.545, 0.725, 0.755)
      letter(n.via, 0, -0.489, 4.474, 0.802)
      break
    case 'local':
      letter(n.name, 0, 0.369, 4.118, 0.717)
      letter('DISTRICT', 0, -0.531, 2.107, 0.379)
      letter('#arrow', -1.591, -0.522, 0.6, 0.578, white, 0, true)
      letter('#arrow', 1.591, -0.522, 0.6, 0.578)
      break
    case 'bend':
      clear(ochre)
      letter('#chevron', 0, 0, 0.904, 1.134, black, 0, n < 0)
      break
    case 'speed':
      p.colour = white
      p.edge = ink
      letter('RAMP', 0, 0.525, 0.823, 0.204, ink)
      letter(n, 0, -0.013, 0.867, 0.59, black)
      letter('km/h', 0, -0.542, 0.706, 0.209, ink)
      break
    case 'kilometre':
      p.colour = enamel
      rect(accent[n.course.key], 0, 0.386, 0.566, 0.263, 0.041)
      letter(n.course.code, 0, 0.386, 0.513, 0.171, navy)
      letter('km', 0, 0.041, 0.407, 0.146)
      letter(String(n.k), 0, -0.293, 0.546, 0.248, white)
      break
    default:
      throw Error('Unknown motorway plate ' + p.style)
  }
  return p
  function exitBand(h, d) {
    const w = p.w
    const y = -(p.h - h) * 0.5 + 0.128
    rect(ochre, 0, y, w - 0.279, h, 0.06)
    letter('EXIT', -1.952, y, 1.471, h * 0.451, ink)
    letter(d + ' m', 0.271, y, 2.41, 0.533, ink)
    letter('#take', 2.262, y, 0.837, 0.838, ink)
  }
}
