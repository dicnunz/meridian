import { climbState, lookout, safety, scopes } from './signal.js'
import { reach, deck, watchFace } from './spiral.js'
import { marine, mast, buttons, go, halt, list, right, left } from './marine.js'
import { saveLog, note, bearings, recorded } from './logbook.js'
import { choose, numeral, icon } from '../peach/decals.js'
import { rideAngle } from '../peach/riding.js'
const { min, round } = Math
const up = icon('M5 18 12 11 19 18m-14-7L12 4l7 7')
const down = icon('M5 6l7 7 7-7M5 13l7 7 7-7')
function plate() {
  return (
    mast('Watch Light', 'Lantern Islands') +
    buttons(
      'Return to the quay',
      choose('Prev', 'Go to foot', down, 'Q') +
        choose('Pause', 'Start climbing', go, 'Space') +
        choose('Next', 'Go to gallery', up, 'E') +
        choose('Gear', 'Pace', '1×', 'R'),
    ) +
    '<div id="wlMarks" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
    '<aside id="wlScope" hidden><div><b id="wlPlace"></b><small id="wlSpecs"></small></div>' +
    choose('Log', 'Download the keeper’s log', list + '<span></span>', 'J') +
    '</aside>'
  )
}
export function watchAction(x, z) {
  if (watchFace(x, z, 12.71))
    return { label: 'Climb Watch Light', sound: true, pastime: { name: 'Watch Light', launch: openWatch } }
}
export function openWatch(env) {
  const { p, $, root, text, settings, input, reduced } = env
  root.className = 'peach mariner watch'
  root.innerHTML = plate()
  const c = climbState(reduced)
  const tick = $('pkTick'),
    start = $('pkPause'),
    fast = $('pkGear'),
    mode = $('pkView')
  const glass = $('wlScope'),
    marks = $('wlMarks'),
    log = $('pkLog').querySelector('span')
  let shown = '',
    last
  const title = (btn, t, key) => {
    btn.title = t + ' (' + key + ')'
    btn.setAttribute('aria-label', btn.title)
  }
  function state(btn, label, svg, key) {
    title(btn, label, key)
    btn.innerHTML = svg
  }
  function refresh(pad, coarse) {
    let s = c.view === 1,
      plate = s ? 'Glass' : c.location
    const active = c.auto || (c.view === 0 && Math.abs(c.v) > 0.147)
    if (shown !== plate + active) {
      shown = plate + active
      glass.hidden = marks.hidden = !s
      root.classList.toggle('hasGlass', s)
      const toggle = s
        ? 'Next bearing'
        : c.auto
          ? 'Pause'
          : c.view
            ? 'Rotate'
            : c.level
              ? 'Walk around'
              : 'Climb'
      state(start, toggle, s ? right : c.auto ? halt : go, 'Space')
      start.setAttribute('aria-pressed', String(!c.auto))
      state($('pkPrev'), s ? 'Previous bearing' : 'Go to foot', s ? left : down, 'Q')
      state($('pkNext'), s ? 'Next bearing' : 'Go to gallery', s ? right : up, 'E')
      title(fast, s ? 'Zoom' : 'Pace', 'R')
      title($('pkPhoto'), s ? 'Record bearing' : 'Save photograph', 'K')
      title(mode, 'Change view', 'V')
    }
    const gear = round((s ? c.zoom : c.speed) * 10) * 0.1
    text('pkGear', (s ? gear.toFixed(1) : String(c.speed)) + '×')
    text('pkHeight', round(s ? deck(reach) : deck(c.s)) + ' m')
    text(
      'seaDistrict',
      s ? 'Maritime survey' : c.view === 2 ? 'Fresnel lens' : c.level ? 'The gallery' : 'Lantern Islands',
    )
    tick.style.transform = 'rotate(' + round(360 * min(1, c.s / safety)) + 'deg)'
    if (s) {
      const plate = last?.view === 1 && last.selected === c.selected ? last : null
      const q = plate || lookout(c, p.now, 1.72)
      const seen = bearings[c.selected]
      text('wlPlace', numeral(c.selected + 1) + '   ' + c.target.name)
      text(
        'wlSpecs',
        String(q.bearing).padStart(3, '0') +
          '°  ·  ' +
          round(q.range) +
          ' m' +
          (seen ? '  ·  Recorded' : ''),
      )
      log.textContent = recorded() + '/6'
      marks.classList.toggle('locked', q.fits)
      return pad
        ? 'A   Next mark   ·   L3   Record   ·   X   View'
        : !plate || q.fits
          ? coarse
            ? 'Photo to record   ·   Book to print'
            : 'Q / E  Bearing   ·   K  Record   ·   J  Save log'
          : 'Aim toward the mark   ·   Centre to reset'
    }
    if (pad) return 'A   Move   ·   X   View   ·   Y   Pace   ·   B   Return'
    if (c.view === 2) return 'Paired prisms   ·   One flash every 8.63 seconds'
    if (c.view) return coarse ? 'Drag to look   ·   Pinch to zoom' : 'Space  Rotate   ·   L  Night or day'
    if (!c.level && !active && c.s < 1)
      return coarse
        ? 'Play to climb   ·   Skip up to the gallery'
        : 'W / S  Steps   ·   Space  Auto climb   ·   E  Gallery'
    if (c.level || c.s >= reach)
      return coarse ? 'Tap Gallery for the field glass' : 'V  Field glass   ·   Space  Walk around'
    return c.elapsed < 9
      ? coarse
        ? 'Pinch to zoom   ·   Drag to look'
        : 'Drag to look   ·   K  Save photo   ·   V  Field glass'
      : ''
  }
  function photo(canvas) {
    if (c.view !== 1) return
    if (!last || last.selected !== c.selected || last.view !== 1) return 'Ready the glass for a reading'
    if (!note(last, settings.hour, canvas)) return 'Photo saved   ·   Centre the mark to record it'
    if (recorded() === scopes.length) return 'All six recorded   ·   Open the book to save your log'
    return c.target.name + ' recorded   ·   ' + recorded() + ' of 6'
  }
  function press(k, message) {
    if (k === 'KeyJ') {
      saveLog()
      message('Keeper’s log   ·   ' + recorded() + ' of 6 views')
    } else if (k === 'KeyQ' || k === 'KeyE') c.jump(k === 'KeyQ' ? -1 : 1)
    else if (k === 'Space' || k === 'Enter') c.toggle()
    else if (k === 'KeyR') {
      if (c.view === 1) c.scale = c.scale < 1.27 ? 1.5 : c.scale < 1.9 ? 2 : 1
      else c.rate = (c.rate + 1) % 3
    }
  }
  return marine(env, c, {
    kind: 'watch',
    count: 5,
    keys: { Log: 'KeyJ' },
    refresh,
    photo,
    press,
    describe() {
      return c.view === 1 ? 'Field glass   ·   Six views to record' : c.location + ' view'
    },
    time(dt, x, y) {
      const walk = c.view === 0
      c.time(
        dt,
        walk ? -y : 0,
        walk && input.down('ShiftLeft', 'ShiftRight') ? x : 0,
        input.down('ShiftLeft', 'ShiftRight'),
      )
      return walk ? [input.down('ShiftLeft', 'ShiftRight') ? 0 : x, 0] : [x, y]
    },
    frame() {
      return {
        name: 'Watch Light',
        label: c.view === 1 ? c.target.name + ' · Field glass' : 'Lantern Islands · ' + c.location,
      }
    },
    camera(eye, camera) {
      last = c.observed = lookout(c, p.now, camera.aspect)
      rideAngle(last, eye, camera)
    },
  })
}
