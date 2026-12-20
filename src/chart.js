import { local as inPort } from './cays/book.js'
import { sheetCentre, sheetScale, hints as portHint, streetAt } from './cays/directory.js'
import { printSea } from './cays/seaPaper.js'
import { seaLabels } from './cays/waymarks.js'
import { fairPlan, planCenter, planScale, commonPlan, fairNames } from './peach/survey.js'
import { renderWards, shopWindow, villageMarkers } from './counties/atlas.js'
import { drawSkywalks, pickSpan } from './downtown/atlas.js'
import { motorwayLayer, atlasStops, expressPoint } from './parkway/mapInk.js'
import { bell, exchange, inBorough } from './bell/survey.js'
import { hitShop } from './borough/guides/paper.js'
import { engraving, projected } from './borough/guides/engraving.js'
import { layerFor, districtLabels, placenames, drawCars } from './borough/guides/placeNames.js'
import { alder, paths, overlook, onPier, woodSites, circuitHint } from './alder.js'
import { alignCar } from './zenith.js'
import { pickupSpot, curbside } from './carshare.js'
import { models } from './garage.js'
import { nearbyPlot, premise, shopPin } from './cityPlans.js'
import { trace, distanceTo } from './directions.js'
import { walking, traceWalk } from './borough/guides/walking.js'
import { terraces, supportX } from './viaduct.js'
import { contours } from './contour.js'
import { falls, brook, breadth, trail, walkway } from './ravine.js'
import { tractor } from './tiller.js'
import { park, backstop, tiers, localSeat, rowDepth } from './ballpark.js'
import { address } from './parcels.js'
import {
  C,
  L,
  X,
  Z,
  N,
  homeZ,
  wrap,
  clamp,
  mix,
  shift,
  urban,
  hash,
  piers,
  blocksOf,
  estate,
  farmWays,
} from './land.js'
import { decks, info } from './decks.js'
import { rings, lines } from './transit.js'

const $ = (id) => document.getElementById(id)
const number = (k) => String(k + 1).padStart(2, '0')
const tau = Math.PI * 2
let shaded
function relief(height, cover) {
  // Albedo, water depth and relief come from the same rasters as the game.
  const c = document.createElement('canvas')
  c.width = c.height = N
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(cover, 0, 0, N, N)
  const image = ctx.getImageData(0, 0, N, N)
  const pixels = image.data
  const h = (k) => height[k] * 4 + height[k + 1] / 64 - 256
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = 4 * (i + j * N)
      const y = h(k)
      if (y <= 0) {
        const deep = clamp(-y / 149)
        const coast = clamp(1 + y / 8)
        pixels[k] = 23 - 7 * deep + 28 * coast
        pixels[k + 1] = 79 - 36 * deep + 49 * coast
        pixels[k + 2] = 93 - 32 * deep + 37 * coast
      } else {
        let east = h(4 * (((i + 1) % N) + j * N))
        let south = h(4 * (i + Math.min(N - 1, j + 1) * N))
        let shade = clamp(0.99 + (east + south - 2 * y) * 0.019, 0.48, 1.52)
        let snow = clamp((y - 205) / 261)
        let coast = clamp(1 - y / 5)
        pixels[k] = mix(pixels[k] * 0.73 + 21 + coast * 51, 221, snow) * shade
        pixels[k + 1] = mix(pixels[k + 1] * 0.75 + 29 + coast * 41, 223, snow) * shade
        pixels[k + 2] = mix(pixels[k + 2] * 0.77 + 36 + coast * 24, 217, snow) * shade
      }
    }
  ctx.putImageData(image, 0, 0)
  ctx.fillStyle = '#e3d2b5b8'
  for (let j = -32; j <= 32; j++)
    for (let i = -32; i <= 32; i++) {
      if (urban(i, j)) {
        let x = ((i * X + shift(j * Z)) / C) * N + N / 2
        let y = ((j + 32) * N) / 64
        for (let a = -6; a <= 6; a++)
          for (let b = -6; b <= 6; b++) {
            if (b * a === 0 || hash(i * 13 + a, j * 13 + b, 741) < 0.36) continue
            ctx.fillRect(x + a * 1.27, y + b * 1.17, 1, 0.91)
          }
      }
    }
  return c
}

