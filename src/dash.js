import { local as inPort } from './cays/book.js'
import { localScreen, roadLabel } from './borough/guides/roadScreen.js'
import { inBorough } from './bell/survey.js'
import { trace, distanceTo, blink } from './directions.js'
import { gearbox, revs } from './powertrain.js'
import * as T from 'three'
import { uni } from './render.js'
import { X, Z, clamp, ground, lane, mod, shift, woods } from './land.js'

export function cluster() {
  const d = document.createElement('canvas')
  d.width = 896
  d.height = 640
  const ctx = d.getContext('2d')
  const texture = new T.CanvasTexture(d)
  texture.minFilter = T.LinearFilter
  texture.generateMipmaps = false
  uni('instruments', texture)
  const atlas = document.createElement('canvas')
  atlas.width = atlas.height = 400
  const map = atlas.getContext('2d')
  let centerX = -1e6,
    centerZ = 0,
    latest = -1,
    last = ''
  const scale = 0.11
  function landscape(p) {
    if (Math.abs(p.x - centerX) < 320 && Math.abs(p.z - centerZ) < 320) return
    centerX = p.x
    centerZ = p.z
    const originX = centerX - 200 / scale,
      originZ = centerZ - 200 / scale
    for (let i = 0; i < 400; i += 5)
      for (let j = 0; j < 400; j += 5) {
        let x = originX + i / scale,
          z = originZ + j / scale
        let h = ground(x, z)
        map.fillStyle =
          h < 0 ? '#255867' : h > 387 ? '#697672' : woods(x, z) > 0.565 ? '#2b5443' : '#39453c'
        map.fillRect(i, j, 5, 5)
      }
    map.lineWidth = 2.5
    map.strokeStyle = '#adab8e'
    map.beginPath()
    for (let i = Math.round(centerX / X) - 2; i <= Math.round(centerX / X) + 2; i++) {
      for (let y = 0; y <= 400; y += 3) {
        let x = (i * X + shift(originZ + y / scale) - originX) * scale
        if (!y) map.moveTo(x, y)
        else map.lineTo(x, y)
      }
    }
    for (let i = Math.round(centerZ / Z) - 2; i <= Math.round(centerZ / Z) + 2; i++) {
      let y = (i * Z - originZ) * scale
      map.moveTo(0, y)
      map.lineTo(400, y)
    }
    map.stroke()
  }
  function line(x, y, u, v, colour, w = 1) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.lineWidth = w
    ctx.strokeStyle = colour
    ctx.stroke()
  }
  function circle(x, y, r, a, b, colour, w) {
    ctx.beginPath()
    ctx.arc(x, y, r, a, b)
    ctx.lineWidth = w
    ctx.strokeStyle = colour
    ctx.stroke()
  }
  function label(txt, x, y, font, colour, align = 'center', bold = false) {
    ctx.font = (bold ? '600 ' : '400 ') + font + 'px Arial,sans-serif'
    ctx.textAlign = align
    ctx.fillStyle = colour
    ctx.fillText(txt, x, y)
  }
  function scaleDial(x, s, highlight) {
    const cy = 161,
      pi = Math.PI
    circle(x, cy, 119, 0.75 * pi, 2.25 * pi, '#334749', 7)
    circle(x, cy, 119, 0.75 * pi, (0.75 + s * 1.5) * pi, highlight, 7)
    circle(x, cy, 126, 0.75 * pi, 2.25 * pi, '#73828a', 2)
    for (let i = 0; i <= 40; i++) {
      const phi = (0.75 + (1.5 * i) / 40) * pi
      let u = Math.cos(phi),
        v = Math.sin(phi)
      let r = i % 5 === 0 ? 94 : 102
      line(
        x + u * 110,
        cy + v * 110,
        x + u * r,
        cy + v * r,
        i % 5 ? '#9cacab' : '#d9e9dd',
        i % 5 === 0 ? 3.6 : 2.1,
      )
    }
  }
  const pad = (n) => String(n).padStart(2, '0')
  function update(p, hour, clock) {
    if (latest <= clock && latest + 0.068 > clock) return
    const speed = Math.round(Math.abs(p.v) * 3.6)
    const heading = Math.round(mod((p.heading * 180) / Math.PI, 360)) % 360
    const date = pad(Math.floor(hour)) + ':' + pad(Math.floor(hour * 60) % 60)
    const guide = p.cruise?.guide
    const turn = blink(guide, clock)
    let id = [
      date,
      turn,
      guide?.index,
      guide?.parked,
      guide?.leg.turn,
      heading,
      speed,
      p.model,
      gearbox(p),
      p.v < 0,
      !!p.cruise,
      Math.round(p.x / 3),
      Math.round(p.z / 3),
    ].join()
    if (id === last) return
    last = id
    latest = clock
    const city = (inPort(p.x, p.z) || inBorough(p.x, p.z, 28)) && (!guide || guide.schedule.civic)
    if (!city) landscape(p)
    const light = '#f3fcf4',
      aqua = '#7cdbdc',
      amber = '#ffc077',
      slate = '#879d9f'
    let g = ctx.createLinearGradient(0, 0, 0, 320)
    g.addColorStop(0, '#19262b')
    g.addColorStop(1, '#050b10')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 896, 320)
    scaleDial(177, clamp(revs(p) / 7380), aqua)
    scaleDial(719, clamp(heading / 360), amber)
    label(p.v < -0.18 ? 'R' : 'D' + (1 + gearbox(p)), 177, 184, 68, light, 'center', true)
    label('GEAR', 177, 232, 19, slate)
    label(String(heading).padStart(3, '0') + '°', 719, 177, 48, light, 'center', true)
    label('HEADING', 719, 224, 18, slate)
    label(String(speed), 448, 166, 128, light, 'center', true)
    label('km/h', 448, 206, 30, light)
    label(
      guide ? (guide.parked ? 'PARKED' : 'ROUTE ON') : p.cruise ? 'CRUISE ON' : 'M E R I D I A N',
      448,
      271,
      23,
      p.cruise ? amber : aqua,
    )
    if (turn) {
      ctx.save()
      ctx.translate(448 + turn * 117, 82)
      ctx.scale(turn, 1)
      ctx.fillStyle = '#a6fad7'
      ctx.beginPath()
      ctx.moveTo(-24, -7)
      ctx.lineTo(0, -7)
      ctx.lineTo(0, -18)
      ctx.lineTo(26, 0)
      ctx.lineTo(0, 18)
      ctx.lineTo(0, 7)
      ctx.lineTo(-24, 7)
      ctx.fill()
      ctx.restore()
    }
    label((p.trip / 1000).toFixed(1) + ' km', 170, 291, 24, slate)
    label(date, 719, 291, 24, slate)
    // The navigation display samples the same roads, water and forest
    // data used for travel. North rotates about the player's marker.
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 320, 896, 320)
    ctx.clip()
    ctx.fillStyle = '#112128'
    ctx.fillRect(0, 320, 896, 320)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 320, 558, 320)
    ctx.clip()
    ctx.translate(282, 493)
    if (!city || !localScreen(ctx, p, 1.812, true)) {
      ctx.rotate(-p.heading)
      ctx.scale(2.17, 2.17)
      ctx.drawImage(atlas, -200 - (p.x - centerX) * scale, -200 - (p.z - centerZ) * scale)
      if (guide) trace(ctx, guide.schedule, p.x, p.z, scale, scale, 200, 200, 5.2, guide.index)
    }
    ctx.restore()
    ctx.fillStyle = amber
    ctx.beginPath()
    ctx.moveTo(282, 466)
    ctx.lineTo(303, 517)
    ctx.lineTo(282, 509)
    ctx.lineTo(261, 517)
    ctx.closePath()
    ctx.fill()
    const road = Math.abs(lane(p.x, p.z)) < Math.abs(p.z - Math.round(p.z / Z) * Z)
    let code = road
      ? 'N  ' + pad(mod(Math.round((p.x - shift(p.z)) / X) + 32, 64) + 1)
      : 'E  ' + pad(Math.round(p.z / Z) + 33)
    label(date, 592, 388, 34, aqua, 'left')
    if (guide) {
      label(
        guide.parked ? 'PARK' : guide.leg.turn > 0 ? 'RIGHT' : guide.leg.turn < 0 ? 'LEFT' : 'STOP',
        592,
        481,
        60,
        light,
        'left',
        true,
      )
      label(distanceTo(guide.gap), 592, 537, 38, amber, 'left', true)
      label(distanceTo(guide.remaining) + ' left', 592, 598, 29, slate, 'left')
    } else if (city) {
      const item = roadLabel(p)
      const tokens = (item?.name || 'Bellwether').split(' ')
      const code = tokens.pop()
      const head = tokens.length ? tokens.join(' ') : code
      const title = tokens.length ? code.toUpperCase() : item?.canal ? 'PORT AURORA' : 'BELLWETHER'
      label(head, 592, 477, Math.min(51, 427 / head.length), light, 'left', true)
      label(title, 592, 523, Math.min(29, 390 / title.length), amber, 'left')
      label(
        item?.limit ? item.limit + ' km/h limit' : item?.canal ? 'Lantern Islands' : 'City streets',
        592,
        600,
        28,
        slate,
        'left',
      )
    } else {
      label(code, 592, 484, 68, light, 'left', true)
      label(road ? 'AXIAL ROUTE' : 'RING ROUTE', 592, 526, 24, amber, 'left')
      label((Math.abs(p.z) / 1000).toFixed(2) + (p.z < 0 ? ' N' : ' S'), 592, 601, 27, slate, 'left')
    }
    ctx.restore()
    texture.needsUpdate = true
  }
  return update
}
