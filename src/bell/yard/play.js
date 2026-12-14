import { nearYard, slot, columns, pitch, cells, shape, stages } from './track.js'
import { yard } from './keeper.js'
import { project } from './perspective.js'
import { smooth } from '../../land.js'
const $ = (id) => document.getElementById(id)
const pad = (i) => String(i).padStart(2, '0')
const dir = ['east', 'south', 'west', 'north']
export function switches(p, camera, U, resetInputs) {
  const panel = $('yard'),
    grid = $('yardGrid'),
    buttons = []
  let entry = null,
    dirty = true,
    frame,
    portrait = false,
    shown = 0,
    drop = 0
  const active = () => p.yard && !p.yard.leaving && p.yard.fade > 0.97 && !yard.playing && !yard.ended
  function join() {
    if (p.yard) return
    if (document.pointerLockElement) document.exitPointerLock()
    resetInputs()
    p.hiker = null
    p.v = p.vx = p.vz = p.vy = 0
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches
    entry = p.yard = {
      zoom: p.zoom,
      footView: p.footView,
      at: p.now,
      fade: still ? 1 : 0,
      leaving: false,
      still,
    }
    p.footView = false
    p.zoom = 1
    yard.active = true
    yard.audio.length = 0
    panel.hidden = false
    document.body.classList.add('playingYard')
    frame = null
    dirty = true
    grid.hidden = true
    display()
  }
  function exit() {
    if (!entry) return
    p.footView = entry.footView
    p.zoom = entry.zoom
    entry = p.yard = null
    yard.active = false
    yard.audio.length = 0
    panel.hidden = true
    document.body.classList.remove('playingYard')
    resetInputs()
  }
  function leave() {
    if (!p.yard) return
    if (entry.still || entry.fade <= 0.92) return exit()
    entry.leaving = true
    entry.at = p.now
    grid.hidden = true
    resetInputs()
  }
  function move(dir) {
    if (!active()) return
    const tabbed = panel.contains(document.activeElement)
    yard.go(portrait ? (dir + 1) % 4 : dir)
    display()
    if (tabbed) buttons[yard.focus].focus({ preventScroll: true })
  }
  function next(step) {
    if (!p.yard || entry.leaving) return
    yard.load(yard.index + step)
    dirty = true
    display()
  }
  function play(turn = 1) {
    if (!p.yard || entry.leaving) return
    if (yard.ended) return next(1)
    if (!active()) return
    yard.turn(yard.focus, turn)
    display()
  }
  function help() {
    if (!active()) return
    yard.help()
    display()
  }
  function undo() {
    if (!active()) return
    yard.undo()
    display()
  }
  for (let i = 0; i < cells; i++) {
    const btn = document.createElement('button')
    btn.className = 'track-piece'
    btn.dataset.tile = i
    btn.onpointerenter = (e) => {
      if (!active() || e.pointerType !== 'mouse' || !e.isPrimary) return
      yard.setFocus(i)
      display()
    }
    btn.onfocus = () => {
      if (!active()) return
      yard.setFocus(i)
      display()
    }
    btn.onclick = (e) => {
      if (!active()) return
      yard.turn(i, e.shiftKey ? -1 : 1)
      display()
    }
    btn.oncontextmenu = (e) => {
      e.preventDefault()
      if (!active() || e.pointerType === 'touch') return
      yard.turn(i, -1)
      display()
    }
    buttons.push(btn)
    grid.append(btn)
  }
  // A tap on Undo must not hijack the next Space key. Keep native
  // activation for controls reached with Tab or assistive input.
  panel.addEventListener('click', (event) => {
    if (event.detail > 0 && panel.contains(document.activeElement)) document.activeElement.blur()
  })
  $('yardPrev').onclick = () => next(-1)
  $('yardNext').onclick = () => next(1)
  $('yardTurn').onclick = () => play()
  $('yardLeft').onclick = () => play(-1)
  $('yardUndo').onclick = undo
  $('yardHint').onclick = help
  $('yardReset').onclick = () => next(0)
  $('yardExit').onclick = leave
  function position(game) {
    if (!game.frame || game.fade < 1 || game.leaving) {
      grid.hidden = true
      return
    }
    grid.hidden = false
    if (frame === game.frame) return
    frame = game.frame
    const { w, h } = frame
    portrait = frame.portrait
    const eye = U.eye.value
    for (let [i, el] of buttons.entries()) {
      const [x, z] = slot(i)
      const c = project(eye, camera, x, z)
      const a = project(eye, camera, x + 0.48 * pitch, z + 0.48 * pitch)
      const b = project(eye, camera, x - 0.48 * pitch, z - 0.48 * pitch)
      const size = Math.min(Math.abs(a.x - b.x) * w, Math.abs(a.y - b.y) * h)
      const place = el.style
      place.left = c.x * 100 + '%'
      place.top = c.y * 100 + '%'
      place.width = place.height = Math.max(14, size) + 'px'
    }
    dirty = true
  }
  function display() {
    if (!entry) return
    if (!p.yard || !nearYard(p)) return exit()
    if (entry.leaving && entry.fade <= 0.00001) return exit()
    position(entry)
    const b = yard.board,
      r = yard.test,
      active = !yard.ended && !yard.playing
    if (!dirty && shown === yard.revision && drop === yard.focus) return
    dirty = false
    shown = yard.revision
    drop = yard.focus
    for (let [i, el] of buttons.entries()) {
      const q = b.kind[i]
      el.hidden = q < 0
      if (q < 0) continue
      const here = active && yard.focus === i
      el.disabled = !active
      el.tabIndex = here ? 0 : -1
      el.classList.toggle('focused', here)
      el.classList.toggle('suggested', !!(active && yard.hint?.i === i))
      const dirs = shape[q][b.turn[i] & 3].map((d) => dir[(d + (portrait ? 3 : 0)) & 3])
      const x = i % columns,
        z = Math.floor(i / columns)
      const a = portrait ? z + 1 : x + 1,
        d = portrait ? columns - x : z + 1
      el.setAttribute(
        'aria-label',
        'Row ' +
          d +
          ', column ' +
          a +
          (b.stars.includes(i) ? ', star' : '') +
          ', ' +
          dirs.join(' to ') +
          '. Turn track',
      )
    }
    $('yardN').textContent = pad(b.index + 1) + ' / ' + pad(stages)
    $('yardName').textContent = b.title
    $('yardTurns').textContent = yard.moves
    $('yardPar').textContent = b.par
    $('yardTotal').textContent = Object.keys(yard.medals).length + ' / ' + stages
    const hint = $('yardClue')
    const stops = b.stars.length
    const score = yard.medals[b.index]
    const won = yard.moves <= b.par
    hint.classList.toggle('won', yard.ended)
    let caption = 'Turn tracks to link the engine and the green station.'
    if (stops) caption = 'Connect the starred tracks   ·   ' + r.stops + ' / ' + stops + ' stars'
    if (r.connected && !r.solved)
      caption =
        'Track joined  ·  You still need ' +
        (stops - r.stops) +
        ' more ' +
        (stops - r.stops === 1 ? 'star' : 'stars') +
        '.'
    if (yard.hint)
      caption =
        'Turn the marked piece ' +
        (yard.hint.move < 0 ? 'left' : 'right') +
        (Math.abs(yard.hint.move) > 1 ? ' twice.' : '.')
    if (yard.playing) caption = 'Line clear   ·   Watch the train'
    if (yard.ended)
      caption =
        (won ? 'Gold service' : 'Train arrived') +
        '   ·   ' +
        yard.moves +
        ' turns' +
        (won ? '' : score ? '   ·   Best ' + score : '')
    hint.textContent = caption
    $('yardUndo').disabled = !active || !yard.moves
    $('yardHint').disabled = !active
    $('yardLeft').disabled = !active
    $('yardTurn').disabled = yard.playing
    $('yardTurnText').textContent = yard.ended ? 'Next' : yard.playing ? 'Running' : 'Turn'
    $('yardMark').textContent = yard.ended ? '→' : yard.playing ? '' : '↻'
  }
  function type(e) {
    if (!entry) return false
    const key = e.code
    if (key === 'Tab') return true
    if ((key === 'Enter' || key === 'Space') && e.target.closest?.('#yard button:not(.track-piece)'))
      return true
    e.preventDefault()
    if (e.repeat && !key.startsWith('Arrow')) return true
    if (key === 'Escape' || key === 'KeyX') leave()
    else if (key === 'KeyB') $('audio').click()
    else if (key === 'Enter' || key === 'Space') play(e.shiftKey ? -1 : 1)
    else if (key === 'KeyQ') play(-1)
    else if (key === 'KeyE') play(1)
    else if (key === 'KeyZ' || key === 'Backspace') undo()
    else if (key === 'KeyH') help()
    else if (key === 'KeyR') next(0)
    else if (key === 'BracketRight') next(1)
    else if (key === 'BracketLeft') next(-1)
    else if (['ArrowRight', 'KeyD'].includes(key)) move(0)
    else if (['ArrowDown', 'KeyS'].includes(key)) move(1)
    else if (['ArrowLeft', 'KeyA'].includes(key)) move(2)
    else if (['ArrowUp', 'KeyW'].includes(key)) move(3)
    return true
  }
  function padInput(hit) {
    if (hit(1)) return leave()
    if (hit(0)) return play()
    if (hit(6)) return play(-1)
    if (hit(2)) return undo()
    if (hit(3)) return help()
    if (hit(4)) return next(-1)
    if (hit(5)) return next(1)
    if (hit(9)) return next(0)
    if (hit(13)) move(1)
    if (hit(14)) move(2)
    if (hit(12)) move(3)
    if (hit(15)) move(0)
  }
  return { join, display, type, leave, exit, pad: padInput, open: () => !!entry }
}
export function gameTick(p) {
  if (!p.yard) return
  const c = p.yard
  c.fade = c.leaving ? 1 - smooth(0, 0.466, p.now - c.at) : c.still ? 1 : smooth(0, 0.639, p.now - c.at)
}
