// Editions are mounted on an A-frame or a pair of rails. The Atlas
// and two district maps are the same relief plates as the street directory.
// Five large photographs come from the station print room, so a negative
// replaced there will change its window print too.
import { ink, ivory, ash, oak, gilt, steel, pair, pick, paper } from './kit.js'
function stack(S, x, y, z, w, seed) {
  const n = 3 + ((seed >>> 3) % 4)
  let v = y
  for (let j = 0; j < n; j++) {
    const col = pick(paper, j * 3 + seed)
    const space = 0.042 + S.r() * 0.026
    const dx = x + S.r() * 0.041 - 0.022
    const wide = w * (0.784 + S.r() * 0.18)
    S.lip(dx, v + space * 0.5, z, wide, space, 0.263, col, 14, 1)
    S.face(dx, v + space * 0.5, z + 0.006, wide * 0.91, space * 0.659, j % 2 ? ivory : col)
    for (let dir of pair)
      S.face(dx + dir * wide * 0.376, v + 0.5 * space, z + 0.014, 0.009, space * 0.612, j % 2 ? ash : gilt)
    if (!(j & 1)) S.face(dx, v + space * 0.561, z + 0.014, wide * 0.533, 0.011, gilt)
    v += space
  }
  return v
}
function shelf(S, x, y, z, w, id) {
  let n = Math.round(w * 14.7)
  let pitch = w / n
  for (let i = 0; i < n; i++) {
    const u = x + (i - (n - 1) * 0.5) * pitch
    const h = 0.278 + S.r() * 0.168
    const f = z + 0.031 * S.r()
    const col = paper[(id + i * 5) & 15]
    S.lip(u, y + 0.5 * h, f, pitch - 0.004, h, 0.21, col, 51, 1)
    S.face(u, y + h * 0.5, f + 0.007, pitch - 0.003, h, ivory, 320 + ((id + 9 * i + (id >>> 7)) & 63))
  }
}
function news(S, x, y, z, k) {
  let h = 0.056 + 0.016 * (k % 5)
  S.lip(x, y + h * 0.5, z, 0.429, h, 0.294, ivory)
  for (let i = 0; i < 6; i++) S.face(x, y + ((i + 0.5) * h) / 6, z + 0.009, 0.407, 0.0037, steel)
  return h
}
function press(S, k, side) {
  const y = 0.319 + 0.185 * S.r()
  S.stand(0, y)
  const large = k === 3 || k === 5
  const x = side * 0.352
  if (large) {
    for (let d of pair) S.lip(x + d * 0.292, y + 0.453, -0.143, 0.031, 0.933, 0.062, S.trim)
    S.plaque(x, y + 0.659, -0.082, 0.786, 1.046, k === 3 ? 303 : 302)
    S.stencil(x, y + 0.147, -0.049, 0.618, 0.113, k === 3 ? 'THE DAILY' : 'FIELD NOTES', ink, 916)
    const a = side * -0.501
    S.lip(a, y + 0.362, -0.186, 0.042, 0.763, 0.061, S.trim)
    S.table(a, y + 0.689, 0.651, 0.054, 0.487)
    let v = 0
    for (let j = 0; j < 3; j++) v += news(S, a, y + 0.689 + v, 0.139 + 0.073 * S.r(), k + j)
    S.plaque(a, y + 0.324, 0.074, 0.382, 0.511, k === 3 ? 302 : 303)
    S.ticket(0.653 * side, y, 0.213, S.key, 2, 4)
  } else {
    S.poles(1.465)
    S.table(0, y + 0.536)
    for (let i = -2; i <= 2; i++) {
      const u = i * 0.342,
        h = y + 0.553
      S.lip(u, h + 0.221, -0.039, 0.296, 0.448, 0.137, ivory)
      S.face(u, h + 0.221, -0.032, 0.296, 0.448, ivory, (i + k) % 2 ? 302 : 303)
      if (i % 2 === 0) S.face(u, h + 0.04, -0.018, 0.317, 0.052, S.wood, 51)
    }
    for (let i = -1; i <= 1; i++) {
      let v = 0
      for (let j = 0; j < 2 + (i % 2 === 0); j++)
        v += news(S, i * 0.522, y + v, 0.114 + 0.094 * S.r(), j + i + 4)
    }
    S.stencil(0, y + 0.471, 0.277, 0.986, 0.139, S.card.brand, S.back, 916)
  }
}
function library(S, k, side) {
  const y = 0.187 + 0.162 * S.r()
  const offset = side * 0.457
  S.poles(1.733, 0.792)
  S.table(0, y)
  S.table(0, y + 0.532)
  S.table(0, y + 1.076)
  for (let j = 0; j < 3; j++) {
    const a = y + j * 0.538
    const type = (j + k) % 4
    if (type === 1 || type === 2) {
      const x = type === 1 ? offset : -offset
      stack(S, x - 0.199, a, 0.149, 0.347, S.key + j)
      stack(S, x + 0.203, a, 0.165, 0.342, S.key + j + 3)
      shelf(S, -x, a, 0.147, 0.776, S.key + 19 * j)
    } else if (type === 0 && k % 2) {
      const h = k === 3
      for (let i = -1; i <= 1; i++)
        S.plaque(i * 0.472, a + 0.253, 0.121, 0.241, 0.411, h ? 72 + i + 1 : 696 + ((i + S.key) & 15))
    } else shelf(S, 0, a, 0.049, 1.673, S.key + 13 * j)
  }
  S.ticket(0.289, y + 0.532, 0.224, S.key, 9, 15)
}
export function books(S) {
  const k = S.variant,
    side = k % 2 ? 1 : -1
  const newsagent = /Daily|News|Press|Stationers/.test(S.card.trade)
  if (newsagent && k !== 2 && k !== 4) press(S, k, side)
  else if (k === 1 || k === 4) {
    const y = 0.223 + 0.19 * S.r()
    S.stand(0, y)
    for (let i of pair) {
      const x = 0.45 * i
      S.lip(x, y + 0.63, -0.171, 0.042, 1.255, 0.056, S.trim)
      S.plaque(x, y + 0.934, -0.091, 0.622, 0.864, i === side ? 302 : k === 1 ? 303 : 74)
      stack(S, x, y, 0.133, 0.537, S.key + (i + 1) * 2)
    }
  } else library(S, k, side)
}
function easel(S, x, y, z, w, h, m, wide = false) {
  const u = w * 0.319,
    top = y + h + 0.11
  for (let sign of pair) {
    S.beam([x + u * sign, 0.014, z - 0.019], [x + u * 0.476 * sign, top, z - 0.089], 0.043, ash, 51)
    S.beam([x + u * sign, 0.021, z - 0.246], [x + u * 0.546 * sign, top - 0.214, z - 0.079], 0.038, oak, 51)
    S.lip(x + u * sign, 0.031, z + 0.022, 0.096, 0.062, 0.311, ink)
  }
  S.table(x, y, w + 0.165, 0.068, 0.23, z - 0.029)
  S.lip(x, top - 0.094, z - 0.032, w * 0.278, 0.042, 0.09, ink)
  S.plaque(x, y + h * 0.5 + 0.036, z + 0.025, w, h, m, wide ? S.wood : S.colour)
}
export function editions(S) {
  const t = S.card.genre,
    k = S.variant
  const route = t === 'travel',
    maps = route || S.card.trade.includes('Map')
  const art = t === 'gallery'
  const key = S.key
  const w = 0.53 + 0.081 * S.r(),
    h = w * 1.75
  const frames = maps ? 72 : art ? 42 : S.card.trade === 'Posters' ? 600 : 664
  const n = maps ? 3 : art ? 5 : 16
  const first = frames + ((key >>> 5) % n),
    next = frames + (((key >>> 5) + 2) % n)
  if ((art || k === 1 || k === 4) && (k % 2 === 1 || k === 4)) {
    const wide = art || !maps
    const id = wide ? (art ? first : 301) : first
    const a = wide ? 1.38 : 0.819
    easel(S, 0, 0.241 + 0.247 * S.r(), 0.023, a, wide ? a * 0.76 : a * 1.747, id, wide)
    S.lip(0, 0.124, 0.177, 0.872, 0.248, 0.07, S.wood, 51)
    S.stencil(0, 0.176, 0.193, 0.867, 0.157, S.card.brand, S.colour, 916)
  } else if (k === 6 && !art) {
    for (let j = -1; j <= 1; j++) {
      const x = 0.539 * j
      S.lip(x, 0.774, -0.185, 0.053, 1.564, 0.056, S.trim)
      S.plaque(x, 1.048, -0.124, 0.391, 0.731, maps ? 73 + j : frames + ((key + j) & 15))
    }
    S.stand(0, 0.47, 1.71)
    for (let j of pair) stack(S, j * 0.453, 0.47, 0.135, 0.512, key + 5 + j)
  } else if (k === 0 || k === 2) {
    const x = k === 0 ? 0.418 : -0.418
    const y = 0.236 + 0.166 * S.r()
    S.stand(0, y)
    const cycle = (id) => (art ? [0.693, 0.529, id] : [w, h, id])
    for (let i of pair) {
      const a = x * i,
        level = y + (i > 0 ? 0.351 : 0.211)
      S.lip(a, y + 0.669, -0.181, 0.041, 1.34, 0.057, S.trim)
      const [u, height, id] = cycle(i === 1 ? first : next)
      S.plaque(a, level + height * 0.5, -0.116, u, height, id)
      if (i === 1) stack(S, a, y, 0.136, 0.512, S.key + 7)
      else {
        S.lip(a, y + 0.111, 0.083, 0.543, 0.222, 0.049, ink)
        S.stencil(a, y + 0.132, 0.097, 0.539, 0.126, maps ? 'ATLAS' : art ? 'EDITION' : 'PRINTS', ink, 916)
      }
    }
  } else {
    const x = k % 2 === 1 ? 0.412 : -0.412
    easel(S, x, 0.256, 0.037, 0.624, 1.114, maps ? first : frames + (key % 16))
    const m = art ? next : route ? 664 + ((key >>> 4) & 15) : maps ? next : 600 + ((key >>> 3) & 15)
    easel(S, -x, 0.478, -0.029, art ? 0.614 : 0.548, art ? 0.468 : 1.041, m, art)
  }
}
