import { local as inPort } from './cays/book.js'
import { localScreen, roadLabel } from './borough/guides/roadScreen.js'
import { inBorough } from './bell/survey.js'
import { trace, distanceTo, blink } from './directions.js'
import { gearbox } from './powertrain.js'
import { digital, printGlass } from './motors/cabin/ink.js'
import * as T from 'three'
import { uni } from './render.js'
import { X, Z, lane, mod, shift } from './land.js'
import { survey, address } from './motors/cabin/survey.js'

export function cluster() {
  const d = document.createElement('canvas')
  d.width = 672
  d.height = 480
  const ctx = d.getContext('2d')
  ctx.scale(0.75, 0.75)
  const texture = new T.CanvasTexture(d)
  texture.anisotropy = 2
  uni('instruments', texture)
  const ink = document.createElement('canvas')
  ink.width = ink.height = 1024
  const print = new T.CanvasTexture(ink)
  print.anisotropy = 4
  uni('dialInk', print)
  let model = -1
  const landscape = survey()
  let latest = -1,
    last = ''
  function label(txt, x, y, font, colour, align = 'center', bold = false) {
    ctx.font = (bold ? '600 ' : '400 ') + font + 'px Arial,sans-serif'
    ctx.textAlign = align
    ctx.fillStyle = colour
    ctx.fillText(txt, x, y)
  }
  const pad = (n) => String(n).padStart(2, '0')
  function update(p, hour, clock) {
    if (model !== p.model) {
      model = p.model
      printGlass(ink.getContext('2d'), p.model)
      print.needsUpdate = true
      last = ''
      latest = -1
    }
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
      p.dynamics?.dir,
      !!p.cruise,
      Math.round(p.x / 3),
      Math.round(p.z / 3),
    ].join()
    if (id === last) return
    last = id
    latest = clock
    const city = (inPort(p.x, p.z) || inBorough(p.x, p.z, 28)) && (!guide || guide.schedule.civic)
    const light = '#f3fcf4',
      aqua = '#7cdbdc',
      amber = '#ffc077',
      slate = '#879d9f'
    const reverse = p.dynamics?.dir < 0 || p.v < -0.18
    digital(
      ctx,
      p.model,
      date,
      speed,
      reverse ? 'R' : 'D' + (1 + gearbox(p)),
      (p.trip / 1000).toFixed(1),
      heading,
      turn,
    )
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
      const scale = landscape(ctx, p)
      if (guide) trace(ctx, guide.schedule, p.x, p.z, scale, scale, 312, 312, 7.7, guide.index)
    }
    ctx.restore()
    ctx.strokeStyle = '#101f27'
    ctx.lineWidth = 9
    ctx.lineJoin = 'round'
    ctx.fillStyle = amber
    ctx.beginPath()
    ctx.moveTo(282, 466)
    ctx.lineTo(303, 517)
    ctx.lineTo(282, 509)
    ctx.lineTo(261, 517)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()
    const road = Math.abs(lane(p.x, p.z)) < Math.abs(p.z - Math.round(p.z / Z) * Z)
    let code = road
      ? 'N  ' + pad(mod(Math.round((p.x - shift(p.z)) / X) + 32, 64) + 1)
      : 'E  ' + pad(Math.round(p.z / Z) + 33)
    const place = address(p)
    const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
    label(compass[Math.round(heading / 45) % 8], 827, 388, 35, aqua, 'left', true)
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
      label(place?.[0] || code, 592, 474, place ? 55 : 63, light, 'left', true)
      label(place?.[1] || (road ? 'AXIAL ROUTE' : 'RING ROUTE'), 592, 523, 28, amber, 'left', true)
      label((Math.abs(p.z) / 1000).toFixed(2) + (p.z < 0 ? ' km N' : ' km S'), 592, 601, 29, slate, 'left')
    }
    ctx.restore()
    texture.needsUpdate = true
  }
  return update
}