function labels(places) {
  const home = [
    { name: 'Farmhouse', x: 32, z: homeZ - 29, yaw: 0 },
    { name: 'The barn', x: 40, z: homeZ - 60, yaw: 0 },
    { name: 'West pasture', x: -8.56, z: homeZ + 5.756, yaw: -0.949 },
  ]
  const docks = piers.map((d) => ({ ...d, x: d.x + d.u * 28, z: d.z + d.v * 28 }))
  const sites = [
    ...docks,
    ...woodSites,
    ...terraces.map((d) => ({ x: d.x, z: d.z - 8, name: 'Rail lift', yaw: Math.PI, pitch: 0.31 })),
    { name: 'Dish 01', x: places[3].x + 111, z: places[3].z - 63, yaw: 0, pitch: 0.834 },
    { name: 'Dish 04', x: places[3].x + 360, z: places[3].z - 432, yaw: 0, pitch: 0.863 },
    { name: 'Cliff walk', x: falls.x - 15, z: falls.z + walkway, yaw: 1.15, pitch: 0.14 },
    { name: 'Upper spring', x: falls.x + 36.48, z: falls.z + 87.44, yaw: -1.198, pitch: -0.086 },
  ]
  for (const i of [1, 5]) {
    const { x, z } = places[i]
    const deck = decks[i === 1 ? 0 : 1]
    const start = info(deck)
    sites.push({
      name: i === 1 ? 'Tower lift' : 'Bridge lift',
      x: start.x + start.u * 3.8,
      z: start.z + start.v * 3.8,
      yaw: deck.angle - Math.PI / 2,
    })
    sites.push({
      name: i === 1 ? 'Orbit café' : 'Ridgeline Bakery',
      x: x + 64 + shift(z - 16.6) - shift(z),
      z: z - 7.31,
      yaw: 0,
    })
  }
  const pin = {
    local: true,
    name: 'Tractor',
    pitch: -0.097,
    get x() {
      return tractor.x - 2.11 * Math.cos(tractor.heading - Math.PI)
    },
    get z() {
      return tractor.z - 2.11 * Math.sin(tractor.heading - Math.PI)
    },
    get yaw() {
      return tractor.heading - Math.PI / 2
    },
  }
  return [...[...sites, ...home].map((d) => ({ pitch: 0.04, ...d, local: true })), pin]
}
import { ports, courseLength, sampleAirway } from './airroute.js'
const airway = ports.map((d) =>
  Array.from({ length: 321 }, (_, j) => sampleAirway(d.index, (courseLength(d.index) * j) / 320)),
)
export function atlasRelief(U) {
  if (!shaded) shaded = relief(U.height.value.image.data, U.biomes.value.image)
  return shaded
}
export function chart({ U, p, places, initial, selected, local }) {
  const map = $('map'),
    ctx = map.getContext('2d')
  atlasRelief(U)
  const locals = labels(places)
  const w = map.width,
    h = map.height,
    cx = w * 0.5,
    cy = h * 0.5
  let centerX = local?.x ?? 0,
    centerZ = local?.z ?? 0,
    zoom = local?.zoom ?? 1
  let layer = layerFor(initial) || 'outings',
    city
  const bar = $('cityLayers'),
    pilot = $('seaLayers')
  let sheet = initial.sheet || 'sights'
  const waters = (pad = 0) => inPort(centerX, centerZ, 193 + pad)
  const seaView = () => zoom >= 34.7 && waters(148)
  const portOverview = () => center(sheetCentre, sheetScale)
  const preview = $('streetPreview'),
    onFoot = $('footPreview'),
    byRoad = $('drivePreview')
  let walk,
    showFoot = true
  // Tapping either distance also fits the whole walk or drive. Include
  // every bend. Two near addresses can be on opposite sides of the tracks.
  function frameTrip(foot) {
    showFoot = foot
    if (!walk) return draw()
    let left = Math.min(p.x, choice.x),
      top = Math.min(p.z, choice.z)
    let right = Math.max(p.x, choice.x),
      bottom = Math.max(p.z, choice.z)
    const from = foot ? walk.frame.origin || bell : bell
    const points = foot ? walk.frame.line.points : trip?.ink
    const distances = foot && walk.frame.line.metres
    if (points)
      for (let i = 0; i < points.length; i++) {
        if (distances && distances[i] < walk.s) continue
        const x = points[i][0] + from.x,
          z = points[i][1] + from.z
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, z)
        bottom = Math.max(bottom, z)
      }
    const s = clamp(
      Math.min((C * 0.753) / (right - left + 14), (L * 0.576) / (bottom - top + 13)),
      20,
      1024,
    )
    center({ x: (left + right) * 0.5, z: (top + bottom) * 0.5 - (0.027 * L) / s }, s)
  }
  onFoot.onclick = () => frameTrip(true)
  byRoad.onclick = () => frameTrip(false)
  const limit = () =>
    inBorough(centerX, centerZ, 146) || fairPlan(centerX, centerZ) || waters() ? 1024 : 128
  const cityOverview = () => center({ x: bell.x - 185, z: bell.z }, 37.35)
  const lineOverview = () => center({ x: bell.x - 484, z: bell.z }, 57.3)
  const rescale = () => (map.clientWidth ? clamp(586 / map.clientWidth, 1, 2.09) : 1)
  let pending = 0
  function redraw() {
    if (!pending)
      pending = requestAnimationFrame(() => {
        pending = 0
        if (map.getClientRects().length) draw()
      })
  }
  const locateHere = () =>
    inPort(p.x, p.z)
      ? center(p, Math.max(zoom, 156))
      : fairPlan(p.x, p.z)
        ? center(planCenter, planScale)
        : center(p, inBorough(p.x, p.z) ? Math.max(zoom, 108) : clamp(zoom, 16, 128))
  let choice = initial,
    targets = [],
    trip
  const px = (x) => cx + (wrap(x - centerX) * zoom * w) / C
  const py = (z) => cy + ((z - centerZ) * zoom * h) / L
  const wx = (x) => wrap(centerX + ((x - cx) * C) / (w * zoom))
  const wz = (y) => clamp(centerZ + ((y - cy) * L) / (h * zoom), -49980, 49980)
  function bounded() {
    centerX = wrap(centerX)
    if (zoom > 128 && !inBorough(centerX, centerZ, 350) && !fairPlan(centerX, centerZ, 88) && !waters(166))
      zoom = 128
    centerZ = clamp(centerZ, -L * 0.5 * (1 - 1 / zoom), L * 0.5 * (1 - 1 / zoom))
  }
  function line(x, y, a, b) {
    ctx.moveTo(x, y)
    ctx.lineTo(a, b)
  }
  function path(col, width, dash = []) {
    ctx.lineWidth = width
    ctx.strokeStyle = col
    ctx.setLineDash(dash)
    ctx.stroke()
    ctx.setLineDash([])
  }
  function disk(x, y, r, color, edge, width = 3) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    if (color) {
      ctx.fillStyle = color
      ctx.fill()
    }
    if (edge) path(edge, width)
  }
  function tag(text, x, y, color = '#f6faff', scale = 1) {
    ctx.font = '600 ' + Math.round(24 * scale) + 'px Arial'
    const width = ctx.measureText(text).width + 33
    const left = clamp(x - width / 2, 10, w - width - 10)
    ctx.beginPath()
    ctx.roundRect(left, y - 20 * scale, width, 40 * scale, 12)
    ctx.fillStyle = 'rgba(9,24,32,.91)'
    ctx.fill()
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.fillText(text, left + width / 2, y + 8 * scale)
    return [left, y - 20 * scale, width, 40 * scale]
  }
  function cableRoute() {
    // With the inner surface unrolled the projection of the straight
    // tramway is curved, especially where it crosses above Helios.
    const active = choice.zenith != null || p.tram
    if (!active && zoom < 5) return
    const sample = (lo, hi) => {
      ctx.beginPath()
      let previous = -1e8
      for (let i = 0; i <= 184; i++) {
        const q = alignCar(lo + ((hi - lo) * i) / 184)
        const x = px(q.x),
          y = py(q.z)
        if (Math.abs(previous - x) > w * zoom * 0.42) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
        previous = x
      }
    }
    sample(0, 1)
    path('#11252b95', active ? 10 : 5)
    path(active ? '#9ef1d8' : '#7cdac0c9', active ? 6 : 2.3, active ? [] : [10, 8])
    if (p.tram) {
      sample(p.tram.from, p.tram.pose.f)
      path('#ffd696', 5)
    }
    if (active)
      for (let j = 1; j < 9; j++) {
        const q = alignCar(j / 9),
          x = px(q.x),
          y = py(q.z)
        disk(x, y, 5.13, '#d9fff4', '#154b4e', 2.73)
      }
  }
  function frameWood() {
    center({ x: alder.x + 360, z: alder.z + 306 }, 122)
  }
  function trailPaths() {
    if (
      zoom < 13 ||
      Math.abs(wrap(centerX - alder.x - 352)) > C / (zoom * 2) + 364 ||
      Math.abs(centerZ - alder.z - 310) > L / (zoom * 2) + 320
    )
      return
    for (const route of paths) {
      ctx.beginPath()
      let first = true
      for (const q of route.vertices) {
        if (first) ctx.moveTo(px(q.x), py(q.z))
        else ctx.lineTo(px(q.x), py(q.z))
        first = false
      }
      if (route.index === 3) {
        const a = onPier(0, overlook.end)
        ctx.lineTo(px(a.x), py(a.z))
      }
      ctx.lineJoin = 'round'
      const width = (route.index === 1 ? 6.2 : 5.2) * Math.min(1, zoom / 62)
      path('#122821eb', width + 4.1)
      path(route.colour, width)
      ctx.lineJoin = 'miter'
    }
  }
  function flightPath() {
    const port = choice.air ?? p.plane?.port
    if (port == null) return
    const points = airway[port]
    const partial = p.plane?.port === port ? p.plane?.course : null
    const at = partial == null ? -1 : Math.floor(((points.length - 1) * partial) / courseLength(port))
    const arc = (n) => {
      ctx.beginPath()
      let previous = -1e8
      for (let i = 0; i <= n; i++) {
        const x = px(points[i].x),
          y = py(points[i].z)
        if (Math.abs(previous - x) > w * zoom * 0.42) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
        previous = x
      }
    }
    arc(points.length - 1)
    path('#0a272cbe', 11)
    path('#ffda79', 5.15, [15, 6])
    if (at > 0) {
      arc(at)
      path('#baf8da', 6.11)
    }
    if (zoom > 4)
      for (const n of [58, 95, 127, 159, 191, 226, 266]) {
        const q = points[n]
        ctx.save()
        ctx.translate(px(q.x), py(q.z))
        ctx.rotate(q.yaw)
        ctx.beginPath()
        ctx.moveTo(0, -14)
        ctx.lineTo(9, 9)
        ctx.lineTo(0, 6)
        ctx.lineTo(-9, 9)
        ctx.closePath()
        ctx.fillStyle = n < at ? '#d6ffdf' : '#ffebb7'
        ctx.fill()
        path('#1b3a3d', 2.41)
        ctx.restore()
      }
  }
  function frameAirway(n) {
    const q = airway[n][156]
    const d = ports[n]
    center({ x: d.x + 0.488 * wrap(q.x - d.x), z: d.z + 0.484 * (q.z - d.z) }, n ? 11.25 : 9.882)
  }
  function route() {
    const foot = !!walk && (showFoot || !trip)
    const showWalk = walk?.frame.canal ? seaView() : !!city
    preview.hidden = !walk || !showWalk
    if (!preview.hidden) {
      onFoot.setAttribute('aria-pressed', String(foot))
      byRoad.setAttribute('aria-pressed', String(!foot))
      byRoad.hidden = !trip
      onFoot.lastElementChild.textContent = distanceTo(walk.remaining)
      if (trip) byRoad.lastElementChild.textContent = distanceTo(trip.total)
    }
    if (foot && showWalk) {
      ctx.save()
      ctx.translate(cx, cy)
      traceWalk(ctx, walk, centerX, centerZ, (w * zoom) / C, (h * zoom) / L, 5.524, true)
      ctx.restore()
      return
    }
    if (p.plane && choice.air != null) return
    if (p.tram && choice.zenith != null) return
    if (trip) {
      ctx.save()
      ctx.translate(cx, cy)
      trace(ctx, trip, centerX, centerZ, (w * zoom) / C, (h * zoom) / L, cx, cy, 5.8)
      ctx.restore()
      ctx.beginPath()
      for (const [a, b] of [
        [p, trip.origin],
        [trip.stop, choice],
      ]) {
        for (let k = -1; k <= 1; k++) {
          const x = px(a.x) + w * zoom * k
          line(x, py(a.z), x + (wrap(b.x - a.x) * w * zoom) / C, py(b.z))
        }
      }
      path('#152328b7', 7)
      path('#fff3d3', 4, [11, 7])
      for (const pt of [trip.origin, trip.stop]) {
        disk(px(pt.x), py(pt.z), 7, '#fff0d8', '#412b13', 2)
      }
      return
    }
    const dx = wrap(choice.x - p.x)
    const length = ((dx * w) / C) * zoom
    ctx.beginPath()
    for (let k of [-1, 0, 1]) {
      let x = px(p.x) + k * w * zoom
      line(x, py(p.z), x + length, py(choice.z))
    }
    path('#1d201db3', 6)
    path('#fdd090', 3.6, [14, 11])
  }
  function roads() {
    const k = (w * zoom) / C
    const xMin = centerX - (C / zoom) * 0.5,
      xMax = centerX + (C / zoom) * 0.5
    const zMin = centerZ - (L / zoom) * 0.5,
      zMax = centerZ + (L / zoom) * 0.5
    const a = Math.floor(xMin / X) - 1,
      b = Math.ceil(xMax / X) + 1
    const c = Math.floor(zMin / Z),
      d = Math.ceil(zMax / Z)
    const sx = (x) => (x - centerX) * k + cx
    const step = clamp(120 / k, 7, 104)
    renderWards(ctx, a, b, c, d, sx, py, k, zoom, w, h)
    if (zoom >= 13) {
      for (let j = c; j <= d; j++)
        for (let i = a; i <= b; i++) {
          const z = j * Z
          let town = urban(i, j)
          if (town) {
            ctx.beginPath()
            for (let u = -6; u <= 6; u++) {
              if (!u) continue
              let y = z + (u - 0.5 * Math.sign(u)) * 56
              let x = i * X + shift(y)
              line(sx(x - 382), py(y), sx(x + 382), py(y))
              x = i * X + (u - 0.5 * Math.sign(u)) * 64
              ctx.moveTo(sx(x + shift(z - 335)), py(z - 335))
              for (let y = z - 299; y <= 335 + z; y += 35) ctx.lineTo(sx(x + shift(y)), py(y))
            }
            path('#d8d9bfab', Math.max(1.2, k * 7))
            for (const { a, b, w, d, h, u, v } of blocksOf(i, j)) {
              if (a < xMin - 62 || a > xMax + 62) continue
              const x = sx(a) - w * k * 0.5,
                y = py(b) - d * k * 0.5
              const s = Math.min(29, h * 0.294) * k
              ctx.beginPath()
              ctx.moveTo(x, y)
              ctx.lineTo(x - s, y + s)
              ctx.lineTo(x - s, y + d * k + s)
              ctx.lineTo(x + w * k - s, y + d * k + s)
              ctx.lineTo(x + w * k, y + d * k)
              ctx.closePath()
              ctx.fillStyle = '#12242b77'
              ctx.fill()
              const shop = zoom >= 51 ? premise(i, j, u, v) : null
              ctx.fillStyle = shop
                ? ['#254458', '#844938', '#164f43', '#8f5723'][shop.kind]
                : h > 65
                  ? '#e9e2cf'
                  : '#d6c6ab'
              ctx.fillRect(x, y, w * k, d * k)
              if (!shop) {
                ctx.fillStyle = '#75685390'
                ctx.fillRect(x + w * k * 0.54, y + d * k * 0.44, w * k * 0.29, d * k * 0.38)
              } else {
                if (shop.lift) {
                  ctx.fillStyle = '#ffcf84'
                  ctx.fillRect(x, y, w * k, Math.min(5, k * 3.12))
                }
                if (zoom >= 96) {
                  ctx.fillStyle = '#fffff7'
                  ctx.textAlign = 'center'
                  ctx.font = 'bold ' + Math.min(24, Math.floor(Math.min(w, d) * k * 0.566)) + 'px Arial'
                  ctx.fillText('GBWM'[shop.kind], sx(a), py(b) + 6.5)
                }
              }
            }
            if (zoom > 42) {
              ctx.fillStyle = '#d2b18d'
              for (let n = -3; n <= 3; n++)
                if (n)
                  for (let side of [-1, 1]) {
                    const y = z + side * 16.6
                    const x = i * X + shift(y) + n * 64
                    const key = Math.floor(hash(i & 63, j * 11 + n, side * 704) * 1024)
                    if (Math.abs(n) < 2 || key % 4)
                      ctx.fillRect(sx(x - 8.2), py(y - 5.6), 16.4 * k, 11.2 * k)
                  }
            }
          }
          if (zoom < 27) continue
          for (let u = -16; u <= 16; u++)
            for (let side of [-1, 1]) {
              const place = address(i, j, u, side)
              if (!place) continue
              const x = sx(place.x),
                y = py(place.z)
              if (zoom > 48) {
                ctx.fillStyle = '#b0a67f'
                ctx.fillRect(x - (side > 0 ? place.depth : 0) * k, y - 1.3 * k, place.depth * k, 2.6 * k)
              }
              ctx.fillStyle = place.open ? '#e1caaa' : '#cda77d'
              ctx.fillRect(x - 4.5 * k, y - 5.5 * k, k * 9, k * 11)
            }
        }
    }
    ctx.beginPath()
    for (let j = c; j <= d; j++) line(0, py(j * Z), w, py(j * Z))
    for (let i = a; i <= b; i++) {
      let x = i * X
      ctx.moveTo(sx(x + shift(zMin)), 0)
      for (let z = zMin + step; z < zMax + step; z += step) ctx.lineTo(sx(x + shift(z)), py(z))
    }
    path('#403e37bf', Math.max(2.9, 12 * k))
    path('#efdbafec', Math.max(1.65, 9 * k))
    if (zoom >= 29) drawSkywalks(ctx, a, b, c, d, sx, py, k, choice)
    if (zoom > 12) {
      ctx.beginPath()
      if (py(park.centre) > -126 * k && py(park.centre) < h + 126 * k) {
        const H = (u, v) => [sx(park.x + u), py(park.z + v)]
        ctx.fillStyle = '#4a8654'
        ctx.beginPath()
        ctx.moveTo(...H(0, -12))
        for (let i = -24; i <= 24; i++) {
          const r = (i * Math.PI) / 96,
            b = backstop(r)
          ctx.lineTo(...H(Math.sin(r) * b, Math.cos(r) * b))
        }
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = '#f2e3bb'
        ctx.lineWidth = Math.min(3, 0.5 + k * 0.7)
        ctx.stroke()
        ctx.fillStyle = '#8e5136'
        for (let s of tiers) {
          ctx.beginPath()
          ctx.moveTo(...H(...localSeat(s, -s.width * 0.5, 0)))
          ctx.lineTo(...H(...localSeat(s, s.width * 0.5, 0)))
          ctx.lineTo(...H(...localSeat(s, s.width * 0.5, s.rows * rowDepth)))
          ctx.lineTo(...H(...localSeat(s, -s.width * 0.5, s.rows * rowDepth)))
          ctx.closePath()
          ctx.fill()
        }
        ctx.beginPath()
        for (let [u, v] of [
          [0, 0],
          [-19.4, 19.4],
          [0, 38.79],
          [19.4, 19.4],
        ])
          ctx.lineTo(...H(u, v))
        ctx.closePath()
        ctx.stroke()
      }
      ctx.beginPath()
      for (let lane of farmWays)
        for (let i = 0; i < lane.length; i++) {
          const [x, z] = lane[i]
          ctx[i === 0 ? 'moveTo' : 'lineTo'](px(x), py(homeZ + z))
        }
      path('#d1ac74', Math.max(1.27, 3.67 * k))
      for (let [x, z, a, b] of estate) {
        ctx.fillStyle = '#322d286e'
        ctx.fillRect(px(x - a) - 2 * k, py(z - b) + 2 * k, a * 2 * k, b * 2 * k)
        ctx.fillStyle = a > 10 ? '#da9c75' : '#f0dbb7'
        ctx.fillRect(px(x - a), py(z - b), a * 2 * k, b * 2 * k)
      }
      ctx.beginPath()
      for (let d of piers) {
        const x = px(d.x),
          y = py(d.z)
        line(x, y, x + d.u * 58 * k, y + d.v * 58 * k)
        line(
          x + (34 * d.u - 26 * d.v) * k,
          y + (34 * d.v + 26 * d.u) * k,
          x + (34 * d.u + 26 * d.v) * k,
          y + (34 * d.v - 26 * d.u) * k,
        )
      }
      path('#eac296', Math.max(3, k * 4.5))
      ctx.beginPath()
      for (const d of terraces) line(px(d.x), py(d.z - 320), px(d.x), py(d.z))
      path('#e7d8b1', Math.max(1.4, k * 5.2))
      for (let d of decks) {
        let x = px(d.x),
          y = py(d.z)
        if (d.railside) {
          ctx.fillStyle = '#aec3ca'
          ctx.fillRect(x - 65 * k, y - 9 * k, 117 * k, 62 * k)
          ctx.fillStyle = '#207383'
          ctx.fillRect(x - 65 * k, y + 44 * k, 117 * k, 8 * k)
        } else if (d.id === 'south') {
          ctx.fillStyle = '#d9e8eb'
          ctx.fillRect(x - 49 * d.scale * k, y - 24 * k, 98 * d.scale * k, 54 * k)
          ctx.fillStyle = '#cb683d'
          ctx.fillRect(x - 10 * d.scale * k, y + 5 * k, 20 * d.scale * k, 41 * k)
          ctx.fillStyle = '#2c606f'
          ctx.fillRect(x - 2.4 * k, y - 33 * k, 4.8 * k, 10 * k)
        } else if (d.id === 'cassini') {
          ctx.fillStyle = '#c1e4ef'
          ctx.fillRect(x - 74 * d.scale * k, y - 21 * k, 148 * d.scale * k, 42 * k)
          ctx.fillStyle = '#cf8550'
          ctx.fillRect(x - 2 * k, y + 21 * k, 4 * k, 10 * k)
        } else if (d.id === 'aurora') {
          disk(x, y, 35 * k, '#1c3942bb', '#f9e4c3', Math.max(2, 4 * k))
          disk(x, y, 14 * k, '#df9f5f')
        } else {
          ctx.fillStyle = '#f9e4c3'
          ctx.fillRect(x - 8 * k, y - 8 * k, 138 * k, 16 * k)
          for (let u of [0, 122]) {
            ctx.fillStyle = '#be834b'
            ctx.fillRect(x + (u - 14) * k, y - 14 * k, 28 * k, 28 * k)
          }
        }
      }
    }
  }
  function transit() {
    for (const [i, z] of rings.entries()) {
      let y = py(z)
      if (zoom >= 11) {
        for (let n = -16; n < 16; n++) {
          const sx = (w * zoom) / C,
            sy = (h * zoom) / L,
            x = px(supportX(n))
          ctx.fillStyle = '#334455a8'
          ctx.fillRect(x - 82 * sx, y - 204.5 * sy, 164 * sx, 409 * sy)
          ctx.fillStyle = '#a8bdcb8a'
          ctx.fillRect(x - 65.5 * sx, y - 190 * sy, 131 * sx, 380 * sy)
        }
      }
      if (y < -14 || y > h + 14) continue
      ctx.beginPath()
      line(0, y, w, y)
      path('#163037a6', 6)
      path('#7bd9e3', 3.2, [14, 6])
      if (zoom > 2) tag(lines[i], 133, y - 28, '#a6ecf3', 0.91)
    }
  }
  function natureTrail() {
    const x0 = px(falls.x),
      y0 = py(falls.z)
    const sx = (w * zoom) / C,
      sz = (h * zoom) / L
    if (zoom < 9 || x0 < -128 * sx || x0 > w + 128 * sx || y0 < -151 * sz || y0 > h + 140 * sz) return
    const pin = (x, z) => ctx.lineTo(x0 + x * sx, y0 + z * sz)
    ctx.beginPath()
    pin(-34, -107)
    pin(-32, -49)
    pin(-27, -13)
    pin(-11, -3)
    for (let v = 0; v <= 128; v += 2) pin(brook(v) - breadth(v), v)
    for (let v = 128; v >= 0; v -= 2) pin(brook(v) + breadth(v), v)
    pin(29, -16)
    pin(28, -62)
    pin(35, -87)
    pin(59, -116)
    ctx.fillStyle = '#0e5663'
    if (zoom < 20) ctx.fill()
    ctx.beginPath()
    pin(-40, falls.bridge)
    pin(-40, walkway)
    pin(40, walkway)
    pin(40, falls.bridge)
    for (let v = -48; v < 78; v += 3) pin(trail(v), v)
    path('#e7cd9f', Math.max(1.5, 1.6 * sx))
    ctx.beginPath()
    pin(-falls.span, falls.bridge)
    pin(falls.span, falls.bridge)
    path('#664629', Math.max(3, 4.8 * sx))
    path('#fcdfb4', Math.max(1, 3 * sx))
    ctx.beginPath()
    pin(-12, -11)
    pin(12, -11)
    path('#e7faff', Math.max(2, 5 * sz))
  }
  function instrument() {
    const max = (C / zoom) * 0.222,
      decade = Math.pow(10, Math.floor(Math.log10(max)))
    const metres = (max >= 5 * decade ? 5 : max >= 2 * decade ? 2 : 1) * decade
    let length = (metres * w * zoom) / C
    ctx.fillStyle = '#10242cbd'
    ctx.beginPath()
    ctx.roundRect(18, h - 103, Math.max(177, length + 42), 83, 17)
    ctx.fill()
    ctx.fillStyle = '#fff7e6'
    ctx.textAlign = 'left'
    ctx.font = '600 26px monospace'
    ctx.fillText(metres >= 1000 ? metres / 1000 + ' km' : metres + ' m', 39, h - 68)
    ctx.beginPath()
    ctx.moveTo(39, h - 53)
    ctx.lineTo(39, h - 40)
    ctx.lineTo(39 + length, h - 40)
    ctx.lineTo(39 + length, h - 53)
    path('#fff7e6', 3)
  }
  function draw() {
    if (pending) {
      cancelAnimationFrame(pending)
      pending = 0
    }
    bounded()
    city = projected(px, py, zoom, w, h)
    const showLayers = !!city?.active
    bar.hidden = !showLayers
    if (showLayers)
      for (let b of bar.children) {
        const value = String(layer === b.dataset.layer)
        if (b.getAttribute('aria-pressed') !== value) b.setAttribute('aria-pressed', value)
      }
    const fair = zoom >= 175 && fairPlan(centerX, centerZ, 56)
    const sea = seaView()
    pilot.hidden = !sea
    if (sea)
      for (const b of pilot.children) {
        const state = String(b.dataset.sheet === sheet)
        if (b.getAttribute('aria-pressed') !== state) b.setAttribute('aria-pressed', state)
      }
    const hint = sea
      ? portHint[sheet]
      : fair
        ? 'Select an attraction, then travel there or set a bearing. Use X to join.'
        : showLayers
          ? districtLabels[layer]
          : choice.deck === 'south'
            ? 'Use X at the rail to launch the survey craft. R skips the guided flight. X in orbit guides you back to the terminal.'
            : choice.hike
              ? circuitHint
              : choice.air != null && p.plane?.port === choice.air
                ? 'The dashed line shows the sightseeing circuit. Green shows your progress. X returns to the dock.'
                : choice.air != null
                  ? 'Board the floatplane with X, then press R for the sightseeing circuit. Steer to take over.'
                  : choice.zenith != null
                    ? 'Zenith Tram · 34.5 km across the cylinder. Travel to the platform, then choose Board tram.'
                    : zoom >= 91
                      ? 'G gallery · B books · W garden · M market · P car. Gold marks a roof. Teal paths are skywalks.'
                      : 'Colored lines mark motorways. Zoom in to visit bridges, exits, shops and parked cars.'
    if ($('mapHint').textContent !== hint) $('mapHint').textContent = hint
    const sx = cx - (centerX * w * zoom) / C,
      sy = cy - (centerZ * h * zoom) / L
    ctx.clearRect(0, 0, w, h)
    for (let i of [-1, 0, 1]) {
      let x = sx + (i - 0.5) * w * zoom
      if (x > w || x + w * zoom < 0) continue
      ctx.drawImage(shaded, x, sy - h * 0.5 * zoom, w * zoom + 0.25, h * zoom)
    }
    contours(ctx, zoom, centerX, centerZ, w, h)
    if (zoom >= 3.75) roads()
    else {
      ctx.beginPath()
      for (let i = 0; i < 16; i++) {
        let x = px((i / 16 - 0.5) * C),
          y = py((i / 16 - 0.5) * L)
        line(x, 0, x, h)
        line(0, y, w, y)
      }
      path('#d0e2cc48', 1.45)
    }
    commonPlan(ctx, px, py, zoom)
    printSea(ctx, px, py, zoom, sea ? sheet : null, p)
    engraving(ctx, city, layer, choice)
    transit()
    const motorwayView = motorwayLayer(ctx, p, centerX, centerZ, zoom, w, h)
    if (city?.active && layer === 'transit') drawCars(ctx, city, p, px, py)
    cableRoute()
    flightPath()
    natureTrail()
    trailPaths()
    route()
    const fontScale = city?.active || fair || sea ? rescale() : 1
    const size = city?.active
      ? 26 * Math.sqrt(fontScale)
      : matchMedia('(max-width:680px)').matches
        ? 34
        : 26
    targets = []
    const tx = px(choice.x),
      ty =
        Math.abs(choice.z) > 49900 && py(choice.z) > -1
          ? Math.min(h - size - 3, Math.max(size + 3, py(choice.z)))
          : py(choice.z)
    const nameScale = 1.1 * fontScale
    const lineTag = city?.active && layer === 'transit' && choice.stop != null
    const edgeLabel =
      sea &&
      choice.canal &&
      (!choice.local ||
        (choice.sheet === sheet && (choice.sight != null || choice.ferry != null || choice.isle != null)))
    const cover = edgeLabel || (city?.active && layer === 'transit' && choice === exchange)
    const tagWidth = 34 + (choice.name?.length || 12) * 13.671 * nameScale
    const labelX = lineTag ? tx + (tx > cx ? -1 : 1) * (size + tagWidth * 0.5 + 19) : tx
    const labelY = lineTag ? ty : ty + (ty > 123 * fontScale ? -1 : 1) * (size + 47 * fontScale)
    let labels = cover ? [] : [{ x: labelX, y: labelY, w: tagWidth, h: 45 * nameScale }]
    if (city?.active || sea) {
      if (sea && !cover) labels.push({ x: tx, y: ty, w: (size + 9) * 2, h: (size + 9) * 2 })
      const ratio = w / (map.clientWidth || w)
      for (let el of sea
        ? [pilot, $('zoomIn').parentElement, map.parentElement.querySelector('.north'), preview]
        : [bar, $('zoomIn').parentElement]) {
        if (!el || el.hidden) continue
        const r = el.getBoundingClientRect(),
          box = map.getBoundingClientRect()
        labels.push({
          x: (r.x + r.width * 0.5 - box.x) * ratio,
          y: (r.y + r.height * 0.5 - box.y) * ratio,
          w: r.width * ratio,
          h: r.height * ratio,
        })
      }
    }
    const avoid = (x, y, w, h) =>
      labels.some(
        (b) => Math.abs(b.x - x) < (w + b.w) * 0.5 + 12 && Math.abs(b.y - y) < (h + b.h) * 0.5 + 6,
      )
    // Reserve space for the chosen pin first, then merge close sites
    // until the zoom level can separate them.
    const markers = [...places.entries()].sort((a, b) => Number(b[1] === choice) - Number(a[1] === choice))
    for (const [i, q] of markers) {
      const x = px(q.x),
        y =
          Math.abs(q.z) > 49900 && py(q.z) > -1
            ? Math.min(h - size - 3, Math.max(size + 3, py(q.z)))
            : py(q.z)
      const v = q === choice
      if (sea && q.canal) continue
      if (q === exchange && (cover || (city?.active && !v && (zoom > 82 || layer !== 'outings')))) continue
      if (x < -size || y < -size || x > w + size || y > h + size) continue
      if (!v && targets.some((t) => Math.hypot(x - t.x, y - t.y) < 2 * size + 7)) continue
      disk(x, y, size, v ? '#ffcf84' : '#0e2731ef', v ? '#293c41' : '#ededdaaa', 2.32)
      ctx.fillStyle = v ? '#10242b' : '#f6f4ea'
      ctx.textAlign = 'center'
      ctx.font = 'bold ' + Math.round(size * 0.88) + 'px monospace'
      ctx.fillText(number(i), x, y + size * 0.3)
      targets.push({ x, y, q, size: size + 8 })
      labels.push({ x, y, w: 2 * size, h: 2 * size })
      if (zoom >= 2.5 && !v && !avoid(x, y + size + 32, 179, 40)) {
        tag(q.name, x, y + size + 32)
        labels.push({ x, y: y + size + 32, w: 212, h: 40 })
      }
    }
    if (sea) seaLabels({ ctx, px, py, zoom, sheet, choice, targets, labels, disk, w, h, scale: fontScale })
    if (fair) fairNames({ ctx, px, py, zoom, choice, targets, labels, disk, tag, scale: fontScale })
    if (zoom > 7.9) {
      for (const q of locals) {
        let x = px(q.x),
          y = py(q.z)
        if (x < 6 || x > w - 6 || y < 10 || y > h - 6) continue
        if (q !== choice && targets.some((t) => !t.q.local && Math.hypot(t.x - x, t.y - y) < size + 12))
          continue
        disk(x, y, 10, '#8be5ce', '#10252f', 3)
        targets.push({ x, y, q, size: 24 })
        if (q === choice) continue
        const width = 44 + q.name.length * 12
        let side = x < cx ? -1 : 1
        for (let [dx, dy] of [
          [0, -43],
          [0, 43],
          [side * (width / 2 + 29), 0],
          [-side * (width / 2 + 29), 0],
          [side * (width / 2), -58],
          [side * (width / 2), 58],
        ]) {
          let a = x + dx,
            b = y + dy
          if (a < width / 2 + 8 || a > w - width / 2 - 8 || b < 25 || b > h - 25 || avoid(a, b, width, 40))
            continue
          if (
            locals.some(
              (o) => o !== q && Math.abs(px(o.x) - a) < width / 2 + 12 && Math.abs(py(o.z) - b) < 31,
            )
          )
            continue
          ctx.beginPath()
          line(x, y, a, b)
          path('#b4ffedb7', 2)
          let rect = tag(q.name, a, b, '#b4ffed', 0.98)
          labels.push({ x: a, y: b, w: width, h: 41 })
          targets[targets.length - 1].rect = rect
          break
        }
      }
    }
    if (!city?.active)
      villageMarkers({
        zoom,
        centerX,
        centerZ,
        w,
        h,
        k: (w * zoom) / C,
        choice,
        targets,
        labels,
        avoid,
        px,
        py,
        disk,
        tag,
      })
    if (city?.active)
      placenames({
        ctx,
        view: city,
        layer,
        p,
        selection: choice,
        labels,
        targets,
        avoid,
        size,
        w,
        h,
        px,
        py,
        fontScale,
      })
    if (zoom >= 91 || (city?.active && layer === 'cars' && zoom >= 36)) {
      const vehicles = curbside(centerX, centerZ, C / (zoom * 2), L / (zoom * 2))
      vehicles.sort((a, b) => Number(b.moved || false) - Number(a.moved || false))
      for (let car of vehicles) {
        const x = px(car.x),
          y = py(car.z)
        const picked = choice.vehicle === car.id
        if (sea && car.canal && sheet !== 'streets' && !picked && !car.moved) continue
        if (sea && car.canal && !picked && avoid(x, y, 21, 21)) continue
        if (city?.active && layer !== 'cars' && !picked && !car.moved && inBorough(car.x, car.z)) continue
        const radius =
          city?.active && layer === 'cars'
            ? picked || car.moved
              ? 25.436
              : 18.14
            : car.moved || picked
              ? 17
              : 11.3
        if (!picked && targets.some((t) => Math.hypot(t.x - x, t.y - y) < t.size + radius - 3)) continue
        const name = models[(car.colour >> 4) & 7]
        const q = {
          ...pickupSpot(car),
          name: (car.moved ? 'Parked · ' : 'Shared · ') + name,
          kind: 'Shared car',
        }
        disk(x, y, radius, car.moved || picked ? '#ffd18d' : '#a2e6fb', '#152c33', 2.3)
        ctx.textAlign = 'center'
        ctx.font = 'bold ' + Math.round(radius * 1.42) + 'px Arial'
        ctx.fillStyle = '#132f3c'
        ctx.fillText('P', x, y + radius * 0.485)
        targets.push({ x, y, q, size: radius + 5.3 })
      }
    }
    if (!city?.active) atlasStops(ctx, motorwayView, targets, size, labels)
    if (!cover && tx >= 0 && ty >= 0 && tx <= w && ty <= h) {
      if (!choice.name) disk(tx, ty, 9, '#ffcf84', '#0e2634')
      disk(tx, ty, size + 10, null, '#ffcf84', 4.35)
    }
    const ox = px(p.x),
      oy = py(p.z)
    ctx.save()
    const ring = targets.find((t) => !t.q.local && Math.hypot(t.x - ox, t.y - oy) < size * 1.45)
    if (ring) {
      ctx.translate(ring.x, ring.y)
      ctx.rotate(p.plane ? p.heading : p.yaw)
      ctx.translate(0, -(size + 23))
      ctx.scale(0.713, 0.713)
    } else {
      ctx.translate(ox, oy)
      ctx.rotate(p.plane ? p.heading : p.yaw)
    }
    ctx.beginPath()
    ctx.moveTo(0, -24)
    ctx.lineTo(16, 17)
    ctx.lineTo(0, 10)
    ctx.lineTo(-16, 17)
    ctx.closePath()
    ctx.fillStyle = '#fff'
    ctx.fill()
    path('#0d2228', 4)
    ctx.restore()
    if (!cover && tx >= 0 && ty >= 0 && tx <= w && ty <= h) {
      tag(choice.name || 'Custom drop', labelX, labelY, '#ffd49b', nameScale)
    }
    instrument()
    $('zoomOut').disabled = zoom <= 1
    $('zoomIn').disabled = zoom >= limit()
  }
  function center(q, s) {
    centerX = q.x
    centerZ = q.z
    zoom = s
    draw()
  }
  function choose(v, focus = false) {
    choice = v
    layer = layerFor(v) || layer
    trip = selected(v)
    walk = walking(p, v)
    if (walk?.frame.canal && v === initial && v.local) return frameTrip(true)
    if (walk && v === initial && local?.pinned) return frameTrip(true)
    if (v.canal && (focus || (v === initial && !local))) {
      sheet = v.sheet || 'sights'
      if (v.local) center(v, v.rack != null ? 264 : 137)
      else portOverview()
    } else if (v === exchange && focus) {
      layer = 'outings'
      cityOverview()
    } else if (v.fair && (focus || (v === initial && !local))) center(planCenter, planScale)
    else if (v.skywalk && focus) center(v, 115)
    else if (v.hike && v.local !== true && (focus || (v === initial && !local))) frameWood()
    else if (v.air != null && (focus || (v === initial && !local && p.plane))) frameAirway(v.air)
    else if (focus && zoom > 1) center(v, zoom)
    else draw()
  }
  function magnify(factor, x = cx, y = cy, eager = true) {
    let a = wx(x),
      b = wz(y)
    zoom = clamp(zoom * factor, 1, limit())
    centerX = a - ((x - cx) * C) / (w * zoom)
    centerZ = b - ((y - cy) * L) / (h * zoom)
    if (zoom === 1) centerX = centerZ = 0
    if (eager) draw()
    else redraw()
  }
  function hit(x, y) {
    let best = null,
      min = Infinity
    for (const t of targets) {
      let d = Math.hypot(x - t.x, y - t.y)
      if (t.rect) {
        let [a, b, w, h] = t.rect
        if (x >= a && x <= a + w && y >= b && y <= b + h) d = 0
      }
      if (d < t.size && d < min) {
        best = t.q
        min = d
      }
    }
    if (!best && sheet === 'streets' && seaView()) best = streetAt(wx(x), wz(y), zoom)
    if (!best && city?.active && zoom >= 63) {
      const shop = hitShop(wx(x) - bell.x, wz(y) - bell.z, city.sheet)
      if (shop) return shop
    }
    if (!best && zoom >= 51) {
      const a = wx(x),
        b = wz(y),
        d = nearbyPlot(a, b)
      const pad = 4.61 / Math.max(0.54, (zoom * w) / C)
      if (d && Math.abs(d.a - a) < d.width + pad && Math.abs(d.b - b) < d.depth + pad) {
        return shopPin(d, b > d.b ? 1 : -1)
      }
    }
    if (!best && zoom >= 29) best = pickSpan(wx(x), wz(y), 4.61 / Math.max(0.443, (zoom * w) / C))
    if (!best && zoom >= 53) best = shopWindow(wx(x), wz(y), 2.67 / Math.max(0.46, (zoom * w) / C))
    if (!best && !city?.active) best = expressPoint(wx(x), wz(y), zoom)
    return best
  }
  function select(x, y) {
    const entry = hit(x, y)
    choose(
      entry || { x: wx(x), z: wz(y), yaw: 0, pitch: -0.35, alt: 140 },
      (entry === exchange && zoom < 26) ||
        (entry?.fair && zoom < 300) ||
        (entry?.canal && !entry.local && zoom < sheetScale),
    )
  }
  function locate(e) {
    const b = map.getBoundingClientRect()
    return [((e.clientX - b.left) / b.width) * w, ((e.clientY - b.top) / b.height) * h]
  }
  map.onwheel = (e) => {
    e.preventDefault()
    magnify(Math.exp(-clamp(e.deltaY, -420, 420) * 0.00283), ...locate(e), false)
  }
  let contacts = new Map(),
    moved = false
  function gesture() {
    const [a, b] = contacts.values()
    if (!b) return [a.x, a.y, 0]
    return [(a.x + b.x) * 0.5, (a.y + b.y) * 0.5, Math.hypot(a.x - b.x, a.y - b.y)]
  }
  map.onpointerdown = (e) => {
    if (e.button !== 0 || contacts.size > 1) return
    if (pending) draw()
    const [x, y] = locate(e)
    map.setPointerCapture(e.pointerId)
    contacts.set(e.pointerId, { x, y, x0: x, y0: y })
    moved = contacts.size > 1
  }
  map.onpointermove = (e) => {
    const [x, y] = locate(e),
      q = contacts.get(e.pointerId)
    if (!q) {
      map.style.cursor = hit(x, y) ? 'pointer' : zoom > 1 ? 'grab' : 'crosshair'
      return
    }
    const [u, v, start] = gesture()
    q.x = x
    q.y = y
    if (!moved && Math.hypot(x - q.x0, y - q.y0) < 11) return
    moved = true
    map.style.cursor = 'grabbing'
    const [a, b, end] = gesture()
    centerX += ((u - a) * C) / (w * zoom)
    centerZ += ((v - b) * L) / (h * zoom)
    if (start > 12 && end > 12) magnify(end / start, a, b, false)
    else redraw()
  }
  map.onpointerup = (e) => {
    if (!contacts.has(e.pointerId)) return
    contacts.delete(e.pointerId)
    if (!moved) select(...locate(e))
    map.style.cursor = zoom > 1 ? 'grab' : 'crosshair'
  }
  map.onpointercancel = map.onlostpointercapture = (e) => contacts.delete(e.pointerId)
  map.onkeydown = (e) => {
    let action = {
      Equal: () => magnify(2),
      Minus: () => magnify(0.5),
      Home: locateHere,
      Digit0: () => center({ x: 0, z: 0 }, 1),
      Enter: () => select(cx, cy),
      ArrowLeft: () => {
        centerX -= (0.129 * C) / zoom
        draw()
      },
      ArrowRight: () => {
        centerX += (0.129 * C) / zoom
        draw()
      },
      ArrowUp: () => {
        centerZ -= (0.129 * L) / zoom
        draw()
      },
      ArrowDown: () => {
        centerZ += (0.129 * L) / zoom
        draw()
      },
    }[e.code]
    if (action) {
      e.preventDefault()
      action()
    }
  }
  $('zoomIn').onclick = () => magnify(2)
  $('zoomOut').onclick = () => magnify(0.5)
  $('zoomAll').onclick = () => center({ x: 0, z: 0 }, 1)
  $('locate').onclick = locateHere
  $('citySpot').onclick = () => {
    choose(exchange, true)
    $('destinations').querySelector('.chosen')?.scrollIntoView({ block: 'nearest' })
  }
  for (const b of bar.children)
    b.onclick = () => {
      layer = b.dataset.layer
      if ((layer === 'shops' || layer === 'cars') && zoom < 135) {
        const near = inBorough(choice.x, choice.z) ? choice : inBorough(p.x, p.z) ? p : exchange
        center(near, layer === 'shops' ? 228 : 156)
      } else if (layer === 'transit') lineOverview()
      else draw()
    }
  for (const b of pilot.children)
    b.onclick = () => {
      sheet = b.dataset.sheet
      if (sheet === 'streets' && zoom < 101) {
        const at = inPort(choice.x, choice.z) ? choice : inPort(p.x, p.z) ? p : sheetCentre
        center(at, 159)
      } else if (sheet !== 'streets') portOverview()
      else draw()
    }
  $('findChoice').onclick = () =>
    choice.canal
      ? choice.local
        ? center(choice, Math.max(zoom, choice.rack != null ? 288 : 189))
        : portOverview()
      : choice.fair
        ? center(planCenter, planScale)
        : choice.hike && !choice.local
          ? frameWood()
          : choice.air != null
            ? frameAirway(choice.air)
            : inBorough(choice.x, choice.z)
              ? center(
                  choice,
                  Math.max(
                    zoom,
                    choice.shopId != null || choice.guildId != null || choice.outing != null ? 318 : 157,
                  ),
                )
              : center(
                  choice,
                  clamp(
                    zoom,
                    choice.plot ||
                      choice.shopWindow ||
                      choice.hamlet ||
                      choice.granary ||
                      choice.skywalk ||
                      choice.vehicle != null
                      ? 128
                      : 16,
                    128,
                  ),
                )
  choose(initial)
  return { choose }
}
