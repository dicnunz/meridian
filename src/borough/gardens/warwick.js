import {
  first,
  legal,
  make,
  undo,
  check,
  souvenir,
  roles,
  fileOf,
  rankOf,
  square,
  longMove,
} from './law.js'
import { studies, clubLog, puzzleChoice, mates } from './diagrams.js'
import { think } from './clubPlayer.js'
import { playStation } from './pastimes.js'
import { composition } from './seats.js'
import { lobby, menuOptions, introduction } from './tableScreen.js'
import { clamp } from '../../land.js'
const { PI, abs, sign, max, floor, hypot } = Math
const colour = (s) => (s === 1 ? 'White' : 'Black')
function table({ spot, input, leave, $, root, text, reduced }) {
  const { s } = spot
  const log = clubLog()
  const sound = []
  const view = {
    game: first(),
    cursor: -1,
    selected: -1,
    flip: false,
    flat: false,
    panel: true,
    hint: null,
    animation: null,
  }
  const { camera, tile, center } = composition(s, view)
  let mode = 0,
    seat = spot.side,
    card = 0,
    training = null,
    record = false,
    thinking = null,
    delay = 0
  let resumed = log.recent,
    noted = false,
    lastPoint,
    hover = -1,
    focus = -1
  let pick = 0,
    puzzle = 0,
    team = seat
  let toast = '',
    stay = 0,
    keys = false
  let padWait = 0,
    historyStamp = -1,
    highlight = -1
  let reward = false,
    change = null
  root.className = 'warwick'
  root.innerHTML = lobby
  const query = (name) => [...root.querySelectorAll('[data-' + name + ']')]
  const modes = query('seat'),
    cards = query('study'),
    sides = query('side'),
    promote = query('promote')
  const hidden = (id, hide) => {
    const el = $(id)
    if (el.hidden !== !!hide) el.hidden = !!hide
  }
  const setButton = (el, on) => el.setAttribute('aria-pressed', String(on))
  const say = (line, t = 2.7) => {
    toast = line
    stay = t
  }
  const click = (kind = 'place', size = 1) => sound.push({ kind, strength: size })
  const saved = () => {
    if (!log.write(mode, seat, card, view.game)) noted = true
  }
  function clear() {
    view.cursor = view.selected = -1
    view.hint = null
    view.animation = null
    thinking = lastPoint = change = null
    delay = 0
    stay = 0
    hover = focus = -1
    record = false
    padWait = 0
    historyStamp = -1
    highlight = -1
    reward = false
    root.focus({ preventScroll: true })
  }
  function menu() {
    if (!view.panel) {
      saved()
      resumed = { mode, seat, puzzle: card, game: view.game }
    }
    clear()
    view.panel = true
    pick = resumed?.mode ?? mode
    team = resumed?.seat ?? seat
    puzzle = resumed?.puzzle ?? log.finished.findIndex((v) => !v)
    if (puzzle < 0) puzzle = 0
    choose(pick)
    display()
  }
  function choose(i) {
    pick = i
    modes.forEach((e, j) => setButton(e, i === j))
    cards.forEach((e, k) => {
      setButton(e, k === puzzle)
      e.classList.toggle('won', !!log.finished[k])
    })
    sides.forEach((e) => setButton(e, +e.dataset.side === team))
    hidden('wcCards', i !== 3)
    hidden('wcSides', i >= 2)
    hidden('wcContinueBox', !resumed)
    const t = studies[puzzle]
    text('wcIntro', i === 3 ? t.name + '   ·   Mate in ' + t.count : introduction[i])
    const line = noted
      ? 'Storage unavailable'
      : i < 2
        ? log.wins[i] + (log.wins[i] === 1 ? ' win' : ' wins')
        : i === 3
          ? log.finished.filter(Boolean).length + ' / ' + studies.length + ' solved'
          : 'No clock'
    text(
      'wcTrack',
      line +
        '   ·   ' +
        (i === 3
          ? colour(t.fen.includes(' w ') ? 1 : -1) + ' to play'
          : i === 2
            ? 'One screen'
            : 'No clock'),
    )
    text('wcPlay', i === 3 ? 'Try puzzle' : resumed ? 'Start new game' : 'Take a seat')
    $('wcPlay').classList.toggle('wc-primary', !resumed)
    if (resumed)
      text('wcContinue', (resumed.game.end ? 'Review' : 'Resume') + '   ·   ' + menuOptions[resumed.mode])
    view.game = i === 3 ? first(t.fen) : resumed?.game || first()
  }
  function join(data = null) {
    clear()
    mode = data?.mode ?? pick
    card = data?.puzzle ?? puzzle
    training = mode === 3 ? studies[card] : null
    seat = training ? (training.fen.includes(' w ') ? 1 : -1) : mode === 2 ? 1 : (data?.seat ?? team)
    view.game = data?.game || first(training?.fen)
    view.flip = seat === -1
    view.panel = false
    view.flat = false
    delay = 0.653
    saved()
    click('piece', 0.619)
    display()
  }
  function undoTurn() {
    if (view.panel || record || change || view.game.end || view.animation || !view.game.played.length)
      return
    const g = view.game
    if (mode < 2 && seat === -1 && g.played.length === 1) return
    clear()
    do {
      undo(g)
    } while (g.played.length && mode !== 2 && g.p.side !== seat)
    saved()
    click('piece', 0.58)
    say('Move taken back', 1.08)
  }
  function finish() {
    const g = view.game
    const win = g.end?.winner === seat
    if (g.end) {
      if (mode < 2 && win && !reward) {
        log.wins[mode]++
        reward = true
      }
      if (training && win) log.finished[card] = true
      click(win || mode === 2 ? 'mate' : 'chime')
    }
    saved()
  }
  function drop(m) {
    const game = view.game,
      prev = game.p
    if (!make(game, m)) return
    thinking = null
    view.animation = { prev, m, t: 0, duration: reduced ? 0.091 : m.rookFrom >= 0 ? 0.723 : 0.523 }
    change = null
    view.selected = -1
    view.hint = null
    view.cursor = -1
    focus = m.to
    click('lift', 0.62)
    delay = 0.629
    stay = 0
    lastPoint = null
    if (game.end) finish()
    else saved()
  }
  function play(m) {
    const g = view.game
    if (training) {
      const valid = g.played.length ? mates(g.p, m) : longMove(m) === training.key
      if (!valid) {
        click('low')
        say(
          training.count === 1 || g.played.length
            ? 'Find a move that gives mate.'
            : 'That leaves an escape. Try again.',
          2.42,
        )
        view.selected = -1
        view.hint = null
        change = null
        return
      }
    }
    drop(m)
  }
  function options(i) {
    if (!change) return
    const selected = change.find((m) => m.upgrade === i)
    if (selected) play(selected)
    root.focus({ preventScroll: true })
  }
  function myTurn() {
    return (
      !view.panel &&
      !record &&
      !change &&
      !view.animation &&
      !view.game.end &&
      (mode === 2 || view.game.p.side === seat)
    )
  }
  function tap(id) {
    if (!myTurn()) return
    const { p, moves } = view.game
    if (id < 0 || view.selected === id) {
      view.selected = -1
      stay = 0
      return
    }
    if (view.selected >= 0) {
      const target = moves.filter((m) => m.from === view.selected && m.to === id)
      if (target.length) {
        if (target.length > 1) {
          change = target
          highlight = 0
          click('lift')
          display()
        } else play(target[0])
        return
      }
    }
    if (p.board[id] * p.side > 0) {
      if (moves.some((m) => m.from === id)) {
        view.selected = id
        focus = id
        stay = 0
        click('piece', 0.278)
      } else say('No legal move from ' + square(id) + '.', 1.522)
    } else if (view.selected >= 0) {
      say('Try a highlighted square.', 1.186)
    } else say('Choose a ' + colour(p.side).toLowerCase() + ' piece.', 1.34)
  }
  function hint() {
    if (!myTurn()) return
    if (view.hint) {
      view.hint = null
      stay = 0
      return
    }
    if (thinking) {
      thinking = null
      return
    }
    if (training) {
      view.hint = puzzleChoice(view.game, training)
      view.selected = -1
      stay = 0
      click('chime', 0.47)
    } else {
      view.selected = -1
      thinking = think(view.game, 2, Math.random, false)
    }
  }
  function history() {
    if (view.panel || change) return
    record = !record
    if (record) {
      const g = view.game,
        list = $('wcPgn')
      const rows = []
      for (let i = 0; i < g.played.length; i++) {
        const p = g.history[i]
        if (!rows.length || p.side > 0) rows.push([p.number, '…', ''])
        rows[rows.length - 1][p.side > 0 ? 1 : 2] = g.played[i].text
      }
      list.replaceChildren()
      if (!rows.length) list.textContent = 'No moves yet.'
      for (let row of rows) {
        const el = document.createElement('div')
        for (let item of row) {
          const cell = document.createElement('span')
          cell.textContent = item
          el.append(cell)
        }
        list.append(el)
      }
      display()
      list.scrollTop = list.scrollHeight
    }
    root.focus({ preventScroll: true })
  }
  function saveRecord() {
    const name = (who) =>
      mode === 2 ? colour(who) : who === seat ? 'Guest' : training ? 'Study' : menuOptions[mode]
    const g = view.game
    const data = souvenir(g, name(1), name(-1))
    const a = document.createElement('a')
    a.download = 'Warwick Square - ' + (training ? training.name : menuOptions[mode]) + '.pgn'
    const url = URL.createObjectURL(new Blob([data], { type: 'application/x-chess-pgn' }))
    a.href = url
    root.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 4800)
  }
  function another() {
    if (training) {
      puzzle = (card + 1) % studies.length
      pick = 3
      join()
    } else menu()
  }
  modes.forEach((e, j) => (e.onclick = () => choose(j)))
  sides.forEach(
    (e) =>
      (e.onclick = () => {
        team = +e.dataset.side
        choose(pick)
      }),
  )
  cards.forEach(
    (e, j) =>
      (e.onclick = () => {
        puzzle = j
        choose(3)
      }),
  )
  promote.forEach((e) => (e.onclick = () => options(+e.dataset.promote)))
  const flip = () => {
    view.flip = !view.flip
    lastPoint = null
    view.cursor = -1
  }
  const plan = () => {
    view.flat = !view.flat
    lastPoint = null
    view.cursor = -1
  }
  $('wcExit').onclick = leave
  $('wcPlay').onclick = () => join()
  $('wcContinue').onclick = () => resumed && join(resumed)
  $('wcUndo').onclick = undoTurn
  $('wcHint').onclick = hint
  $('wcNext').onclick = another
  $('wcChoose').onclick = menu
  $('wcFlip').onclick = flip
  $('wcPlan').onclick = plan
  $('wcRecord').onclick = $('wcBack').onclick = history
  $('wcFile').onclick = saveRecord
  $('wcCancel').onclick = () => {
    change = null
  }
  function move(evt) {
    if (!myTurn() || evt.target.closest('button')) return
    const target = tile(evt.clientX, evt.clientY)
    hover = target
    view.cursor = target
    keys = false
  }
  root.onpointerdown = (e) => {
    if (e.button !== 0 || e.target.closest('button, #wcPick, #wcHistory, #wcFinish') || !myTurn()) return
    e.preventDefault()
    root.focus({ preventScroll: true })
    move(e)
    lastPoint = { id: e.pointerId, x: e.clientX, y: e.clientY, from: hover }
    root.setPointerCapture(e.pointerId)
  }
  root.onpointermove = (e) => {
    if (lastPoint && e.pointerId !== lastPoint.id) return
    move(e)
    if (lastPoint && !lastPoint.drag && hypot(e.clientX - lastPoint.x, e.clientY - lastPoint.y) > 8) {
      lastPoint.drag = true
      if (
        lastPoint.from >= 0 &&
        view.game.p.board[lastPoint.from] * view.game.p.side > 0 &&
        view.selected !== lastPoint.from
      )
        tap(lastPoint.from)
    }
  }
  root.onpointerup = (e) => {
    if (e.pointerId !== lastPoint?.id) return
    move(e)
    const release = lastPoint
    lastPoint = null
    if (!release.drag || hover !== release.from) tap(hover)
    if (e.pointerType !== 'mouse') view.cursor = -1
  }
  root.onpointercancel = () => {
    lastPoint = null
    view.cursor = -1
  }
  function nudge(du, dv) {
    if (change) {
      highlight = (highlight + (du || dv || 0) + 4) % 4
      promote[highlight].focus()
      return
    }
    if (view.panel) {
      if (du) {
        team *= -1
        choose(pick)
      }
      if (dv) choose((pick + dv + 4) % 4)
      return
    }
    if (!myTurn()) return
    keys = true
    const id = view.cursor < 0 ? (focus >= 0 ? focus : view.game.p.side > 0 ? 12 : 52) : view.cursor
    const s = view.flip ? -1 : 1
    view.cursor = clamp(fileOf(id) + du * s, 0, 7) + 8 * clamp(rankOf(id) - dv * s, 0, 7)
    focus = view.cursor
    stay = 0
  }
  function press(code) {
    if (code === 'KeyM' && !view.panel && !change) {
      history()
      return
    }
    if (record) {
      if (code === 'Space' || code === 'Enter') history()
      return
    }
    const step =
      code === 'ArrowRight' || code === 'KeyD' ? 1 : code === 'ArrowLeft' || code === 'KeyA' ? -1 : 0
    const rise =
      code === 'ArrowDown' || code === 'KeyS' ? 1 : code === 'ArrowUp' || code === 'KeyW' ? -1 : 0
    if (step || rise) {
      nudge(step, rise)
      return
    }
    let confirm = code === 'Space' || code === 'Enter'
    if (change) {
      const key = ['KeyQ', 'KeyR', 'KeyB', 'KeyN'].indexOf(code)
      if (confirm) options(5 - highlight)
      else if (key >= 0) options(5 - key)
      else if (code === 'Backspace') change = null
      return
    }
    if (view.panel) {
      if (confirm) {
        if (resumed) join(resumed)
        else join()
      } else if (/^Digit[1-4]$/.test(code)) {
        choose(+code.slice(-1) - 1)
        join()
      } else if (code === 'KeyE' || code === 'KeyQ') {
        puzzle = (puzzle + (code === 'KeyQ' ? 11 : 1)) % 12
        choose(3)
      } else if (code === 'KeyR') join()
      return
    }
    if (code === 'KeyP') menu()
    if (code === 'KeyF' || code === 'KeyQ' || code === 'KeyE') flip()
    if (code === 'KeyV') plan()
    if (code === 'KeyH') hint()
    if (code === 'KeyR' || code === 'Backspace') undoTurn()
    if (confirm) {
      if (view.game.end) {
        if (!view.animation) another()
      } else if (view.cursor < 0) nudge(0, 0)
      else tap(view.cursor)
    }
  }
  function step(dt) {
    stay -= dt
    padWait -= dt
    const [a, b] = input.pad
    if (abs(a) > 0.48 || abs(b) > 0.48) {
      if (padWait <= 0) {
        if (abs(a) > abs(b)) nudge(sign(a), 0)
        else nudge(0, sign(b))
        padWait = 0.23
      }
    } else padWait = 0
    if (view.panel || record || change) return
    const g = view.game
    if (view.animation) {
      const q = view.animation
      q.t = clamp(q.t + dt / q.duration)
      if (q.t >= 1) {
        view.animation = null
        click(q.m.take ? 'capture' : 'place')
        if (check(g.p) && !g.end) click('chime')
        if (keys) view.cursor = focus
      }
      return
    }
    if (g.end) return
    const human = myTurn()
    if (!human && !thinking) {
      delay -= dt
      if (delay > 0) return
      if (training) {
        const defence = puzzleChoice(g, training)
        if (defence) drop(defence)
        return
      }
      thinking = think(g, mode)
    }
    if (thinking && thinking.pump(1.427)) {
      const choice = thinking.answer
      thinking = null
      if (human) {
        view.hint = choice
        view.selected = -1
        stay = 0
        click('chime', 0.47)
      } else drop(choice)
    }
  }
  function display() {
    hidden('wcLobby', !view.panel)
    hidden('wcBoard', view.panel)
    hidden('wcStreet', !!change || record)
    if (view.panel) return
    const g = view.game
    const { p, end, played } = g
    const who = colour(p.side),
      active = !end && !view.animation
    hidden('wcHistory', !record)
    hidden('wcPick', !change)
    hidden('wcFinish', !end || !!view.animation)
    hidden('wcNotes', !!end)
    text(
      'wcWho',
      training ? String(card + 1).padStart(2, '0') + '   ·   ' + training.name : menuOptions[mode],
    )
    const human = mode === 2 || p.side === seat
    const state = end
      ? 'Game over'
      : training
        ? 'Mate in ' + max(1, training.count - floor(played.length / 2))
        : who + ' to move'
    text('wcTitle', state)
    if (historyStamp !== played.length) {
      text(
        'wcScore',
        played
          .slice(-4)
          .map((r, i) => {
            const old = g.history[max(played.length - 4, 0) + i]
            return (old.side > 0 ? old.number + '. ' : '') + r.text
          })
          .join('   '),
      )
      const di = played.at(-1)
      text(
        'wcLast',
        di
          ? di.m.rookFrom >= 0
            ? 'Castle'
            : roles[di.m.role] + '   ' + square(di.m.from) + ' – ' + square(di.m.to)
          : '',
      )
      const taken = [0, 0]
      played.forEach(({ m }, i) => {
        if (m.take) taken[g.history[i].side > 0 ? 0 : 1]++
      })
      text('wcLost', taken[0] + taken[1] ? 'Captured   ' + taken.join('  /  ') : '')
      historyStamp = played.length
    }
    let status = training
      ? who + ' to move'
      : mode === 2
        ? who + ' plays'
        : colour(seat) + '   ·   Your seat'
    let helper = 'Tap a piece and its destination'
    if (check(p)) status = who + ' in check'
    if (view.selected >= 0) {
      const t = view.selected
      status = roles[abs(p.board[t])] + '   ·   ' + square(t)
      helper = 'Choose a marked square'
    }
    if (keys && view.cursor >= 0 && view.selected < 0) {
      const v = p.board[view.cursor]
      status = v
        ? colour(sign(v)) + ' ' + roles[abs(v)].toLowerCase() + '   ·   ' + square(view.cursor)
        : square(view.cursor)
      helper = 'Arrows move   ·   Space selects'
    }
    if (!human && !view.animation) {
      status = who + ' is thinking'
      helper = training ? 'Reply from the club' : menuOptions[mode]
    } else if (thinking) status = 'Looking for a move'
    else if (view.hint) {
      status = 'Try ' + square(view.hint.from) + ' – ' + square(view.hint.to)
      helper = view.hint.upgrade
        ? 'Promote to ' + roles[view.hint.upgrade].toLowerCase()
        : 'From gold to blue'
    } else if (stay > 0) status = toast
    text('wcStatus', status)
    text('wcKeys', helper)
    text('wcPlan', view.flat ? 'Angle' : 'Above')
    text('wcHint', view.hint ? 'Hide' : 'Hint')
    $('wcHint').disabled = !active || !human
    $('wcUndo').disabled =
      !played.length || !!view.animation || !!end || (mode < 2 && seat === -1 && played.length === 1)
    if (end) {
      text('wcWinner', end.winner ? (training ? 'Solved' : colour(end.winner) + ' wins') : 'Draw')
      text(
        'wcPrize',
        training ? log.finished.filter(Boolean).length + ' of ' + studies.length + ' solved' : end.label,
      )
      text('wcNext', training ? 'Next puzzle' : 'New game')
    }
  }
  menu()
  return {
    camera,
    display,
    press,
    step,
    chess: view,
    center,
    sounds: sound,
    native(e) {
      if (!change || e.code !== 'KeyB') return false
      e.preventDefault()
      if (!e.repeat) options(3)
      return true
    },
    blur() {
      lastPoint = null
      view.cursor = -1
    },
    stop() {
      if (!view.panel) saved()
    },
    get state() {
      return {
        mode,
        seat,
        card,
        pick,
        training,
        thinking: !!thinking,
        history: record,
        promotion: !!change,
        solved: log.finished.filter(Boolean).length,
      }
    },
  }
}
export function inviteToPlay(plan) {
  const s = plan.game
  const post = (x, z, angle, side, range) =>
    playStation(s, x, z, 'Play chess', 'Giant chess', 'Warwick Square', table, angle, { side, range })
  post(0, 0, 0, 1, 6.81)
  for (let e of [-1, 1]) {
    post(0, 6.41 * e, e > 0 ? 0 : PI, e, 4.276)
    post(6.416 * e, 0, PI * 0.5 * e, e, 3.878)
    post(5.31 * e, -5.198 * e, PI * -0.75 * e, -e, 3.672)
  }
}
