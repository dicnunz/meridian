import { controls } from './controls.js'
import { clamp } from './land.js'

// Poll the first standard-mapped pad. Keep physical keyboard and touch
// state independent so disconnecting a controller can never latch a key.
export const analog = {
  active: false,
  moveX: 0,
  moveY: 0,
  turn: 0,
  tilt: 0,
  climb: 0,
  jump: false,
  boost: false,
}
const $ = (id) => document.getElementById(id)
export function clearSticks() {
  Object.assign(analog, {
    active: false,
    moveX: 0,
    moveY: 0,
    turn: 0,
    tilt: 0,
    climb: 0,
    jump: false,
    boost: false,
  })
}
export function radial(x = 0, y = 0, dead = 0.145, power = 1.376) {
  const r = Math.hypot(x, y)
  if (!Number.isFinite(r) || r <= dead) return [0, 0]
  const s = Math.pow(clamp((r - dead) / (1 - dead)), power) / r
  return [x * s, y * s]
}
const tips = {
  drive: 'Drive · RT accelerate · LT reverse · A brake · RB cruise',
  tractor: 'Tractor · RT accelerate · LT reverse · A brake · X park',
  rail: 'Rail · Left stick to walk · Y change view',
  boat: 'Skiff · RT power · LT reverse · A brake · Y view · B dive · X pier',
  dive: 'Dive · RT rise · LT dive · RB glide · Y lamp · X surface',
  walk: 'Walk · LB to run · A to jump · X for nearby actions',
  balloon: 'Balloon · RT ascend · LT descend · RB winch · X step off · Y change view',
  plane: 'Floatplane · Stick to steer and set power · RT rise · LT descend · RB cruise · X return',
  fly: 'Fly · RT rise · LT descend · LB boost · RB cruise',
}
function select(element) {
  if (!element) return
  element.focus({ preventScroll: true })
  element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
function adjust(e, dir) {
  if (!e) return
  if (e.tagName === 'SELECT') {
    e.selectedIndex = (e.selectedIndex + e.options.length + dir) % e.options.length
    e.dispatchEvent(new Event('change'))
  } else if (e.type === 'range') {
    const step =
      e.id === 'tod'
        ? 0.25
        : e.id === 'flySpeed'
          ? 10
          : e.id === 'lookRate'
            ? 5
            : e.id === 'stickFloor'
              ? 1
              : 2
    e.value = clamp(+e.value + step * dir, +e.min, +e.max)
    e.dispatchEvent(new Event('input'))
  } else if (e.type === 'checkbox') e.click()
}
export function gamepad({ p, open, toast, swing, musical, tabletop }) {
  let previous = 0,
    identity = '',
    axisRepeat = 0,
    heldDirection = 0
  let triggerZoom = false,
    priorZoom = 1,
    blockA = false
  const menu = $('menu')
  const click = (id) => $(id)?.click()
  const restore = () => {
    if (triggerZoom) p.zoom = priorZoom
    triggerZoom = false
  }
  function openPanel(id) {
    if (menu.open) menu.close()
    open(id)
    if (id === 'atlas')
      select($('destinations').querySelector('.chosen') || $('destinations').firstElementChild)
    if (id === 'settings') select($('tod'))
    if (id === 'help') {
      $('padHelp').open = true
      menu.scrollTop = 0
      select($('padHelp').querySelector('summary'))
    }
  }
  function menuStep(hit, dir, vert, hor) {
    if (hit(1) || (hit(9) && !$('settings').hidden) || (hit(8) && !$('atlas').hidden)) {
      menu.close()
      return
    }
    if (hit(8)) return openPanel('atlas')
    if (hit(9)) return openPanel('settings')
    if ($('weekend') && !$('weekend').hidden) {
      const order = hit(4) ? -1 : hit(5) ? 1 : 0
      if (order || (dir && (hor || vert))) {
        $('weekend').dispatchEvent(
          new CustomEvent('wkMove', {
            detail: { row: dir && !hor ? vert : 0, column: dir ? hor : 0, order },
          }),
        )
      }
      if (hit(0)) click('wkGo')
      else if (hit(2)) click('wkHeart')
      else if (hit(3) && !$('wkPin').hidden) click('wkPin')
      else if (hit(11) && !$('wkLight').hidden) click('wkLight')
      return
    }
    if ($('signs') && !$('signs').hidden) {
      const press = !$('gsStudio').hidden
      const delta = dir ? hor || vert * (press ? 1 : 4) : 0
      if (delta) $('signs').dispatchEvent(new CustomEvent('signTurn', { detail: delta }))
      if (hit(4) || hit(5)) {
        if (press) $('signs').dispatchEvent(new CustomEvent('paperTurn', { detail: hit(4) ? -1 : 1 }))
        else $('signs').dispatchEvent(new CustomEvent('signTurn', { detail: hit(4) ? -1 : 1 }))
      }
      if (hit(0)) click(press ? 'gsSave' : 'gsGo')
      else if (hit(2)) click(press ? 'gsBack' : $('gsMake').hidden ? 'gsSet' : 'gsMake')
      else if (hit(3)) click(press ? 'gsBack' : 'gsSet')
      else if (hit(11)) click('gsGuide')
      return
    }
    if ($('days') && !$('days').hidden) {
      const open = !$('dayPassport').hidden
      const group = hit(4) ? -1 : hit(5) ? 1 : 0
      if ((dir && (hor || vert)) || group)
        $('days').dispatchEvent(
          new CustomEvent('turn', { detail: [open ? hor || vert * 6 : vert, group || (open ? 0 : hor)] }),
        )
      if (hit(10)) click('gsOpen')
      else if (hit(11)) click('dayBook')
      else if (hit(0)) {
        if (open && $('dayMarks').contains(document.activeElement)) document.activeElement.click()
        else click(open ? 'dayNext' : 'dayVisit')
      } else if (hit(2)) click(open ? 'dayCollect' : 'dayMap')
      else if (hit(3)) click(open ? 'dayBack' : 'dayPin')
      return
    }
    if ($('lineGuide') && !$('lineGuide').hidden) {
      const entries = [...$('stopList').children]
      const j = entries.indexOf($('stopList').querySelector('[aria-pressed=true]'))
      const s = (dir && (vert || hor)) || (hit(5) ? 1 : hit(4) ? -1 : 0)
      if (s) {
        const entry = entries[(j + s + entries.length) % entries.length]
        entry.click()
        select(entry)
      }
      if (hit(11)) click('cabLog')
      if ($('cabLog').getAttribute('aria-pressed') === 'true') {
        if (hit(0) && !$('logTake').hidden) click('logTake')
        return
      }
      if (hit(0)) click('rideLine')
      if (hit(2) && !$('skipLine').hidden) click('skipLine')
      if (hit(3)) click('pinStop')
      return
    }
    if ($('found') && !$('found').hidden) {
      const guide = !$('townList').hidden
      if (hit(4)) click(guide ? 'listPrev' : 'foundPrev')
      else if (hit(5)) click(guide ? 'listNext' : 'foundNext')
      else if (hit(3)) click(guide ? 'browseCase' : 'browseShops')
      else if (hit(2) && !guide) click('caseKeep')
      else {
        const list = [...$('found').querySelectorAll('button,input,select')].filter(
          (e) => !e.disabled && e.getClientRects().length,
        )
        if (!list.length) return
        const n = list.indexOf(document.activeElement)
        const active = list[n] || list[0]
        if (dir && hor && active.type === 'range') adjust(active, hor)
        else if (dir) select(list[(Math.max(0, n) + (vert || hor) + list.length) % list.length])
        if (hit(0)) active.click()
      }
      return
    }
    if (!$('club').hidden) {
      if (hit(4) || (dir && hor < 0)) click('clubPrev')
      if (hit(5) || (dir && hor > 0)) click('clubNext')
      if (dir && vert) menu.scrollBy({ top: vert * 97, behavior: 'instant' })
      if (hit(2) && !$('clubReview').hidden) click('clubReview')
      if (hit(0)) click('clubAction')
      return
    }
    if (!$('reading').hidden) {
      if (hit(4) || (dir && hor < 0)) click('readPrev')
      if (hit(5) || (dir && hor > 0)) click('readNext')
      if (dir && vert) menu.scrollBy({ top: vert * 108, behavior: 'instant' })
      if (hit(0) || hit(2)) click('readPin')
      return
    }
    if (!$('letters').hidden) {
      if (hit(4) || (dir && hor < 0)) click('postPrev')
      if (hit(5) || (dir && hor > 0)) click('postNext')
      if (hit(0)) click('postVisit')
      if (hit(2)) click('postPin')
      return
    }
    if (!$('album').hidden) {
      if (hit(4) || (dir && hor < 0)) click('albumPrev')
      if (hit(5) || (dir && hor > 0)) click('albumNext')
      if (hit(2)) click('photoWalks')
      if (hit(0)) click('albumGo')
      return
    }
    if (!$('atlas').hidden) {
      const grid = $('destinations')
      if (dir && (vert || hor)) {
        const buttons = [...grid.children]
        const selected = grid.querySelector('.chosen')
        const i = buttons.indexOf(selected)
        const n = buttons.length
        const next = buttons[i < 0 ? 0 : (i + (vert || hor) + n) % n]
        next.click()
        select(next)
      }
      if (hit(4)) click('zoomOut')
      if (hit(5)) click('zoomIn')
      if (hit(10)) click('roadTrip')
      else if (hit(2)) click('target')
      else if (hit(3)) click('findChoice')
      else if (hit(0)) click('travel')
      return
    }
    const tuning = !$('settings').hidden
    const garage = !$('garage').hidden
    if (hit(4) || hit(5)) {
      if (garage) return $('garage').dispatchEvent(new CustomEvent('rotate', { detail: hit(4) ? 1 : -1 }))
      return openPanel(tuning ? 'help' : 'settings')
    }
    const buttons = [
      ...(garage ? $('garage') : tuning ? $('settings') : $('help')).querySelectorAll(
        'select, input, button.action, summary',
      ),
    ].filter((e) => !e.hidden && e.getClientRects().length)
    if (!buttons.length) return
    const i = buttons.indexOf(document.activeElement)
    const active = buttons[Math.max(0, i)]
    if (vert && dir) {
      select(buttons[i < 0 ? 0 : (i + vert + buttons.length) % buttons.length])
    } else if (hor && dir) adjust(active, hor)
    if (hit(0)) {
      if (active.tagName === 'SELECT') adjust(active, 1)
      else active.click()
    }
  }
  return (now, touring, finish, reel) => {
    clearSticks()
    let pad
    if (!document.hidden)
      try {
        const sticks = navigator.getGamepads?.()
        if (sticks)
          for (let candidate of sticks) {
            if (candidate?.connected && candidate.mapping === 'standard') {
              if (!pad || candidate.index + candidate.id === identity) pad = candidate
            }
          }
      } catch {}
    if (!pad) {
      p.pastime?.pad()
      previous = axisRepeat = heldDirection = 0
      identity = ''
      restore()
      $('padHint').hidden = true
      return
    }
    const serial = pad.index + pad.id
    if (serial !== identity) {
      previous = 0
      identity = serial
      $('padHint').hidden = false
      if (!menu.open) toast('Controller · View for map · Menu for environment')
    }
    const [lx, ly] = radial(pad.axes[0], pad.axes[1])
    const [rx, ry] = radial(pad.axes[2], pad.axes[3], controls.drift / 100, 1.642)
    const lt = clamp(((pad.buttons[6]?.value || 0) - 0.052) / 0.948)
    const rt = clamp(((pad.buttons[7]?.value || 0) - 0.052) / 0.948)
    let mask = 0
    for (let k = 0; k < 16; k++) if (pad.buttons[k]?.pressed || pad.buttons[k]?.value > 0.6) mask |= 1 << k
    const changed = mask & ~previous
    previous = mask
    if (!(mask & 1)) blockA = false
    if ((touring || menu.open) && mask & 1) blockA = true
    const hit = (k) => !!(changed & (1 << k))
    const hold = (k) => !!(mask & (1 << k))
    const moved = Math.hypot(lx, ly, rx, ry, lt, rt) > 0.016
    if (touring) {
      if (reel?.sheet.open) {
        if (hit(8) || hit(9) || hit(1)) reel.navigate('Escape')
        else if (hit(0)) reel.navigate('Enter')
        else if (hit(3)) reel.navigate('KeyC')
        else if (hit(4) || hit(14)) reel.navigate('ArrowLeft')
        else if (hit(5) || hit(15)) reel.navigate('ArrowRight')
        else if (hit(12)) reel.navigate('ArrowUp')
        else if (hit(13)) reel.navigate('ArrowDown')
        return
      }
      if (hit(8) && reel) reel.open()
      else if (hit(2) && reel) reel.toggle()
      else if (hit(4) || hit(14)) click('tourPrev')
      else if (hit(5) || hit(15)) click('tourNext')
      else if (hit(9)) click('tourPlay')
      else if (hit(3)) click('tourAudio')
      else if (changed || moved) finish()
      return
    }
    if (menu.open) {
      restore()
      const vert = hold(12) || ly < -0.421 ? -1 : hold(13) || ly > 0.421 ? 1 : 0
      const hor = hold(14) || lx < -0.421 ? -1 : hold(15) || lx > 0.421 ? 1 : 0
      const code = vert * 3 + hor
      const action = code && (heldDirection !== code || now >= axisRepeat)
      if (action) axisRepeat = now + (heldDirection === code ? 133 : 386)
      heldDirection = code
      if ($('found') && !$('found').hidden && (rx || ry || rt !== lt)) {
        $('found').dispatchEvent(
          new CustomEvent('magnify', { detail: [rx * 0.082, ry * 0.082, (rt - lt) * 0.047] }),
        )
      }
      menuStep(hit, action, vert, hor)
      return
    }
    if (p.pastime) {
      restore()
      p.pastime.pad(hit, hold, lx, ly, rx, ry, lt, rt)
      return
    }
    if (p.yard) {
      restore()
      const axis =
        Math.max(Math.abs(lx), Math.abs(ly)) < 0.462
          ? 0
          : Math.abs(lx) > Math.abs(ly)
            ? lx > 0
              ? 15
              : 14
            : ly > 0
              ? 13
              : 12
      const action = axis && (heldDirection !== axis || now >= axisRepeat)
      if (action) axisRepeat = now + (heldDirection === axis ? 168 : 371)
      heldDirection = axis
      tabletop.pad((k) => hit(k) || (action && k === axis))
      return
    }
    if (p.chimes) {
      restore()
      musical.pad(hit)
      return
    }
    heldDirection = 0
    if (hit(4) && $('lineOptions') && !$('lineOptions').hidden && !p.streetcar?.transfer) {
      restore()
      click('lineQ')
      return
    }
    if (hit(8) || hit(9)) {
      restore()
      openPanel(hit(8) ? 'atlas' : 'settings')
      return
    }
    let target = hit(12) ? 'fly' : hit(13) ? 'walk' : hit(14) ? 'drive' : hit(15) ? 'rail' : ''
    if (hit(1)) {
      if (p.mode === 'boat') click('overboard')
      else if (p.cafeSeat || p.match || p.derby || p.scope || p.mode === 'tractor') click('elevator')
      else target = 'walk'
    }
    if (target) {
      restore()
      click(target)
      toast(tips[p.mode] || tips[target])
    }
    if (p.streetcar && hit(0)) click('tramSeat')
    if (hit(2)) {
      restore()
      click('elevator')
    }
    if (hit(5) && p.mode === 'walk' && $('hello') && !$('hello').hidden) click('hello')
    if (hit(5) && p.mode !== 'walk') click('cruise')
    if (hit(3)) click(p.mode === 'rail' ? 'cruise' : 'cockpit')
    if (p.streetcar && hit(10)) click('takeCar')
    if (hit(11)) {
      restore()
      p.zoom = 1
      p.yaw = p.heading
      p.pitch = p.mode === 'drive' ? -0.046 : 0
    }
    const vehicle =
      p.streetcar?.training?.active ||
      p.mode === 'drive' ||
      p.mode === 'tractor' ||
      p.mode === 'boat' ||
      p.mode === 'bike'
    if (p.mode === 'walk' && lt > 0 && !p.derby && !p.match && !p.scope) {
      if (!triggerZoom) {
        priorZoom = p.zoom
        triggerZoom = true
      }
      p.zoom = priorZoom + (4 - priorZoom) * lt
    } else restore()
    if (p.derby && (hit(0) || hit(7))) swing(p)
    if (p.match && (hit(0) || hit(7))) click('stroke')
    const sports = p.match || p.derby
    analog.turn = sports ? 0 : rx
    analog.tilt = sports ? 0 : ry
    analog.moveX = sports ? clamp(lx + rx, -1, 1) : lx
    analog.moveY = vehicle && lt + rt > 0 ? lt - rt : sports ? clamp(ly + ry, -1, 1) : ly
    analog.climb = p.mode === 'fly' || p.dive || p.plane || p.aerostat ? rt - lt : 0
    analog.jump = !blockA && hold(0)
    analog.boost = hold(4) || hold(10)
    analog.active = moved || !!mask
  }
}
